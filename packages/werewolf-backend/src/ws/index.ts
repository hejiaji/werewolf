import { Server } from "socket.io";

import { Events } from "@werewolf/shared";

export function setup(io: Server) {
  io.sockets.on("connection", (socket) => {
    // console.log("ws connected");

    socket.on(Events.ROOM_JOIN, async (roomNumber, acknowledge) => {
      await socket.join(roomNumber);
      if (typeof acknowledge === "function") acknowledge();
    });
  });
}
