import { io, Socket } from "socket.io-client";
import type {
  Ack,
  ChooseTicketsPayload,
  ClaimRoutePayload,
  CreateRoomPayload,
  DrawCardPayload,
  ErrorPayload,
  JoinRoomPayload,
  PlayerGameView,
  RejoinRoomPayload,
  RoomView,
} from "@ttr/shared";

interface ServerToClientEvents {
  room_update: (view: RoomView) => void;
  game_started: () => void;
  game_update: (view: PlayerGameView) => void;
  error: (err: ErrorPayload) => void;
}

interface ClientToServerEvents {
  create_room: (
    payload: CreateRoomPayload,
    ack: (res: Ack<{ roomCode: string; playerId: string; playerToken: string }>) => void,
  ) => void;
  join_room: (
    payload: JoinRoomPayload,
    ack: (res: Ack<{ playerId: string; playerToken: string }>) => void,
  ) => void;
  rejoin_room: (payload: RejoinRoomPayload, ack: (res: Ack) => void) => void;
  start_game: (payload: Record<string, never>, ack: (res: Ack) => void) => void;
  draw_card: (payload: DrawCardPayload, ack: (res: Ack) => void) => void;
  claim_route: (payload: ClaimRoutePayload, ack: (res: Ack) => void) => void;
  draw_tickets: (payload: Record<string, never>, ack: (res: Ack) => void) => void;
  cancel_ticket_draw: (payload: Record<string, never>, ack: (res: Ack) => void) => void;
  choose_tickets: (payload: ChooseTicketsPayload, ack: (res: Ack) => void) => void;
  leave_room: () => void;
}

const isDev = import.meta.env.DEV;
const explicitUrl = import.meta.env.VITE_SERVER_URL as string | undefined;
const SERVER_URL = explicitUrl ?? (isDev ? `${window.location.protocol}//${window.location.hostname}:3001` : undefined);

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = SERVER_URL
  ? io(SERVER_URL)
  : io();
