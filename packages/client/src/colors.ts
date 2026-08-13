import type { CardColor, RouteColor, TrainColor } from "@ttr/shared";

export const TRAIN_COLOR_HEX: Record<TrainColor, string> = {
  red: "#ef4444",
  blue: "#3b82f6",
  green: "#22c55e",
  yellow: "#eab308",
  orange: "#f97316",
  purple: "#a855f7",
  black: "#3f3f46",
  white: "#f4f4f5",
};

export const ROUTE_COLOR_HEX: Record<RouteColor, string> = {
  ...TRAIN_COLOR_HEX,
  gray: "#9ca3af",
};

export const CARD_COLOR_CSS: Record<CardColor, string> = {
  ...TRAIN_COLOR_HEX,
  wild: "linear-gradient(135deg, #ef4444, #eab308, #22c55e, #3b82f6, #a855f7)",
};

export function needsLightText(color: TrainColor): boolean {
  return color === "black" || color === "purple" || color === "blue" || color === "red" || color === "green";
}

// Ownership accent colors — deliberately outside the route-color palette above
// (cyan/pink have no route counterpart) so a claimed route's owner marker never
// gets confused with the route's own true color.
export const MY_ROUTE_COLOR = "#22d3ee";
export const OPPONENT_ROUTE_COLOR = "#f472b6";
