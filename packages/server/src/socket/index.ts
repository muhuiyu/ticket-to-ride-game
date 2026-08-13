import type { Server } from "socket.io";
import { registerGameHandlers } from "./gameHandlers.js";
import { handleDisconnect, registerRoomHandlers } from "./roomHandlers.js";

export function registerSocketHandlers(io: Server): void {
  io.on("connection", (socket) => {
    registerRoomHandlers(io, socket);
    registerGameHandlers(io, socket);

    socket.on("disconnect", () => handleDisconnect(io, socket));
  });
}
