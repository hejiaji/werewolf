<template>
  <div class="wrapper" :class="{ dark: theme === DARK }">
    <div class="main">
      <BackendStatus></BackendStatus>
      <router-view
        v-if="!isRestoring"
        :inert="isReconnecting || isSyncing"
      ></router-view>
      <Dialog></Dialog>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { RouterView } from "vue-router";

import { theme, DARK } from "./reactivity/theme";
import {
  isRestoring,
  isReconnecting,
  isSyncing,
} from "./reactivity/reconnecting";
import Dialog from "./components/Dialog.vue";
import BackendStatus from "./components/BackendStatus.vue";

const Component = defineComponent({
  name: "App",
  components: {
    RouterView,
    Dialog,
    BackendStatus,
  },
  setup(props) {
    return { theme, DARK, isRestoring, isReconnecting, isSyncing };
  },
});

export default Component;
</script>

<style lang="scss" scoped>
.wrapper {
  .main {
    max-width: 30rem;
    margin: auto;
    min-height: 100dvh;
    box-sizing: border-box;
  }
}
</style>
