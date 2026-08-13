import type { PlayerGameView } from "@ttr/shared";
import { useLanguage } from "../i18n/LanguageContext.js";

interface ScoreBoardProps {
  scores: NonNullable<PlayerGameView["scores"]>;
  winnerId: string | "tie" | null;
  myPlayerId: string;
  nameFor: (playerId: string) => string;
}

export function ScoreBoard({ scores, winnerId, myPlayerId, nameFor }: ScoreBoardProps) {
  const { t } = useLanguage();
  return (
    <div className="modal-overlay">
      <div className="modal score-board">
        <h2>
          {winnerId === "tie"
            ? t("score.tie")
            : winnerId === myPlayerId
              ? t("score.youWin")
              : t("score.winsSuffix", { name: nameFor(winnerId ?? "") })}
        </h2>
        <table>
          <thead>
            <tr>
              <th>{t("score.player")}</th>
              <th>{t("score.routes")}</th>
              <th>{t("score.longestRoute")}</th>
              <th>{t("score.ticketsPlus")}</th>
              <th>{t("score.ticketsMinus")}</th>
              <th>{t("score.total")}</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((s) => (
              <tr key={s.playerId} className={s.playerId === myPlayerId ? "me-row" : undefined}>
                <td>{nameFor(s.playerId)}</td>
                <td>{s.routePoints}</td>
                <td>
                  {s.longestPathLength}
                  {s.longestPathBonus > 0 && <span className="longest-route-badge">+{s.longestPathBonus}</span>}
                </td>
                <td>+{s.ticketBonus}</td>
                <td>-{s.ticketPenalty}</td>
                <td>
                  <strong>{s.total}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
