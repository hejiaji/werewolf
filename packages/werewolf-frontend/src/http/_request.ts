import axios, { AxiosRequestConfig } from "axios";
import { IDHeaderName, RoomNumberHeaderName } from "@werewolf/shared";
import { HttpRes } from "@werewolf/shared/src/httpMsg/_httpResTemplate";

import { showDialog } from "../reactivity/dialog";
import { SERVER_DOMAIN } from "../server";
import { getToken } from "../utils/token";

const client = axios.create({ baseURL: SERVER_DOMAIN, timeout: 60000 });

export default async function request<T = {}>(
  config: AxiosRequestConfig,
  silent = false,
): Promise<HttpRes<T> | null> {
  const token = getToken();
  try {
    const { data } = await client.request<HttpRes<T>>({
      ...config,
      headers: {
        [IDHeaderName]: token?.ID,
        [RoomNumberHeaderName]: token?.roomNumber,
      },
    });
    // The game server sends application errors inside HTTP 200 responses.
    if (data?.status === 200 || silent) return data;
    showDialog(data?.msg || "请求失败，请重试");
  } catch {
    if (!silent) showDialog("网络连接失败，请检查连接后重试");
  }
  return null;
}
