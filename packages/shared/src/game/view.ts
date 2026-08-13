import type { GameState, MapDefinition, PlayerGameView } from "../types.js";
import { playerHasConnection } from "./scoring.js";

export function toPlayerView(
  state: GameState,
  playerId: string,
  map: MapDefinition,
  opponentConnected: boolean,
): PlayerGameView {
  const me = state.players[playerId];
  const opponentId = state.playerOrder.find((id) => id !== playerId) ?? null;
  const opponent = opponentId ? state.players[opponentId] : null;

  const meTickets = me.tickets.map((t) => ({
    ...t,
    completed: playerHasConnection(state.claimedRoutes, map, playerId, t.from, t.to),
  }));

  const handCount = (h: typeof me.hand) => Object.values(h).reduce((a, b) => a + b, 0);

  return {
    roomCode: state.roomCode,
    mapId: state.mapId,
    status: state.status,
    turnPlayerId: state.turnPlayerId,
    turnPhase: state.turnPhase,
    isFinalRound: state.isFinalRound,
    finalRoundTriggeredBy: state.finalRoundTriggeredBy,
    deckCount: state.deck.length,
    discardCount: state.discard.length,
    faceUpCards: state.faceUpCards,
    ticketDeckCount: state.ticketDeck.length,
    claimedRoutes: state.claimedRoutes,
    me: {
      playerId: me.id,
      name: me.name,
      hand: me.hand,
      tickets: meTickets,
      pendingTicketOffer: me.pendingTicketOffer,
      trainsRemaining: me.trainsRemaining,
    },
    opponent: opponent
      ? {
          playerId: opponent.id,
          name: opponent.name,
          handCount: handCount(opponent.hand),
          ticketCount: opponent.tickets.length,
          trainsRemaining: opponent.trainsRemaining,
          connected: opponentConnected,
        }
      : null,
    winnerId: state.winnerId,
    scores: state.scores,
  };
}
