import { ref } from "vue";

export const isOpeningRoom = ref(false);
export const isRestoring = ref(false);
export const isSyncing = ref(false);

/** True while the WebSocket is trying to reconnect */
export const isReconnecting = ref(false);

/** True for a brief moment after a successful reconnection */
export const justReconnected = ref(false);

let reconnectedTimer: ReturnType<typeof setTimeout> | null = null;

export function resetConnectionState() {
  if (reconnectedTimer) clearTimeout(reconnectedTimer);
  isRestoring.value = false;
  isSyncing.value = false;
  isReconnecting.value = false;
  justReconnected.value = false;
}

/** Call this when the socket successfully reconnects */
export function flashReconnected() {
  if (reconnectedTimer) clearTimeout(reconnectedTimer);
  justReconnected.value = true;
  reconnectedTimer = setTimeout(() => {
    justReconnected.value = false;
    reconnectedTimer = null;
  }, 2500);
}
