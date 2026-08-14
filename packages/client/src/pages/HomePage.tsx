import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { mapRegistry } from "@ttr/shared";
import { useGame } from "../state/GameContext.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import { mapName } from "../i18n/helpers.js";

export function HomePage() {
  const navigate = useNavigate();
  const { identity, createRoom, joinRoom, lastError, clearError } = useGame();
  const { t, tError, language } = useLanguage();

  const [createName, setCreateName] = useState("");
  const [mapId, setMapId] = useState(mapRegistry[0]?.id ?? "");
  const [joinName, setJoinName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (identity) navigate(`/room/${identity.roomCode}`, { replace: true });
  }, [identity, navigate]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await createRoom(createName.trim(), mapId);
    setBusy(false);
    if (res.ok) navigate(`/room/${res.roomCode}`);
    else setError(tError(res.code));
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await joinRoom(joinCode.trim(), joinName.trim());
    setBusy(false);
    if (res.ok) navigate(`/room/${res.roomCode}`);
    else setError(tError(res.code));
  }

  return (
    <div className="home-page">
      <h1>{t("appTitle")}</h1>
      <p className="subtitle">{t("appSubtitle")}</p>

      {error && <div className="error-banner">{error}</div>}
      {!error && lastError && (
        <div className="error-banner">
          {tError(lastError)}
          <button className="link-button" onClick={clearError}>
            {t("game.dismiss")}
          </button>
        </div>
      )}

      <div className="home-panels">
        <form className="panel" onSubmit={handleCreate}>
          <h2>{t("home.createRoomTitle")}</h2>
          <label>
            {t("home.yourName")}
            <input value={createName} onChange={(e) => setCreateName(e.target.value)} maxLength={24} required />
          </label>
          <label>
            {t("home.map")}
            <select value={mapId} onChange={(e) => setMapId(e.target.value)}>
              {mapRegistry.map((m) => (
                <option key={m.id} value={m.id}>
                  {mapName(m, language)}
                </option>
              ))}
            </select>
          </label>
          <button className="primary-button" type="submit" disabled={busy || !createName.trim()}>
            {t("home.createRoomButton")}
          </button>
        </form>

        <form className="panel" onSubmit={handleJoin}>
          <h2>{t("home.joinRoomTitle")}</h2>
          <label>
            {t("home.yourName")}
            <input value={joinName} onChange={(e) => setJoinName(e.target.value)} maxLength={24} required />
          </label>
          <label>
            {t("home.roomCode")}
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={4}
              required
              style={{ textTransform: "uppercase" }}
            />
          </label>
          <button className="primary-button" type="submit" disabled={busy || !joinName.trim() || !joinCode.trim()}>
            {t("home.joinRoomButton")}
          </button>
        </form>
      </div>
    </div>
  );
}
