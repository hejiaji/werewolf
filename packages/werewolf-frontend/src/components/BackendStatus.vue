<template>
  <div class="status-bar">
    <router-link v-if="isReconnecting" to="/">返回首页</router-link>
    <span
      class="backend-status"
      :class="status.tone"
      role="status"
      aria-atomic="true"
      data-testid="backend-status"
    >
      {{ status.text }}
      <span v-if="status.seconds" class="elapsed" aria-hidden="true">
        {{ status.seconds }}秒
      </span>
      <button v-if="status.retry" type="button" @click="retry">点击重试</button>
    </span>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { isReconnecting } from "../reactivity/reconnecting";
import { useBackendStatus } from "../reactivity/backendStatus";

export default defineComponent({
  name: "BackendStatus",
  setup() {
    return { ...useBackendStatus(), isReconnecting };
  },
});
</script>

<style lang="scss" scoped>
.status-bar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
  padding: calc(0.65rem + env(safe-area-inset-top)) 1rem 0.35rem;
  font-size: 0.8125rem;
}

.backend-status {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.3rem 0.65rem;
  line-height: 1.25;
  font-weight: 500;
  border-radius: 1rem;
  background: color-mix(in srgb, var(--signal) 10%, var(--bg));

  &::before {
    content: "";
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--signal);
  }
  &.connected {
    --signal: #22a462;
  }
  &.pending {
    --signal: #df9216;
  }
  &.disconnected {
    --signal: #e34b45;
  }
  &.idle {
    --signal: #888;
  }
  .elapsed {
    background: transparent;
    font-variant-numeric: tabular-nums;
  }
  button {
    border: 0;
    background: transparent;
    font: inherit;
    padding: 0.35rem;
    margin: -0.35rem;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }
}
</style>
