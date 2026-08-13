import type { ClaimedRoute, Language, MapDefinition, Route } from "@ttr/shared";
import { MY_ROUTE_COLOR, OPPONENT_ROUTE_COLOR, ROUTE_COLOR_HEX } from "../colors.js";
import { cityName } from "../i18n/helpers.js";

interface BoardSvgProps {
  map: MapDefinition;
  claimedRoutes: ClaimedRoute[];
  myPlayerId: string;
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  language: Language;
  highlightedRouteIds?: ReadonlySet<string>;
  highlightedCityIds?: ReadonlySet<string>;
}

const PARALLEL_OFFSET = 11;
const HIGHLIGHT_COLOR = "#fbbf24";
const MAP_BG = "#0b1220";
const CASING_COLOR = "#0b1220";
const LABEL_HALO = "#0b1220";
const STATION_FILL = "#f8fafc";
const STATION_STROKE = "#0f172a";

function pairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

/** Groups routes sharing the same city pair, so parallel/dual routes can be offset apart when drawn. */
function groupParallelRoutes(routes: Route[]): Map<string, Route[]> {
  const groups = new Map<string, Route[]>();
  for (const route of routes) {
    const key = pairKey(route.from, route.to);
    const group = groups.get(key);
    if (group) group.push(route);
    else groups.set(key, [route]);
  }
  return groups;
}

interface TrainCarProps {
  cx: number;
  cy: number;
  angleDeg: number;
  length: number;
  width: number;
  color: string;
}

function TrainCar({ cx, cy, angleDeg, length, width, color }: TrainCarProps) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${angleDeg})`} pointerEvents="none">
      <rect x={-length / 2} y={-width / 2} width={length} height={width} rx={1.5} fill={color} stroke="#0f172a" strokeWidth={0.75} />
      <rect x={-length / 2 + 1} y={-width / 2 + 0.75} width={length - 2} height={(width - 1.5) / 2} rx={1} fill="#ffffff" opacity={0.3} />
    </g>
  );
}

export function BoardSvg({
  map,
  claimedRoutes,
  myPlayerId,
  selectedRouteId,
  onSelectRoute,
  language,
  highlightedRouteIds,
  highlightedCityIds,
}: BoardSvgProps) {
  const cityById = new Map(map.cities.map((c) => [c.id, c]));
  const claimedByRouteId = new Map(claimedRoutes.map((cr) => [cr.routeId, cr]));
  const parallelGroups = groupParallelRoutes(map.routes);

  const patternId = `board-dots-${map.id}`;

  return (
    <svg
      viewBox={`0 0 ${map.viewBox.width} ${map.viewBox.height}`}
      className="board-svg"
      role="img"
      aria-label="Game board"
    >
      <defs>
        <pattern id={patternId} width={36} height={36} patternUnits="userSpaceOnUse">
          <circle cx={1} cy={1} r={1} fill="#ffffff" opacity={0.06} />
        </pattern>
        <radialGradient id="board-vignette" cx="50%" cy="42%" r="75%">
          <stop offset="0%" stopColor="#1e293b" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#1e293b" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={map.viewBox.width} height={map.viewBox.height} rx={18} fill={MAP_BG} />
      <rect x={0} y={0} width={map.viewBox.width} height={map.viewBox.height} rx={18} fill="url(#board-vignette)" />
      <rect x={0} y={0} width={map.viewBox.width} height={map.viewBox.height} rx={18} fill={`url(#${patternId})`} />

      {map.routes.map((route) => {
        const from = cityById.get(route.from)!;
        const to = cityById.get(route.to)!;
        const claim = claimedByRouteId.get(route.id);
        const isMine = claim?.ownerId === myPlayerId;
        const isClaimed = Boolean(claim);
        const isSelected = selectedRouteId === route.id;

        // Offset parallel/dual routes sideways so both tracks are visible side by side.
        const group = parallelGroups.get(pairKey(route.from, route.to))!;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const lineLen = Math.hypot(dx, dy) || 1;
        const perpX = -dy / lineLen;
        const perpY = dx / lineLen;
        const indexInGroup = group.indexOf(route);
        const offsetSign = group.length > 1 ? (indexInGroup === 0 ? -1 : 1) : 0;
        const fromX = from.x + perpX * PARALLEL_OFFSET * offsetSign;
        const fromY = from.y + perpY * PARALLEL_OFFSET * offsetSign;
        const toX = to.x + perpX * PARALLEL_OFFSET * offsetSign;
        const toY = to.y + perpY * PARALLEL_OFFSET * offsetSign;
        const midX = (fromX + toX) / 2;
        const midY = (fromY + toY) / 2;

        const lineColor = ROUTE_COLOR_HEX[route.color];
        const ownerColor = isClaimed ? (isMine ? MY_ROUTE_COLOR : OPPONENT_ROUTE_COLOR) : null;
        const angleDeg = (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI;

        const isHighlighted = highlightedRouteIds?.has(route.id) ?? false;

        return (
          <g key={route.id}>
            {isHighlighted && (
              <line
                x1={fromX}
                y1={fromY}
                x2={toX}
                y2={toY}
                stroke={HIGHLIGHT_COLOR}
                strokeWidth={14}
                strokeLinecap="round"
                opacity={0.55}
                className="route-highlight-halo"
                pointerEvents="none"
              />
            )}
            <line
              x1={fromX}
              y1={fromY}
              x2={toX}
              y2={toY}
              stroke="#00000000"
              strokeWidth={14}
              pointerEvents="stroke"
              onClick={() => !isClaimed && onSelectRoute(route.id)}
              style={{ cursor: isClaimed ? "default" : "pointer" }}
            />

            {isClaimed ? (
              <>
                <line
                  x1={fromX}
                  y1={fromY}
                  x2={toX}
                  y2={toY}
                  stroke={CASING_COLOR}
                  strokeWidth={9.5}
                  strokeLinecap="round"
                  pointerEvents="none"
                />
                {Array.from({ length: route.length }, (_, i) => {
                  const t = (i + 0.5) / route.length;
                  const segLen = lineLen / route.length;
                  return (
                    <TrainCar
                      key={i}
                      cx={fromX + (toX - fromX) * t}
                      cy={fromY + (toY - fromY) * t}
                      angleDeg={angleDeg}
                      length={segLen * 0.72}
                      width={7}
                      color={lineColor}
                    />
                  );
                })}
              </>
            ) : (
              <>
                <line
                  x1={fromX}
                  y1={fromY}
                  x2={toX}
                  y2={toY}
                  stroke={CASING_COLOR}
                  strokeWidth={isSelected ? 8.5 : 6.5}
                  strokeLinecap="round"
                  pointerEvents="none"
                />
                <line
                  x1={fromX}
                  y1={fromY}
                  x2={toX}
                  y2={toY}
                  stroke={lineColor}
                  strokeWidth={isSelected ? 6 : 4.25}
                  strokeLinecap="round"
                  strokeDasharray={route.color === "gray" ? "9 6" : undefined}
                  opacity={0.9}
                  pointerEvents="none"
                />
              </>
            )}

            {ownerColor ? (
              <circle cx={midX} cy={midY} r={10.5} fill={ownerColor} stroke={STATION_STROKE} strokeWidth={2} pointerEvents="none" />
            ) : (
              <circle cx={midX} cy={midY} r={9.5} fill={STATION_STROKE} stroke={lineColor} strokeWidth={2.25} pointerEvents="none" />
            )}
            <text
              x={midX}
              y={midY + 3}
              textAnchor="middle"
              fontSize={9}
              fontWeight={700}
              fill={ownerColor ? "#0f172a" : "#f1f5f9"}
              pointerEvents="none"
            >
              {route.length}
            </text>
          </g>
        );
      })}

      {map.cities.map((city) => {
        const isCityHighlighted = highlightedCityIds?.has(city.id) ?? false;
        return (
          <g key={city.id}>
            {isCityHighlighted && (
              <circle
                cx={city.x}
                cy={city.y}
                r={14}
                fill="none"
                stroke={HIGHLIGHT_COLOR}
                strokeWidth={3}
                className="city-highlight-ring"
              />
            )}
            <circle cx={city.x} cy={city.y} r={7.5} fill={STATION_FILL} stroke={STATION_STROKE} strokeWidth={2.25} />
            <text
              x={city.x}
              y={city.y - 13}
              textAnchor="middle"
              fontSize={12}
              fill="#f8fafc"
              fontWeight={700}
              stroke={LABEL_HALO}
              strokeWidth={3.5}
              strokeLinejoin="round"
              paintOrder="stroke"
              pointerEvents="none"
            >
              {cityName(city, language)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
