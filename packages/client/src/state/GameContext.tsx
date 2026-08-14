import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type {
  ChooseTicketsPayload,
  ClaimRoutePayload,
  DrawCardPayload,
  ErrorPayload,
  PlayerGameView,
  RoomView,
} from "@ttr/shared";
import { socket } from "../socket.js";

const STORAGE_KEY = "ttr_identity";

export interface Identity {
  roomCode: string;
  playerId: string;
  playerToken: string;
  name: string;
}

type SimpleResult = { ok: true } | { ok: false; code: string; message: string };
type CreateOrJoinResult = { ok: true; roomCode: string } | { ok: false; code: string; message: string };

interface GameContextValue {
  connected: boolean;
  identity: Identity | null;
  roomView: RoomView | null;
  gameView: PlayerGameView | null;
  /** Error *code* from the last failed action (e.g. "NOT_YOUR_TURN") — translate with tError(), not displayed raw. */
  lastError: string | null;
  clearError: () => void;
  createRoom: (name: string, mapId: string) => Promise<CreateOrJoinResult>;
  joinRoom: (roomCode: string, name: string) => Promise<CreateOrJoinResult>;
  startGame: () => Promise<SimpleResult>;
  drawCard: (payload: DrawCardPayload) => void;
  claimRoute: (payload: ClaimRoutePayload) => void;
  drawTickets: () => void;
  cancelTicketDraw: () => void;
  chooseTickets: (payload: ChooseTicketsPayload) => void;
  leaveRoom: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function loadIdentity(): Identity | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Identity) : null;
  } catch {
    return null;
  }
}

function persistIdentity(identity: Identity | null): void {
  if (identity) localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  else localStorage.removeItem(STORAGE_KEY);
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(socket.connected);
  const [identity, setIdentityState] = useState<Identity | null>(() => loadIdentity());
  const [roomView, setRoomView] = useState<RoomView | null>(null);
  const [gameView, setGameView] = useState<PlayerGameView | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  function setIdentity(next: Identity | null) {
    setIdentityState(next);
    persistIdentity(next);
  }

  useEffect(() => {
    function onConnect() {
      setConnected(true);
    }
    function onDisconnect() {
      setConnected(false);
    }
    function onRoomUpdate(view: RoomView) {
      setRoomView(view);
    }
    function onGameUpdate(view: PlayerGameView) {
      setGameView(view);
    }
    function onError(err: ErrorPayload) {
      setLastError(err.code);
      if (err.code === "ROOM_TIMEOUT") {
        setIdentity(null);
        setRoomView(null);
        setGameView(null);
      }
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room_update", onRoomUpdate);
    socket.on("game_update", onGameUpdate);
    socket.on("error", onError);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room_update", onRoomUpdate);
      socket.off("game_update", onGameUpdate);
      socket.off("error", onError);
    };
  }, []);

  // Re-attach to our room whenever we (re)connect, if we have a stored identity.
  useEffect(() => {
    if (!identity) return;
    function tryRejoin() {
      if (!identity) return;
      socket.emit(
        "rejoin_room",
        { roomCode: identity.roomCode, playerId: identity.playerId, playerToken: identity.playerToken },
        (res) => {
          if (!res.ok) setIdentity(null);
        },
      );
    }
    socket.on("connect", tryRejoin);
    if (socket.connected) tryRejoin();
    return () => {
      socket.off("connect", tryRejoin);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [identity?.roomCode, identity?.playerId, identity?.playerToken]);

  // Self-heal: if the room has moved past the lobby (per room_update) but we
  // still haven't received a matching game_update — e.g. a game_started/game_update
  // broadcast was missed due to a reconnect race — proactively re-sync via the
  // same rejoin path instead of leaving the player stuck on a stale screen.
  useEffect(() => {
    if (!identity) return;
    if (!roomView || roomView.status === "lobby") return;
    if (gameView && gameView.status === roomView.status) return;

    const timer = setTimeout(() => {
      socket.emit(
        "rejoin_room",
        { roomCode: identity.roomCode, playerId: identity.playerId, playerToken: identity.playerToken },
        () => {},
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [identity, roomView, gameView]);

  function createRoom(name: string, mapId: string): Promise<CreateOrJoinResult> {
    return new Promise((resolve) => {
      socket.emit("create_room", { playerName: name, mapId }, (res) => {
        if (res.ok) {
          setIdentity({ roomCode: res.roomCode, playerId: res.playerId, playerToken: res.playerToken, name });
          resolve({ ok: true, roomCode: res.roomCode });
        } else {
          resolve({ ok: false, code: res.code, message: res.message });
        }
      });
    });
  }

  function joinRoom(roomCode: string, name: string): Promise<CreateOrJoinResult> {
    return new Promise((resolve) => {
      const code = roomCode.trim().toUpperCase();
      socket.emit("join_room", { roomCode: code, playerName: name }, (res) => {
        if (res.ok) {
          setIdentity({ roomCode: code, playerId: res.playerId, playerToken: res.playerToken, name });
          resolve({ ok: true, roomCode: code });
        } else {
          resolve({ ok: false, code: res.code, message: res.message });
        }
      });
    });
  }

  function startGame(): Promise<SimpleResult> {
    return new Promise((resolve) => {
      socket.emit("start_game", {}, (res) => {
        if (!res.ok) setLastError(res.code);
        resolve(res.ok ? { ok: true } : { ok: false, code: res.code, message: res.message });
      });
    });
  }

  function drawCard(payload: DrawCardPayload) {
    socket.emit("draw_card", payload, (res) => {
      if (!res.ok) setLastError(res.code);
    });
  }

  function claimRoute(payload: ClaimRoutePayload) {
    socket.emit("claim_route", payload, (res) => {
      if (!res.ok) setLastError(res.code);
    });
  }

  function drawTickets() {
    socket.emit("draw_tickets", {}, (res) => {
      if (!res.ok) setLastError(res.code);
    });
  }

  function cancelTicketDraw() {
    socket.emit("cancel_ticket_draw", {}, (res) => {
      if (!res.ok) setLastError(res.code);
    });
  }

  function chooseTickets(payload: ChooseTicketsPayload) {
    socket.emit("choose_tickets", payload, (res) => {
      if (!res.ok) setLastError(res.code);
    });
  }

  function leaveRoom() {
    socket.emit("leave_room");
    setIdentity(null);
    setRoomView(null);
    setGameView(null);
  }

  const value = useMemo<GameContextValue>(
    () => ({
      connected,
      identity,
      roomView,
      gameView,
      lastError,
      clearError: () => setLastError(null),
      createRoom,
      joinRoom,
      startGame,
      drawCard,
      claimRoute,
      drawTickets,
      cancelTicketDraw,
      chooseTickets,
      leaveRoom,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [connected, identity, roomView, gameView, lastError],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within a GameProvider");
  return ctx;
}
