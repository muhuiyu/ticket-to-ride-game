import type { Server } from "socket.io";
import { getMapById, toPlayerView, type RoomView } from "@ttr/shared";
import type { RoomInternal } from "../types.js";

export function roomToView(room: RoomInternal): RoomView {
  return {
    roomCode: room.code,
    mapId: room.mapId,
    status: room.status,
    hostId: room.hostId,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: p.connected,
      isHost: p.id === room.hostId,
    })),
  };
}

export function emitRoomUpdate(io: Server, room: RoomInternal): void {
  io.to(room.code).emit("room_update", roomToView(room));
}

export function emitGameUpdate(io: Server, room: RoomInternal): void {
  if (!room.gameState) return;
  const map = getMapById(room.mapId);
  const state = room.gameState;

  for (const player of room.players) {
    if (!player.socketId) continue;
    const opponent = room.players.find((p) => p.id !== player.id);
    const view = toPlayerView(state, player.id, map, opponent?.connected ?? false);
    io.to(player.socketId).emit("game_update", view);
  }
}
