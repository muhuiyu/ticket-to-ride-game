import { useState } from "react";
import type { DestinationTicket } from "@ttr/shared";
import { useLanguage } from "../i18n/LanguageContext.js";

interface TicketChooserProps {
  offer: DestinationTicket[];
  minKeep?: number;
  title: string;
  formatCity: (cityId: string) => string;
  onConfirm: (keptTicketIds: string[]) => void;
  /** When provided, shows an X button letting the player back out entirely (mid-game draws only). */
  onCancel?: () => void;
}

export function TicketChooser({ offer, minKeep = 1, title, formatCity, onConfirm, onCancel }: TicketChooserProps) {
  const { t } = useLanguage();
  const [kept, setKept] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setKept((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="modal-overlay">
      <div className="modal ticket-chooser">
        <div className="modal-header">
          <h2>{title}</h2>
          {onCancel && (
            <button className="modal-close-button" onClick={onCancel} aria-label={t("ticket.close")} title={t("ticket.close")}>
              ×
            </button>
          )}
        </div>
        <p>{t("ticket.keepAtLeast", { n: minKeep })}</p>
        <ul className="ticket-offer-list">
          {offer.map((ticket) => (
            <li key={ticket.id}>
              <label>
                <input type="checkbox" checked={kept.has(ticket.id)} onChange={() => toggle(ticket.id)} />
                <span>
                  {formatCity(ticket.from)} &rarr; {formatCity(ticket.to)}
                </span>
                <span className="ticket-points">{ticket.points} pts</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="ticket-chooser-actions">
          <button
            className="primary-button"
            disabled={kept.size < minKeep}
            onClick={() => onConfirm(Array.from(kept))}
          >
            {t("ticket.confirm")}
          </button>
        </div>
        {onCancel && <p className="hint">{t("ticket.cancelHint")}</p>}
      </div>
    </div>
  );
}
