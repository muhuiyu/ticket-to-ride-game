import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.js";

const ROUTE_SCORE_TABLE: [number, number][] = [
  [1, 1],
  [2, 2],
  [3, 4],
  [4, 7],
  [5, 10],
  [6, 15],
];

function RouteIcon({ color = "#3b82f6" }: { color?: string }) {
  return (
    <svg viewBox="0 0 80 24" width="64" height="20" aria-hidden="true">
      <circle cx="6" cy="12" r="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
      <circle cx="74" cy="12" r="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
      {[14, 38].map((x) => (
        <g key={x}>
          <rect x={x} y={9} width={22} height={6} rx={1.5} fill={color} stroke="#0f172a" strokeWidth={0.5} />
          <rect x={x + 0.5} y={9.5} width={21} height={2.5} rx={1} fill="#ffffff" opacity={0.3} />
        </g>
      ))}
    </svg>
  );
}

function CardsIcon() {
  const colors = ["#ef4444", "#3b82f6", "#22c55e"];
  return (
    <svg viewBox="0 0 60 40" width="48" height="32" aria-hidden="true">
      {colors.map((c, i) => (
        <rect
          key={c}
          x={4 + i * 14}
          y={6}
          width={24}
          height={30}
          rx={3}
          fill={c}
          stroke="#0f172a"
          strokeWidth={1}
          transform={`rotate(${(i - 1) * 12} ${16 + i * 14} 21)`}
        />
      ))}
    </svg>
  );
}

function TicketIcon() {
  return (
    <svg viewBox="0 0 64 32" width="56" height="28" aria-hidden="true">
      <rect x={2} y={4} width={60} height={24} rx={4} fill="#334155" stroke="#64748b" strokeWidth={1.5} />
      <circle cx={6} cy={16} r={3} fill="#0f172a" />
      <circle cx={58} cy={16} r={3} fill="#0f172a" />
      <line x1={12} y1={16} x2={52} y2={16} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="3 3" />
      <path d="M40 11 L46 16 L40 21" fill="none" stroke="#38bdf8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HelpButton() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="help-button"
        onClick={() => setOpen(true)}
        aria-label={t("help.openButton")}
        title={t("help.openButton")}
      >
        ?
      </button>

      {open && (
        <div className="modal-overlay help-modal-overlay" onClick={() => setOpen(false)}>
          <div className="modal help-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t("help.title")}</h2>
              <button className="modal-close-button" onClick={() => setOpen(false)} aria-label={t("ticket.close")}>
                ×
              </button>
            </div>

            <section className="help-section">
              <h3>{t("help.goalTitle")}</h3>
              <p>{t("help.goalBody")}</p>
            </section>

            <section className="help-section">
              <h3>{t("help.turnTitle")}</h3>
              <div className="help-item">
                <CardsIcon />
                <p>{t("help.turnDraw")}</p>
              </div>
              <div className="help-item">
                <RouteIcon color="#3b82f6" />
                <p>{t("help.turnClaim")}</p>
              </div>
              <div className="help-item">
                <TicketIcon />
                <p>{t("help.turnTickets")}</p>
              </div>
            </section>

            <section className="help-section">
              <h3>{t("help.scoringTitle")}</h3>
              <p>{t("help.scoringBody")}</p>
              <table className="help-score-table">
                <tbody>
                  <tr>
                    {ROUTE_SCORE_TABLE.map(([len]) => (
                      <td key={len}>{len}</td>
                    ))}
                  </tr>
                  <tr>
                    {ROUTE_SCORE_TABLE.map(([len, pts]) => (
                      <td key={len}>
                        <strong>{pts}</strong>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
              <p>{t("help.scoringTickets")}</p>
              <p>{t("help.scoringLongestRoute")}</p>
            </section>

            <section className="help-section">
              <h3>{t("help.endTitle")}</h3>
              <p>{t("help.endBody")}</p>
            </section>

            <section className="help-section">
              <h3>{t("help.tipsTitle")}</h3>
              <ul className="help-tips-list">
                <li>{t("help.tipHover")}</li>
                <li>{t("help.tipGray")}</li>
                <li>{t("help.tipDouble")}</li>
              </ul>
            </section>

            <button className="primary-button help-close-button" onClick={() => setOpen(false)}>
              {t("help.close")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
