import { computed, onUnmounted, ref, Ref, watch, watchEffect } from "vue";
import { useRouter } from "vue-router";
import { SERVER_DOMAIN } from "../server";
import {
  isReconnecting,
  isRestoring,
  isSyncing,
  justReconnected,
} from "./reconnecting";

const RETRY_MS = [5000, 10000, 20000, 30000];
const WARMUP_MS = 120000;
const HEALTH_INTERVAL_MS = 30000;
const IDLE_MS = 5 * 60000;

type Health = "checking" | "ready" | "failed" | "idle";
const health = ref<Health>("checking");
export const backendReady = computed(() => health.value === "ready");

// One two-minute window covers all attempts, including a stalled response.
// Only retry the read-only probe. Room requests must always be user initiated.
function monitorHealth(elapsed: Ref<number>) {
  let controller: AbortController | undefined;
  let nextCheck: number;
  let tick: number;

  function stop() {
    controller?.abort();
    window.clearTimeout(nextCheck);
    window.clearInterval(tick);
  }

  function start() {
    const started = Date.now();
    let attempt = 0;
    elapsed.value = 0;
    tick = window.setInterval(() => {
      const ms = Date.now() - started;
      elapsed.value = Math.floor(ms / 1000);
      if (ms >= WARMUP_MS) {
        stop();
        health.value = "failed";
      } else if (ms >= RETRY_MS[0]) {
        health.value = "checking";
      }
    }, 1000);

    async function probe() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      const delay = RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)];
      nextCheck = window.setTimeout(probe, delay);
      let healthy = false;
      try {
        const response = await fetch(`${SERVER_DOMAIN}/health`, {
          cache: "no-store",
          signal,
        });
        healthy = response.ok && (await response.text()).trim() === "pong";
      } catch {
        // A sleeping instance can temporarily return an error or stop responding.
      }
      if (signal.aborted) return;
      if (!healthy) {
        health.value = "checking";
        return;
      }
      stop();
      health.value = "ready";
      nextCheck = window.setTimeout(start, HEALTH_INTERVAL_MS);
    }

    probe();
  }

  start();
  return stop;
}

export function useBackendStatus() {
  const router = useRouter();
  const online = ref(navigator.onLine);
  const visible = ref(!document.hidden);
  const elapsed = ref(0);
  const idle = ref(false);
  const retries = ref(0);
  const inRoom = computed(() => {
    const name = router.currentRoute.value.name;
    if (!name) return null; // Wait for the initial route before probing.
    return name === "waitRoom" || name === "play";
  });

  function updateNetwork() {
    online.value = navigator.onLine;
    visible.value = !document.hidden;
  }

  window.addEventListener("online", updateNetwork);
  window.addEventListener("offline", updateNetwork);
  document.addEventListener("visibilitychange", updateNetwork);
  onUnmounted(() => {
    window.removeEventListener("online", updateNetwork);
    window.removeEventListener("offline", updateNetwork);
    document.removeEventListener("visibilitychange", updateNetwork);
  });

  // The socket and its current snapshot are authoritative in the lobby and game.
  const canProbe = computed(
    () => visible.value && online.value && inRoom.value === false,
  );
  watchEffect((onCleanup) => {
    if (!canProbe.value) return;
    let timer: number;
    function activity() {
      idle.value = false;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => (idle.value = true), IDLE_MS);
    }
    activity();
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    window.addEventListener("input", activity);
    onCleanup(() => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("input", activity);
    });
  });

  watch(
    [canProbe, idle, retries],
    ([enabled, paused], _, onCleanup) => {
      health.value = paused ? "idle" : "checking";
      elapsed.value = 0;
      if (enabled && !paused) onCleanup(monitorHealth(elapsed));
    },
    { immediate: true },
  );

  const status = computed(() => {
    if (!online.value) return { tone: "disconnected", text: "网络离线" };
    if (isReconnecting.value)
      return { tone: "disconnected", text: "连接已断开，正在重连…" };
    if (isRestoring.value) return { tone: "pending", text: "正在连接房间…" };
    if (isSyncing.value) return { tone: "pending", text: "正在同步房间…" };
    if (justReconnected.value) return { tone: "connected", text: "已重新连接" };
    if (inRoom.value || backendReady.value)
      return { tone: "connected", text: "服务器已连接" };
    if (health.value === "failed")
      return { tone: "disconnected", text: "连接失败", retry: true };
    if (health.value === "idle")
      return { tone: "idle", text: "已暂停检测，点击唤醒" };
    if (elapsed.value >= 5)
      return {
        tone: "pending",
        text: "服务器唤醒中，请稍候…",
        seconds: elapsed.value,
      };
    return { tone: "pending", text: "正在连接服务器…" };
  });

  return { status, retry: () => retries.value++ };
}
