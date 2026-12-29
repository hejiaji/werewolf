import { computed, onUnmounted, ref, watchEffect } from "vue";
import { useRouter } from "vue-router";
import { SERVER_DOMAIN } from "../server";
import {
  isReconnecting,
  isRestoring,
  isSyncing,
  justReconnected,
} from "./reconnecting";

export function useBackendStatus() {
  const router = useRouter();
  const online = ref(navigator.onLine);
  const visible = ref(!document.hidden);
  const reachable = ref<boolean | null>(null);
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

  // In a room, a successful health check cannot prove that the socket has
  // rejoined and received a current snapshot. Use the room lifecycle instead.
  watchEffect((onCleanup) => {
    reachable.value = null;
    if (!visible.value || !online.value || inRoom.value !== false) return;

    let retry: number;
    let controller: AbortController;
    let stopped = false;
    async function check() {
      controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 15000);
      let healthy = false;
      try {
        const response = await fetch(`${SERVER_DOMAIN}/health`, {
          cache: "no-store",
          signal: controller.signal,
        });
        healthy = response.ok && (await response.text()).trim() === "pong";
      } catch {
        // A cold server can take several attempts to respond.
      } finally {
        window.clearTimeout(timeout);
      }
      if (stopped) return;
      reachable.value = healthy;
      retry = window.setTimeout(check, healthy ? 30000 : 5000);
    }
    check();
    onCleanup(() => {
      stopped = true;
      window.clearTimeout(retry);
      controller.abort();
    });
  });

  return computed(() => {
    if (!online.value) return { tone: "disconnected", text: "网络离线" };
    if (isReconnecting.value)
      return { tone: "disconnected", text: "连接已断开，正在重连…" };
    if (isRestoring.value) return { tone: "pending", text: "正在连接房间…" };
    if (isSyncing.value) return { tone: "pending", text: "正在同步房间…" };
    if (justReconnected.value) return { tone: "connected", text: "已重新连接" };
    if (inRoom.value || reachable.value)
      return { tone: "connected", text: "服务器已连接" };
    if (reachable.value === false)
      return { tone: "disconnected", text: "服务器未连接" };
    return { tone: "pending", text: "正在连接服务器…" };
  });
}
