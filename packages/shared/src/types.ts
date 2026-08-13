// ---------- Map / board data ----------

export type TrainColor =
  | "red"
  | "blue"
  | "green"
  | "yellow"
  | "orange"
  | "purple"
  | "black"
  | "white";

export type RouteColor = TrainColor | "gray";

export type CardColor = TrainColor | "wild";

export interface City {
  id: string;
  name: string;
  nameJa: string;
  x: number;
  y: number;
}

export interface Route {
  id: string;
  from: string;
  to: string;
  length: number;
  color: RouteColor;
}

export interface DestinationTicket {
  id: string;
  from: string;
  to: string;
  points: number;
}

export interface MapDefinition {
  id: string;
  name: string;
  nameJa: string;
  viewBox: { width: number; height: number };
  cities: City[];
  routes: Route[];
  tickets: DestinationTicket[];
}

export type Language = "en" | "ja";

// ---------- Room / lobby ----------

export type RoomStatus = "lobby" | "starting" | "playing" | "finished";

export interface RoomPlayerSummary {
  id: string;
  name: string;
  connected: boolean;
  isHost: boolean;
}

export interface RoomView {
  roomCode: string;
  mapId: string;
  status: RoomStatus;
  hostId: string;
  players: RoomPlayerSummary[];
}

// ---------- Game state (server-authoritative) ----------

export type Hand = Record<CardColor, number>;

export interface ClaimedRoute {
  routeId: string;
  ownerId: string;
  colorUsed: TrainColor;
}

export interface PlayerTicket extends DestinationTicket {
  completed: boolean;
}

export type TurnPhase = "choosing_initial_tickets" | "awaiting_action" | "drew_one" | "choosing_tickets";

export interface PlayerState {
  id: string;
  name: string;
  hand: Hand;
  tickets: PlayerTicket[];
  pendingTicketOffer: DestinationTicket[] | null;
  /** true only during the simultaneous initial-ticket-choice phase */
  hasChosenInitialTickets: boolean;
  trainsRemaining: number;
}

export interface GameState {
  roomCode: string;
  mapId: string;
  status: RoomStatus;
  playerOrder: string[];
  players: Record<string, PlayerState>;
  deck: CardColor[];
  discard: CardColor[];
  faceUpCards: (CardColor | null)[];
  ticketDeck: DestinationTicket[];
  claimedRoutes: ClaimedRoute[];
  turnPlayerId: string;
  turnPhase: TurnPhase;
  isFinalRound: boolean;
  finalRoundTriggeredBy: string | null;
  finalRoundPlayersRemaining: string[];
  winnerId: string | "tie" | null;
  scores: ScoreBreakdown[] | null;
}

export interface ScoreBreakdown {
  playerId: string;
  routePoints: number;
  longestPathLength: number;
  longestPathBonus: number;
  ticketBonus: number;
  ticketPenalty: number;
  total: number;
}

// ---------- Per-player redacted view ----------

export interface PlayerGameView {
  roomCode: string;
  mapId: string;
  status: RoomStatus;
  turnPlayerId: string;
  turnPhase: TurnPhase;
  isFinalRound: boolean;
  finalRoundTriggeredBy: string | null;
  deckCount: number;
  discardCount: number;
  faceUpCards: (CardColor | null)[];
  ticketDeckCount: number;
  claimedRoutes: ClaimedRoute[];
  me: {
    playerId: string;
    name: string;
    hand: Hand;
    tickets: PlayerTicket[];
    pendingTicketOffer: DestinationTicket[] | null;
    trainsRemaining: number;
  };
  opponent: {
    playerId: string;
    name: string;
    handCount: number;
    ticketCount: number;
    trainsRemaining: number;
    connected: boolean;
  } | null;
  winnerId: string | "tie" | null;
  scores: ScoreBreakdown[] | null;
}

// ---------- Socket payloads ----------

export interface AckError {
  ok: false;
  code: string;
  message: string;
}

export type AckOk<T extends object = object> = { ok: true } & T;
export type Ack<T extends object = object> = AckOk<T> | AckError;

export interface CreateRoomPayload {
  playerName: string;
  mapId: string;
}

export interface JoinRoomPayload {
  roomCode: string;
  playerName: string;
}

export interface RejoinRoomPayload {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

export interface DrawCardPayload {
  source: "deck" | "faceup";
  faceUpIndex?: number;
}

export interface ClaimRoutePayload {
  routeId: string;
  colorUsed: TrainColor;
  wildsUsed: number;
}

export interface ChooseTicketsPayload {
  keptTicketIds: string[];
}

export interface ErrorPayload {
  code: string;
  message: string;
}
