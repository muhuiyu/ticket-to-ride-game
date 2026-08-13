import type { MapDefinition, Route } from "../types.js";

/**
 * Shortest route path between two cities by total length, over the whole
 * board's routes (regardless of claim status) — used to give players a
 * visual hint of how a destination ticket could be connected, not a rules
 * check. Plain Dijkstra; trivial cost at this board size.
 */
export function findShortestRoutePath(map: MapDefinition, fromCityId: string, toCityId: string): Route[] | null {
  if (fromCityId === toCityId) return [];

  const dist = new Map<string, number>();
  const prevRoute = new Map<string, Route>();
  const prevCity = new Map<string, string>();
  const visited = new Set<string>();

  for (const city of map.cities) dist.set(city.id, Infinity);
  dist.set(fromCityId, 0);

  while (true) {
    let current: string | null = null;
    let currentDist = Infinity;
    for (const [cityId, d] of dist) {
      if (!visited.has(cityId) && d < currentDist) {
        current = cityId;
        currentDist = d;
      }
    }
    if (current === null || current === toCityId) break;
    visited.add(current);

    for (const route of map.routes) {
      let neighbor: string | null = null;
      if (route.from === current) neighbor = route.to;
      else if (route.to === current) neighbor = route.from;
      if (!neighbor || visited.has(neighbor)) continue;

      const newDist = currentDist + route.length;
      if (newDist < (dist.get(neighbor) ?? Infinity)) {
        dist.set(neighbor, newDist);
        prevRoute.set(neighbor, route);
        prevCity.set(neighbor, current);
      }
    }
  }

  if (!prevCity.has(toCityId)) return null;

  const path: Route[] = [];
  let cur = toCityId;
  while (cur !== fromCityId) {
    const route = prevRoute.get(cur);
    if (!route) return null;
    path.unshift(route);
    cur = prevCity.get(cur)!;
  }
  return path;
}
