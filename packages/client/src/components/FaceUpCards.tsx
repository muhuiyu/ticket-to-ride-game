import type { CardColor } from "@ttr/shared";
import { CARD_COLOR_CSS } from "../colors.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import type { TranslationKey } from "../i18n/translations.js";

interface FaceUpCardsProps {
  faceUpCards: (CardColor | null)[];
  deckCount: number;
  canDraw: boolean;
  onDrawFaceUp: (index: number) => void;
  onDrawDeck: () => void;
}

export function FaceUpCards({ faceUpCards, deckCount, canDraw, onDrawFaceUp, onDrawDeck }: FaceUpCardsProps) {
  const { t } = useLanguage();
  return (
    <div className="face-up-row">
      {faceUpCards.map((card, index) => (
        <button
          key={index}
          className="draw-card face-up-card"
          disabled={!canDraw || !card}
          onClick={() => onDrawFaceUp(index)}
          style={{ background: card ? CARD_COLOR_CSS[card] : "#27272a" }}
          title={card ? t(`color.${card}` as TranslationKey) : t("game.emptySlot")}
        />
      ))}
      <button
        className="draw-card deck-pile"
        disabled={!canDraw || deckCount === 0}
        onClick={onDrawDeck}
        title={t("game.drawFromDeck")}
      >
        <span>{deckCount}</span>
      </button>
    </div>
  );
}
