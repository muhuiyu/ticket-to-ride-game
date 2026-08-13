import { useState } from "react";
import type { RoomView } from "@ttr/shared";
import { useGame } from "../state/GameContext.js";
import { useLanguage } from "../i18n/LanguageContext.js";

export function LobbyPage({ roomView }: { roomView: RoomView }) {
  const { identity, startGame, leaveRoom } = useGame();
  const { t, tError } = useLanguage();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isHost = identity?.playerId === roomView.hostId;
  const canStart = isHost && roomView.players.length >= 2;

  async function handleStart() {
    setStarting(true);
    setError(null);
    const res = await startGame();
    setStarting(false);
    if (!res.ok) setError(tError(res.code));
  }

  async function handleCopy() {
    let succeeded = true;
    try {
      await navigator.clipboard.writeText(roomView.roomCode);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = roomView.roomCode;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      succeeded = document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    if (succeeded) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <div className="lobby-page">
      <h1>{t("lobby.title")}</h1>

      <div className="room-code-panel">
        <span className="room-code-label">{t("lobby.roomCodeLabel")}</span>
        <div className="room-code-row">
          <span className="room-code">{roomView.roomCode}</span>
          <button className="copy-button" onClick={handleCopy}>
            {copied ? t("lobby.copied") : t("lobby.copy")}
          </button>
        </div>
        <span className="room-code-hint">{t("lobby.shareHint")}</span>
      </div>

      <div className="player-list">
        <h2>{t("lobby.playersCount", { count: roomView.players.length })}</h2>
        <ul>
          {roomView.players.map((p) => (
            <li key={p.id}>
              <span className={`status-dot ${p.connected ? "online" : "offline"}`} />
              {p.name}
              {p.isHost && <span className="badge">{t("lobby.host")}</span>}
            </li>
          ))}
        </ul>
        {roomView.players.length < 2 && <p className="waiting-message">{t("lobby.waitingForPlayer")}</p>}
      </div>

      {error && <div className="error-banner">{error}</div>}

      {isHost ? (
        <button className="primary-button" onClick={handleStart} disabled={!canStart || starting}>
          {starting ? t("lobby.starting") : t("lobby.startGame")}
        </button>
      ) : (
        <p className="waiting-message">{t("lobby.waitingForHost")}</p>
      )}

      <button className="link-button" onClick={leaveRoom}>
        {t("lobby.leaveRoom")}
      </button>
    </div>
  );
}
