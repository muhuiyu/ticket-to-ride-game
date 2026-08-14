import type { Server, Socket } from "socket.io";
import {
  applyCancelTicketDraw,
  applyChooseTickets,
  applyClaimRoute,
  applyDrawCard,
  applyDrawTickets,
  canCancelTicketDraw,
  canChooseTickets,
  canClaimRoute,
  canDrawCard,
  canDrawTickets,
  getMapById,
  type Ack,
  type ChooseTicketsPayload,
  type ClaimRoutePayload,
  type DrawCardPayload,
} from "@ttr/shared";
import { getRoomForSocket } from "./roomHandlers.js";
import { emitGameUpdate } from "./broadcast.js";
import { touchRoom } from "../state/roomStore.js";

interface SocketData {
  roomCode?: string;
  playerId?: string;
}

function playerIdOf(socket: Socket): string | undefined {
  return (socket.data as SocketData).playerId;
}

const NO_GAME: Ack = { ok: false, code: "NO_GAME", message: "No active game in this room." };

export function registerGameHandlers(io: Server, socket: Socket): void {
  socket.on("draw_card", (payload: DrawCardPayload, ack?: (res: Ack) => void) => {
    const room = getRoomForSocket(socket);
    const playerId = playerIdOf(socket);
    if (!room?.gameState || !playerId) return ack?.(NO_GAME);

    const check = canDrawCard(room.gameState, playerId, payload ?? {});
    if (!check.ok) return ack?.(check);

    const map = getMapById(room.mapId);
    room.gameState = applyDrawCard(room.gameState, playerId, payload ?? {}, map);
    touchRoom(room);
    ack?.({ ok: true });
    emitGameUpdate(io, room);
  });

  socket.on("claim_route", (payload: ClaimRoutePayload, ack?: (res: Ack) => void) => {
    const room = getRoomForSocket(socket);
    const playerId = playerIdOf(socket);
    if (!room?.gameState || !playerId) return ack?.(NO_GAME);

    const map = getMapById(room.mapId);
    const check = canClaimRoute(room.gameState, playerId, payload, map);
    if (!check.ok) return ack?.(check);

    room.gameState = applyClaimRoute(room.gameState, playerId, payload, map);
    touchRoom(room);
    ack?.({ ok: true });
    emitGameUpdate(io, room);
  });

  socket.on("draw_tickets", (_payload: unknown, ack?: (res: Ack) => void) => {
    const room = getRoomForSocket(socket);
    const playerId = playerIdOf(socket);
    if (!room?.gameState || !playerId) return ack?.(NO_GAME);

    const check = canDrawTickets(room.gameState, playerId);
    if (!check.ok) return ack?.(check);

    room.gameState = applyDrawTickets(room.gameState, playerId);
    touchRoom(room);
    ack?.({ ok: true });
    emitGameUpdate(io, room);
  });

  socket.on("cancel_ticket_draw", (_payload: unknown, ack?: (res: Ack) => void) => {
    const room = getRoomForSocket(socket);
    const playerId = playerIdOf(socket);
    if (!room?.gameState || !playerId) return ack?.(NO_GAME);

    const check = canCancelTicketDraw(room.gameState, playerId);
    if (!check.ok) return ack?.(check);

    room.gameState = applyCancelTicketDraw(room.gameState, playerId);
    touchRoom(room);
    ack?.({ ok: true });
    emitGameUpdate(io, room);
  });

  socket.on("choose_tickets", (payload: ChooseTicketsPayload, ack?: (res: Ack) => void) => {
    const room = getRoomForSocket(socket);
    const playerId = playerIdOf(socket);
    if (!room?.gameState || !playerId) return ack?.(NO_GAME);

    const check = canChooseTickets(room.gameState, playerId, payload ?? { keptTicketIds: [] });
    if (!check.ok) return ack?.(check);

    const map = getMapById(room.mapId);
    room.gameState = applyChooseTickets(room.gameState, playerId, payload, map);
    touchRoom(room);
    ack?.({ ok: true });
    emitGameUpdate(io, room);
  });
}
