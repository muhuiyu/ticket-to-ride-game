import type { MapDefinition } from "../types.js";
import { osakaMetroMap } from "./osakaMetroMap.js";
import { tokyoMetroMap } from "./tokyoMetroMap.js";
import { usaMap } from "./usaMap.js";

export const mapRegistry: MapDefinition[] = [osakaMetroMap, tokyoMetroMap, usaMap];

export function getMapById(mapId: string): MapDefinition {
  const map = mapRegistry.find((m) => m.id === mapId);
  if (!map) {
    throw new Error(`Unknown mapId: ${mapId}`);
  }
  return map;
}
