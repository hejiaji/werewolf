import request from "./_request";
import { isOpeningRoom } from "../reactivity/reconnecting";
import {
  CreateRoomRequest,
  CreateRoomResponse,
} from "@werewolf/shared/src/httpMsg/CreateRoomMsg";
import {
  JoinRoomRequest,
  JoinRoomResponse,
} from "@werewolf/shared/src/httpMsg/JoinRoomMsg";
import {
  InitRoomRequest,
  InitRoomResponse,
} from "@werewolf/shared/src/httpMsg/InitRoomMsg";
import {
  ChangeSeatRequest,
  ChangeSeatResponse,
} from "@werewolf/shared/src/httpMsg/ChangeSeatMsg";

// A sleeping server may need more than a minute to start. Never replay these POSTs.
async function openRoom<T>(
  url: string,
  data: CreateRoomRequest | JoinRoomRequest,
) {
  if (isOpeningRoom.value) return null;
  isOpeningRoom.value = true;
  try {
    return await request<T>({ url, method: "POST", data, timeout: 120000 });
  } finally {
    isOpeningRoom.value = false;
  }
}

export function createRoom(data: CreateRoomRequest) {
  return openRoom<CreateRoomResponse["data"]>("/room/create", data);
}

export function joinRoom(data: JoinRoomRequest) {
  return openRoom<JoinRoomResponse["data"]>("/room/join", data);
}

export async function initRoom(
  data: InitRoomRequest,
): Promise<InitRoomResponse | null> {
  return request<InitRoomResponse["data"]>(
    { url: "/room/init", method: "POST", data, timeout: 10000 },
    true,
  );
}

export async function changeSeat(
  data: ChangeSeatRequest,
): Promise<ChangeSeatResponse | null> {
  const res = (await request({
    url: "/room/seat",
    method: "POST",
    data,
  })) as unknown;

  return res as ChangeSeatResponse;
}

export async function gameRoleAssign(): Promise<boolean> {
  const res = await request({
    url: "/game/assignRole",
    method: "POST",
  });

  return res?.status === 200;
}

export async function gameBegin(): Promise<boolean> {
  const res = await request({
    url: "/game/begin",
    method: "POST",
  });

  return res?.status === 200;
}

export async function gameRestart(): Promise<boolean> {
  const res = await request({
    url: "/game/restart",
    method: "POST",
  });

  return res?.status === 200;
}
