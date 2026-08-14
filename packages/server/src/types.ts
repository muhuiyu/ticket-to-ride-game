import type { GameState, RoomStatus } from "@ttr/shared";

export interface RoomPlayerInternal {
  id: string;
  name: string;
  socketId: string | null;
  token: string;
  connected: boolean;
}

export interface RoomInternal {
  code: string;
  mapId: string;
  status: RoomStatus;
  hostId: string;
  players: RoomPlayerInternal[];
  gameState: GameState | null;
  lastActivityAt: number;
}
