import type { Server } from "socket.io";
import { deleteRoom, getAllRooms } from "./state/roomStore.js";

const INACTIVITY_TIMEOUT_MS = Number(process.env.ROOM_INACTIVITY_TIMEOUT_MS ?? 30 * 60 * 1000);
const SWEEP_INTERVAL_MS = Number(process.env.ROOM_INACTIVITY_SWEEP_MS ?? 60 * 1000);

export function startInactivityReaper(io: Server): NodeJS.Timeout {
  return setInterval(() => sweep(io), SWEEP_INTERVAL_MS);
}

function sweep(io: Server): void {
  const now = Date.now();
  for (const room of getAllRooms()) {
    if (now - room.lastActivityAt < INACTIVITY_TIMEOUT_MS) continue;

    io.to(room.code).emit("error", {
      code: "ROOM_TIMEOUT",
      message: "This game session timed out due to inactivity.",
    });
    io.in(room.code).socketsLeave(room.code);
    deleteRoom(room.code);
  }
}
