import { generateRoomCode } from "@ttr/shared";
import type { RoomInternal } from "../types.js";

const rooms = new Map<string, RoomInternal>();

export function createRoom(mapId: string): RoomInternal {
  let code = generateRoomCode();
  while (rooms.has(code)) code = generateRoomCode();

  const room: RoomInternal = {
    code,
    mapId,
    status: "lobby",
    hostId: "",
    players: [],
    gameState: null,
    lastActivityAt: Date.now(),
  };
  rooms.set(code, room);
  return room;
}

export function getRoom(code: string): RoomInternal | undefined {
  return rooms.get(code.toUpperCase());
}

export function deleteRoom(code: string): void {
  rooms.delete(code.toUpperCase());
}

export function touchRoom(room: RoomInternal): void {
  room.lastActivityAt = Date.now();
}

export function getAllRooms(): RoomInternal[] {
  return [...rooms.values()];
}
