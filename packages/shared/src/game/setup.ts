import type { CardColor, DestinationTicket, GameState, Hand, MapDefinition, PlayerState } from "../types.js";
import { createDestinationTicketDeck, createEmptyHand, createTrainCarDeck } from "./deck.js";

export const TRAINS_PER_PLAYER = 45;
const INITIAL_HAND_SIZE = 4;
const INITIAL_TICKET_OFFER_SIZE = 3;
const FACE_UP_SLOT_COUNT = 5;

export function dealInitialHands(
  deck: CardColor[],
  playerIds: string[],
  countEach = INITIAL_HAND_SIZE,
): { hands: Record<string, Hand>; deck: CardColor[] } {
  const remaining = deck.slice();
  const hands: Record<string, Hand> = {};
  for (const playerId of playerIds) {
    const hand = createEmptyHand();
    for (let i = 0; i < countEach; i++) {
      const card = remaining.pop();
      if (card) hand[card] += 1;
    }
    hands[playerId] = hand;
  }
  return { hands, deck: remaining };
}

export function dealInitialTicketOffers(
  ticketDeck: DestinationTicket[],
  playerIds: string[],
  count = INITIAL_TICKET_OFFER_SIZE,
): { offers: Record<string, DestinationTicket[]>; ticketDeck: DestinationTicket[] } {
  const remaining = ticketDeck.slice();
  const offers: Record<string, DestinationTicket[]> = {};
  for (const playerId of playerIds) {
    offers[playerId] = remaining.splice(0, count);
  }
  return { offers, ticketDeck: remaining };
}

export function createGameState(
  roomCode: string,
  map: MapDefinition,
  players: { id: string; name: string }[],
): GameState {
  const playerOrder = players.map((p) => p.id);

  const { hands, deck: deckAfterHands } = dealInitialHands(createTrainCarDeck(), playerOrder);
  let deck = deckAfterHands;

  const { offers, ticketDeck: ticketDeckAfterOffers } = dealInitialTicketOffers(
    createDestinationTicketDeck(map),
    playerOrder,
  );
  const ticketDeck = ticketDeckAfterOffers;

  const faceUpCards: (CardColor | null)[] = [];
  for (let i = 0; i < FACE_UP_SLOT_COUNT; i++) {
    const card = deck.pop();
    faceUpCards.push(card ?? null);
  }

  const playersState: Record<string, PlayerState> = {};
  for (const p of players) {
    playersState[p.id] = {
      id: p.id,
      name: p.name,
      hand: hands[p.id],
      tickets: [],
      pendingTicketOffer: offers[p.id],
      hasChosenInitialTickets: false,
      trainsRemaining: TRAINS_PER_PLAYER,
    };
  }

  return {
    roomCode,
    mapId: map.id,
    status: "starting",
    playerOrder,
    players: playersState,
    deck,
    discard: [],
    faceUpCards,
    ticketDeck,
    claimedRoutes: [],
    turnPlayerId: playerOrder[0],
    turnPhase: "choosing_initial_tickets",
    isFinalRound: false,
    finalRoundTriggeredBy: null,
    finalRoundPlayersRemaining: [],
    winnerId: null,
    scores: null,
  };
}
