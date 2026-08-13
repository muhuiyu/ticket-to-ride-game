import type { Hand } from "@ttr/shared";
import { CARD_COLOR_CSS } from "../colors.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import type { TranslationKey } from "../i18n/translations.js";

export function PlayerHand({ hand }: { hand: Hand }) {
  const { t } = useLanguage();
  const entries = Object.entries(hand) as [keyof Hand, number][];
  return (
    <div className="player-hand">
      {entries.map(([color, count]) => (
        <div key={color} className="card-chip" title={t(`color.${color}` as TranslationKey)}>
          <span className="card-swatch" style={{ background: CARD_COLOR_CSS[color] }} />
          <span className="card-count">{count}</span>
        </div>
      ))}
    </div>
  );
}
