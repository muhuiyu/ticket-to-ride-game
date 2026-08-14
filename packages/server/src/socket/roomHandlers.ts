import type { Server, Socket } from "socket.io";
import {
  createGameState,
  generateId,
  generateToken,
  getMapById,
  type Ack,
  type CreateRoomPayload,
  type JoinRoomPayload,
  type RejoinRoomPayload,
} from "@ttr/shared";
import { createRoom, deleteRoom, getRoom, touchRoom } from "../state/roomStore.js";
import type { RoomInternal, RoomPlayerInternal } from "../types.js";
import { emitGameUpdate, emitRoomUpdate } from "./broadcast.js";

const MAX_PLAYERS = 2;
const NAME_MAX_LENGTH = 24;

interface SocketData {
  roomCode?: string;
  playerId?: string;
}

type CreateRoomAck = (res: Ack<{ roomCode: string; playerId: string; playerToken: string }>) => void;
type JoinRoomAck = (res: Ack<{ playerId: string; playerToken: string }>) => void;

function data(socket: Socket): SocketData {
  return socket.data as SocketData;
}

export function getRoomForSocket(socket: Socket): RoomInternal | undefined {
  const code = data(socket).roomCode;
  return code ? getRoom(code) : undefined;
}

function cleanName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const trimmed = name.trim().slice(0, NAME_MAX_LENGTH);
  return trimmed.length > 0 ? trimmed : null;
}

export function registerRoomHandlers(io: Server, socket: Socket): void {
  socket.on("create_room", (payload: CreateRoomPayload, ack?: CreateRoomAck) => {
    const playerName = cleanName(payload?.playerName);
    if (!playerName) return ack?.({ ok: false, code: "INVALID_NAME", message: "Enter a name." });
    try {
      getMapById(payload?.mapId);
    } catch {
      return ack?.({ ok: false, code: "INVALID_MAP", message: "Unknown map." });
    }

    const room = createRoom(payload.mapId);
    const playerId = generateId("p");
    const token = generateToken();
    const player: RoomPlayerInternal = {
      id: playerId,
      name: playerName,
      socketId: socket.id,
      token,
      connected: true,
    };
    room.players.push(player);
    room.hostId = playerId;

    data(socket).roomCode = room.code;
    data(socket).playerId = playerId;
    socket.join(room.code);

    ack?.({ ok: true, roomCode: room.code, playerId, playerToken: token });
    emitRoomUpdate(io, room);
  });

  socket.on("join_room", (payload: JoinRoomPayload, ack?: JoinRoomAck) => {
    const room = getRoom(payload?.roomCode ?? "");
    if (!room) return ack?.({ ok: false, code: "ROOM_NOT_FOUND", message: "Room not found." });
    if (room.status !== "lobby") {
      return ack?.({ ok: false, code: "GAME_ALREADY_STARTED", message: "This game has already started." });
    }
    if (room.players.length >= MAX_PLAYERS) {
      return ack?.({ ok: false, code: "ROOM_FULL", message: "Room is full." });
    }
    const playerName = cleanName(payload?.playerName);
    if (!playerName) return ack?.({ ok: false, code: "INVALID_NAME", message: "Enter a name." });

    const playerId = generateId("p");
    const token = generateToken();
    room.players.push({ id: playerId, name: playerName, socketId: socket.id, token, connected: true });

    data(socket).roomCode = room.code;
    data(socket).playerId = playerId;
    socket.join(room.code);
    touchRoom(room);

    ack?.({ ok: true, playerId, playerToken: token });
    emitRoomUpdate(io, room);
  });

  socket.on("rejoin_room", (payload: RejoinRoomPayload, ack?: (res: Ack) => void) => {
    const room = getRoom(payload?.roomCode ?? "");
    if (!room) return ack?.({ ok: false, code: "ROOM_NOT_FOUND", message: "Room not found." });
    const player = room.players.find((p) => p.id === payload?.playerId && p.token === payload?.playerToken);
    if (!player) return ack?.({ ok: false, code: "INVALID_TOKEN", message: "Could not rejoin this room." });

    player.socketId = socket.id;
    player.connected = true;
    data(socket).roomCode = room.code;
    data(socket).playerId = player.id;
    socket.join(room.code);
    touchRoom(room);

    ack?.({ ok: true });
    emitRoomUpdate(io, room);
    if (room.gameState) emitGameUpdate(io, room);
  });

  socket.on("start_game", (_payload: unknown, ack?: (res: Ack) => void) => {
    const room = getRoomForSocket(socket);
    if (!room) return ack?.({ ok: false, code: "ROOM_NOT_FOUND", message: "Room not found." });
    if (data(socket).playerId !== room.hostId) {
      return ack?.({ ok: false, code: "NOT_HOST", message: "Only the host can start the game." });
    }
    if (room.status !== "lobby") return ack?.({ ok: false, code: "ALREADY_STARTED", message: "Game already started." });
    if (room.players.length < MAX_PLAYERS) {
      return ack?.({ ok: false, code: "NOT_ENOUGH_PLAYERS", message: "Waiting for another player to join." });
    }

    const map = getMapById(room.mapId);
    room.gameState = createGameState(
      room.code,
      map,
      room.players.map((p) => ({ id: p.id, name: p.name })),
    );
    room.status = room.gameState.status;
    touchRoom(room);

    ack?.({ ok: true });
    emitRoomUpdate(io, room);
    io.to(room.code).emit("game_started", {});
    emitGameUpdate(io, room);
  });

  socket.on("leave_room", () => handleLeave(io, socket));
}

/**
 * A disconnect is often transient (dropped wifi, a backgrounded mobile tab) and the
 * player's `playerToken` lets them rejoin later via `rejoin_room` — so we only mark
 * them offline here, never remove them or delete the room. Actual removal only
 * happens on an explicit `leave_room` (see handleLeave below).
 */
export function handleDisconnect(io: Server, socket: Socket): void {
  const room = getRoomForSocket(socket);
  if (!room) return;
  const player = room.players.find((p) => p.id === data(socket).playerId);
  if (!player) return;

  player.connected = false;
  player.socketId = null;

  emitRoomUpdate(io, room);
  if (room.gameState) emitGameUpdate(io, room);
}

function handleLeave(io: Server, socket: Socket): void {
  const room = getRoomForSocket(socket);
  const roomCode = data(socket).roomCode;
  const playerId = data(socket).playerId;

  if (room && playerId) {
    room.players = room.players.filter((p) => p.id !== playerId);
    if (room.players.length === 0) {
      deleteRoom(room.code);
    } else {
      if (room.hostId === playerId) room.hostId = room.players[0].id;
      emitRoomUpdate(io, room);
      if (room.gameState) emitGameUpdate(io, room);
    }
  }

  if (roomCode) socket.leave(roomCode);
  data(socket).roomCode = undefined;
  data(socket).playerId = undefined;
}
