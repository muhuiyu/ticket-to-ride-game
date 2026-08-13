import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useGame } from "../state/GameContext.js";
import { LobbyPage } from "./LobbyPage.js";
import { GamePage } from "./GamePage.js";

export function RoomPage() {
  const { code } = useParams();
  const { identity, roomView, gameView } = useGame();
  const navigate = useNavigate();

  useEffect(() => {
    if (!identity) {
      navigate("/", { replace: true });
      return;
    }
    if (identity.roomCode !== code) {
      navigate(`/room/${identity.roomCode}`, { replace: true });
    }
  }, [identity, code, navigate]);

  if (!identity || identity.roomCode !== code) {
    return <div className="loading-screen">Loading…</div>;
  }

  if (gameView) return <GamePage gameView={gameView} />;
  if (roomView) return <LobbyPage roomView={roomView} />;
  return <div className="loading-screen">Connecting…</div>;
}
