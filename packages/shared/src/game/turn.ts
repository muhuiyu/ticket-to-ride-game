import type { GameState, MapDefinition } from "../types.js";
import { computeFinalScores } from "./scoring.js";

export function checkGameEndTrigger(state: GameState, playerId: string): boolean {
  return !state.isFinalRound && state.players[playerId].trainsRemaining <= 2;
}

/** Ends the current player's turn: handles final-round bookkeeping and hands off (or ends the game). */
export function advanceTurn(state: GameState, map: MapDefinition): GameState {
  const currentPlayerId = state.turnPlayerId;

  if (checkGameEndTrigger(state, currentPlayerId)) {
    state.isFinalRound = true;
    state.finalRoundTriggeredBy = currentPlayerId;
    state.finalRoundPlayersRemaining = state.playerOrder.filter((id) => id !== currentPlayerId);
  } else if (state.isFinalRound) {
    state.finalRoundPlayersRemaining = state.finalRoundPlayersRemaining.filter((id) => id !== currentPlayerId);
  }

  if (state.isFinalRound && state.finalRoundPlayersRemaining.length === 0) {
    const { scores, winnerId } = computeFinalScores(state, map);
    state.status = "finished";
    state.scores = scores;
    state.winnerId = winnerId;
    return state;
  }

  const idx = state.playerOrder.indexOf(currentPlayerId);
  const nextIdx = (idx + 1) % state.playerOrder.length;
  state.turnPlayerId = state.playerOrder[nextIdx];
  state.turnPhase = "awaiting_action";
  return state;
}
