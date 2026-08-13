import type { ClaimedRoute, GameState, MapDefinition, ScoreBreakdown } from "../types.js";

const ROUTE_LENGTH_SCORE: Record<number, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 10, 6: 15 };

/** Official Ticket to Ride bonus for the longest continuous route(s); ties all get it. */
export const LONGEST_PATH_BONUS = 10;

export function scoreRouteLength(length: number): number {
  return ROUTE_LENGTH_SCORE[length] ?? 0;
}

export function playerHasConnection(
  claimedRoutes: ClaimedRoute[],
  map: MapDefinition,
  playerId: string,
  cityA: string,
  cityB: string,
): boolean {
  const adjacency = new Map<string, string[]>();
  for (const cr of claimedRoutes) {
    if (cr.ownerId !== playerId) continue;
    const route = map.routes.find((r) => r.id === cr.routeId);
    if (!route) continue;
    if (!adjacency.has(route.from)) adjacency.set(route.from, []);
    if (!adjacency.has(route.to)) adjacency.set(route.to, []);
    adjacency.get(route.from)!.push(route.to);
    adjacency.get(route.to)!.push(route.from);
  }

  const visited = new Set<string>([cityA]);
  const queue = [cityA];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === cityB) return true;
    for (const next of adjacency.get(current) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited.has(cityB);
}

/**
 * Longest continuous path (by total train-car length, not edge count) a
 * player could travel over their own claimed routes without reusing the
 * same route twice — a trail, so it may pass back through a junction city.
 * Board sizes here are small (well under 20 routes total), so a plain DFS
 * over every unused edge from every starting city is fast enough.
 */
export function computeLongestPath(claimedRoutes: ClaimedRoute[], map: MapDefinition, playerId: string): number {
  const edges = claimedRoutes
    .filter((cr) => cr.ownerId === playerId)
    .map((cr) => map.routes.find((r) => r.id === cr.routeId))
    .filter((route): route is NonNullable<typeof route> => Boolean(route));

  if (edges.length === 0) return 0;

  let maxLength = 0;
  const usedEdgeIds = new Set<string>();

  function dfs(currentCity: string, currentLength: number): void {
    maxLength = Math.max(maxLength, currentLength);
    for (const edge of edges) {
      if (usedEdgeIds.has(edge.id)) continue;
      if (edge.from !== currentCity && edge.to !== currentCity) continue;
      const nextCity = edge.from === currentCity ? edge.to : edge.from;
      usedEdgeIds.add(edge.id);
      dfs(nextCity, currentLength + edge.length);
      usedEdgeIds.delete(edge.id);
    }
  }

  const startCities = new Set<string>();
  for (const edge of edges) {
    startCities.add(edge.from);
    startCities.add(edge.to);
  }
  for (const city of startCities) {
    dfs(city, 0);
  }

  return maxLength;
}

export function computeFinalScores(
  state: GameState,
  map: MapDefinition,
): { scores: ScoreBreakdown[]; winnerId: string | "tie" } {
  const longestPathByPlayer = new Map(
    state.playerOrder.map((playerId) => [playerId, computeLongestPath(state.claimedRoutes, map, playerId)]),
  );
  const maxPathLength = Math.max(0, ...longestPathByPlayer.values());

  const scores: ScoreBreakdown[] = state.playerOrder.map((playerId) => {
    const player = state.players[playerId];
    const routePoints = state.claimedRoutes
      .filter((cr) => cr.ownerId === playerId)
      .reduce((sum, cr) => {
        const route = map.routes.find((r) => r.id === cr.routeId);
        return sum + (route ? scoreRouteLength(route.length) : 0);
      }, 0);

    let ticketBonus = 0;
    let ticketPenalty = 0;
    for (const ticket of player.tickets) {
      const completed = playerHasConnection(state.claimedRoutes, map, playerId, ticket.from, ticket.to);
      if (completed) ticketBonus += ticket.points;
      else ticketPenalty += ticket.points;
    }

    const longestPathLength = longestPathByPlayer.get(playerId) ?? 0;
    const longestPathBonus = maxPathLength > 0 && longestPathLength === maxPathLength ? LONGEST_PATH_BONUS : 0;

    return {
      playerId,
      routePoints,
      longestPathLength,
      longestPathBonus,
      ticketBonus,
      ticketPenalty,
      total: routePoints + longestPathBonus + ticketBonus - ticketPenalty,
    };
  });

  let winnerId: string | "tie" = "tie";
  let best = -Infinity;
  let tie = false;
  for (const s of scores) {
    if (s.total > best) {
      best = s.total;
      winnerId = s.playerId;
      tie = false;
    } else if (s.total === best) {
      tie = true;
    }
  }
  if (tie) winnerId = "tie";

  return { scores, winnerId };
}
