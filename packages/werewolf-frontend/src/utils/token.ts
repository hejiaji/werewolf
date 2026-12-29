import { TokenDef } from "@werewolf/shared";

const KEY = "_werewolf_token_";
const MAX_AGE = 24 * 60 * 60 * 1000;

export function setToken(ID: string, roomNumber: string) {
  const token: TokenDef = {
    ID,
    datetime: Date.now(),
    roomNumber,
  };
  window.localStorage.setItem(KEY, JSON.stringify(token));
}

export function getToken(): TokenDef | null {
  try {
    const str = window.localStorage.getItem(KEY);
    if (!str) return null;
    const token = JSON.parse(str) as TokenDef;
    if (
      typeof token.ID === "string" &&
      token.ID &&
      typeof token.roomNumber === "string" &&
      /^\d{6}$/.test(token.roomNumber) &&
      typeof token.datetime === "number" &&
      Date.now() - token.datetime < MAX_AGE
    ) {
      return token;
    }
  } catch (error) {}
  return null;
}

export function clearToken() {
  window.localStorage.removeItem(KEY);
}
