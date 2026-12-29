import sha256 from "sha256";
import { ref } from "vue";

import { joinRoom } from "../http/room";
import router from "../router";
import { getToken, setToken } from "../utils/token";
import { showDialog } from "./dialog";

export const password = ref("");
export const roomNumber = ref("");
export const nickname = ref("");

export async function join() {
  if (!roomNumber.value) return showDialog("请填写房间号");
  const number = roomNumber.value;
  const lobby = { name: "waitRoom", query: { number } };
  if (getToken()?.roomNumber === number) {
    return router.push(lobby);
  }
  if (!nickname.value) return showDialog("请填写昵称");

  const res = await joinRoom({
    roomNumber: number,
    name: nickname.value,
    password: password.value ? sha256(password.value) : undefined,
  });

  if (res && res.status === 200) {
    setToken(res.data.ID, number);

    showDialog("成功加入房间!");
    router.push(lobby);
  }
}
