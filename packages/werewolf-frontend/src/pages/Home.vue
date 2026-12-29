<template>
  <div class="main-page">
    <img :src="`./assets/werewolf${theme}.svg`" alt="logo" class="logo" />

    <div class="title">狼人杀大法官</div>
    <Btn
      v-if="savedRoom"
      @click="$router.push({ name: 'waitRoom', query: { number: savedRoom } })"
      :content="`返回房间 ${savedRoom}`"
    ></Btn>
    <Btn @click="$router.push('joinRoom')" content="加入房间"></Btn>
    <Btn @click="$router.push('createRoom')" content="创建房间"></Btn>
    <!--    <Btn @click="$router.push('review')" content="游戏记录"></Btn>-->
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, onUnmounted } from "vue";

import { theme } from "../reactivity/theme";
import { getToken } from "../utils/token";

import Btn from "../components/Btn.vue";

const Home = defineComponent({
  name: "Home",
  components: { Btn },
  setup() {
    const savedRoom = ref(getToken()?.roomNumber);
    const refreshRoom = () => {
      savedRoom.value = getToken()?.roomNumber;
    };
    window.addEventListener("storage", refreshRoom);
    onUnmounted(() => window.removeEventListener("storage", refreshRoom));
    return { theme, savedRoom };
  },
});
export default Home;
</script>

<style lang="scss" scoped>
@font-face {
  font-family: gete;
  src: url("/assets/gete.ttf");
}

.main-page {
  .logo {
    padding-top: 10vh;
    width: 18vh;
    margin-left: auto;
    margin-right: auto;
    display: block;
  }

  .title {
    margin: 7vh auto 0;
    text-align: center;
    font-size: 3rem;
    font-weight: bolder;
    font-family: gete;
  }

  .btn {
    display: block;
    margin: 7vh auto 0;
    text-align: center;
  }
}
</style>
