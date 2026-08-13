import type { CardColor, DestinationTicket, Hand, MapDefinition, TrainColor } from "../types.js";

export const TRAIN_COLORS: TrainColor[] = [
  "red",
  "blue",
  "green",
  "yellow",
  "orange",
  "purple",
  "black",
  "white",
];

const CARDS_PER_COLOR = 12;
const WILD_COUNT = 14;

export function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createTrainCarDeck(): CardColor[] {
  const deck: CardColor[] = [];
  for (const color of TRAIN_COLORS) {
    for (let i = 0; i < CARDS_PER_COLOR; i++) deck.push(color);
  }
  for (let i = 0; i < WILD_COUNT; i++) deck.push("wild");
  return shuffle(deck);
}

export function createDestinationTicketDeck(map: MapDefinition): DestinationTicket[] {
  return shuffle(map.tickets);
}

export function createEmptyHand(): Hand {
  const hand = {} as Hand;
  for (const color of TRAIN_COLORS) hand[color] = 0;
  hand.wild = 0;
  return hand;
}
