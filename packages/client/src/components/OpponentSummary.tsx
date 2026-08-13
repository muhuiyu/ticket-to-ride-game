import type { PlayerGameView } from "@ttr/shared";
import { useLanguage } from "../i18n/LanguageContext.js";

export function OpponentSummary({ opponent }: { opponent: NonNullable<PlayerGameView["opponent"]> }) {
  const { t } = useLanguage();
  return (
    <div className="opponent-summary">
      <div className="opponent-name">
        <span className={`status-dot ${opponent.connected ? "online" : "offline"}`} />
        {opponent.name}
      </div>
      <div className="opponent-stats">
        <span>{t("opponent.cards", { n: opponent.handCount })}</span>
        <span>{t("opponent.tickets", { n: opponent.ticketCount })}</span>
        <span>{t("opponent.trains", { n: opponent.trainsRemaining })}</span>
      </div>
    </div>
  );
}
