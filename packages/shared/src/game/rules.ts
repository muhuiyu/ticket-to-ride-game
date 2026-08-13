import type {
  CardColor,
  ChooseTicketsPayload,
  ClaimRoutePayload,
  DrawCardPayload,
  GameState,
  MapDefinition,
  Route,
} from "../types.js";
import { shuffle } from "./deck.js";
import { advanceTurn } from "./turn.js";

export type ValidationResult = { ok: true } | { ok: false; code: string; message: string };

function ok(): ValidationResult {
  return { ok: true };
}
function fail(code: string, message: string): ValidationResult {
  return { ok: false, code, message };
}

function ensureDeckHasCards(state: GameState): void {
  if (state.deck.length === 0 && state.discard.length > 0) {
    state.deck = shuffle(state.discard);
    state.discard = [];
  }
}

function refillFaceUpSlot(state: GameState, index: number): void {
  ensureDeckHasCards(state);
  const card = state.deck.pop();
  state.faceUpCards[index] = card ?? null;
}

/**
 * Some central city pairs have two parallel routes (like double routes on the
 * official board). Both are independently claimable — including by different
 * players — but a single player may not own both of the same pair.
 */
export function findSiblingRoutes(map: MapDefinition, route: Route): Route[] {
  return map.routes.filter(
    (r) =>
      r.id !== route.id &&
      ((r.from === route.from && r.to === route.to) || (r.from === route.to && r.to === route.from)),
  );
}

// ---------- draw card ----------

export function canDrawCard(state: GameState, playerId: string, payload: DrawCardPayload): ValidationResult {
  if (state.status !== "playing") return fail("GAME_NOT_ACTIVE", "The game is not in progress.");
  if (state.turnPlayerId !== playerId) return fail("NOT_YOUR_TURN", "It's not your turn.");
  if (state.turnPhase !== "awaiting_action" && state.turnPhase !== "drew_one") {
    return fail("INVALID_PHASE", "You can't draw a card right now.");
  }
  if (payload.source === "deck") {
    if (state.deck.length === 0 && state.discard.length === 0) {
      return fail("DECK_EMPTY", "No cards left to draw.");
    }
    return ok();
  }
  const idx = payload.faceUpIndex;
  if (idx === undefined || idx < 0 || idx > 4) return fail("INVALID_INDEX", "Invalid face-up card slot.");
  const card = state.faceUpCards[idx];
  if (!card) return fail("EMPTY_SLOT", "That face-up slot is empty.");
  if (card === "wild" && state.turnPhase === "drew_one") {
    return fail("CANNOT_DRAW_WILD_AS_SECOND", "You can't take a wild card as your second draw.");
  }
  return ok();
}

export function applyDrawCard(
  state: GameState,
  playerId: string,
  payload: DrawCardPayload,
  map: MapDefinition,
): GameState {
  const player = state.players[playerId];
  let drawnCard: CardColor;

  if (payload.source === "deck") {
    ensureDeckHasCards(state);
    drawnCard = state.deck.pop()!;
  } else {
    const idx = payload.faceUpIndex!;
    drawnCard = state.faceUpCards[idx]!;
    refillFaceUpSlot(state, idx);
  }

  player.hand[drawnCard] += 1;

  const tookFaceUpWild = payload.source === "faceup" && drawnCard === "wild";
  if (tookFaceUpWild || state.turnPhase === "drew_one") {
    return advanceTurn(state, map);
  }
  state.turnPhase = "drew_one";
  return state;
}

// ---------- claim route ----------

export function canClaimRoute(
  state: GameState,
  playerId: string,
  payload: ClaimRoutePayload,
  map: MapDefinition,
): ValidationResult {
  if (state.status !== "playing") return fail("GAME_NOT_ACTIVE", "The game is not in progress.");
  if (state.turnPlayerId !== playerId) return fail("NOT_YOUR_TURN", "It's not your turn.");
  if (state.turnPhase !== "awaiting_action") return fail("INVALID_PHASE", "You can't claim a route right now.");

  const route = map.routes.find((r) => r.id === payload.routeId);
  if (!route) return fail("ROUTE_NOT_FOUND", "That route doesn't exist.");
  if (state.claimedRoutes.some((cr) => cr.routeId === route.id)) {
    return fail("ROUTE_CLAIMED", "That route has already been claimed.");
  }
  const siblingIds = findSiblingRoutes(map, route).map((r) => r.id);
  if (siblingIds.length > 0 && state.claimedRoutes.some((cr) => siblingIds.includes(cr.routeId) && cr.ownerId === playerId)) {
    return fail("DUPLICATE_CONNECTION", "You already have a route between these cities.");
  }
  if (route.color !== "gray" && payload.colorUsed !== route.color) {
    return fail("COLOR_MISMATCH", `This route requires ${route.color} cards.`);
  }

  const wildsUsed = payload.wildsUsed ?? 0;
  if (wildsUsed < 0 || wildsUsed > route.length) return fail("INVALID_WILDS", "Invalid number of wild cards.");
  const coloredNeeded = route.length - wildsUsed;

  const player = state.players[playerId];
  if (player.hand[payload.colorUsed] < coloredNeeded) {
    return fail("NOT_ENOUGH_CARDS", "You don't have enough matching cards.");
  }
  if (player.hand.wild < wildsUsed) return fail("NOT_ENOUGH_WILDS", "You don't have enough wild cards.");
  if (player.trainsRemaining < route.length) return fail("NOT_ENOUGH_TRAINS", "You don't have enough trains left.");

  return ok();
}

export function applyClaimRoute(
  state: GameState,
  playerId: string,
  payload: ClaimRoutePayload,
  map: MapDefinition,
): GameState {
  const route = map.routes.find((r) => r.id === payload.routeId)!;
  const player = state.players[playerId];
  const wildsUsed = payload.wildsUsed ?? 0;
  const coloredUsed = route.length - wildsUsed;

  player.hand[payload.colorUsed] -= coloredUsed;
  player.hand.wild -= wildsUsed;
  for (let i = 0; i < coloredUsed; i++) state.discard.push(payload.colorUsed);
  for (let i = 0; i < wildsUsed; i++) state.discard.push("wild");

  player.trainsRemaining -= route.length;
  state.claimedRoutes.push({ routeId: route.id, ownerId: playerId, colorUsed: payload.colorUsed });

  return advanceTurn(state, map);
}

// ---------- draw destination tickets ----------

export function canDrawTickets(state: GameState, playerId: string): ValidationResult {
  if (state.status !== "playing") return fail("GAME_NOT_ACTIVE", "The game is not in progress.");
  if (state.turnPlayerId !== playerId) return fail("NOT_YOUR_TURN", "It's not your turn.");
  if (state.turnPhase !== "awaiting_action") return fail("INVALID_PHASE", "You can't draw tickets right now.");
  if (state.ticketDeck.length === 0) return fail("TICKET_DECK_EMPTY", "No destination tickets left.");
  return ok();
}

export function applyDrawTickets(state: GameState, playerId: string): GameState {
  const player = state.players[playerId];
  const offer = state.ticketDeck.splice(0, Math.min(3, state.ticketDeck.length));
  player.pendingTicketOffer = offer;
  state.turnPhase = "choosing_tickets";
  return state;
}

// ---------- cancel a mid-game ticket draw ----------
// Deliberately mid-game only: the initial ticket deal (turnPhase
// "choosing_initial_tickets") still requires keeping at least one, matching
// standard Ticket to Ride setup. Mid-game draws are a full optional action in
// this simplified ruleset, so backing out entirely and trying something else
// with the same turn is a reasonable casual-play allowance.

export function canCancelTicketDraw(state: GameState, playerId: string): ValidationResult {
  if (state.status !== "playing") return fail("GAME_NOT_ACTIVE", "The game is not in progress.");
  if (state.turnPlayerId !== playerId) return fail("NOT_YOUR_TURN", "It's not your turn.");
  if (state.turnPhase !== "choosing_tickets") return fail("INVALID_PHASE", "You aren't choosing tickets right now.");
  const offer = state.players[playerId].pendingTicketOffer;
  if (!offer || offer.length === 0) return fail("NO_OFFER", "You have no pending tickets to choose from.");
  return ok();
}

export function applyCancelTicketDraw(state: GameState, playerId: string): GameState {
  const player = state.players[playerId];
  const offer = player.pendingTicketOffer!;
  state.ticketDeck.push(...offer);
  player.pendingTicketOffer = null;
  state.turnPhase = "awaiting_action";
  return state;
}

// ---------- choose tickets (initial deal or mid-game draw) ----------

export function canChooseTickets(
  state: GameState,
  playerId: string,
  payload: ChooseTicketsPayload,
): ValidationResult {
  const player = state.players[playerId];
  const offer = player.pendingTicketOffer;
  if (!offer || offer.length === 0) return fail("NO_OFFER", "You have no pending tickets to choose from.");

  const isInitialPhase = state.status === "starting";
  if (!isInitialPhase) {
    if (state.status !== "playing") return fail("GAME_NOT_ACTIVE", "The game is not in progress.");
    if (state.turnPlayerId !== playerId) return fail("NOT_YOUR_TURN", "It's not your turn.");
    if (state.turnPhase !== "choosing_tickets") return fail("INVALID_PHASE", "You aren't choosing tickets right now.");
  }

  if (payload.keptTicketIds.length < 1) return fail("MUST_KEEP_ONE", "You must keep at least one ticket.");
  const offerIds = new Set(offer.map((t) => t.id));
  for (const id of payload.keptTicketIds) {
    if (!offerIds.has(id)) return fail("INVALID_TICKET", "You can only keep tickets that were offered.");
  }
  return ok();
}

export function applyChooseTickets(
  state: GameState,
  playerId: string,
  payload: ChooseTicketsPayload,
  map: MapDefinition,
): GameState {
  const player = state.players[playerId];
  const offer = player.pendingTicketOffer!;
  const keptIds = new Set(payload.keptTicketIds);

  for (const ticket of offer) {
    if (keptIds.has(ticket.id)) {
      player.tickets.push({ ...ticket, completed: false });
    } else {
      state.ticketDeck.push(ticket);
    }
  }
  player.pendingTicketOffer = null;

  const isInitialPhase = state.status === "starting";
  if (isInitialPhase) {
    player.hasChosenInitialTickets = true;
    const allChosen = state.playerOrder.every((id) => state.players[id].hasChosenInitialTickets);
    if (allChosen) {
      state.status = "playing";
      state.turnPlayerId = state.playerOrder[0];
      state.turnPhase = "awaiting_action";
    }
    return state;
  }

  return advanceTurn(state, map);
}
