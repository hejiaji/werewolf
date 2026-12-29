import { createApp } from "vue";
// import App from "./t.vue";
import App from "./App.vue";
import router from "./router";
import { syncRoomRoute } from "./socket";

import "./normalize.css";
import "./index.css";

router.afterEach((_to, _from, failure) => {
  if (!failure) syncRoomRoute();
});
createApp(App).use(router).mount("#app");
