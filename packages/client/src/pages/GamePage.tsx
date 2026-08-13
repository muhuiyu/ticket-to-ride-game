import { useEffect, useState } from "react";
import {
  TRAIN_COLORS,
  findShortestRoutePath,
  findSiblingRoutes,
  getMapById,
  type ClaimRoutePayload,
  type Hand,
  type PlayerGameView,
  type TrainColor,
} from "@ttr/shared";
import { useGame } from "../state/GameContext.js";
import { useLanguage } from "../i18n/LanguageContext.js";
import { cityNameById } from "../i18n/helpers.js";
import type { TranslationKey } from "../i18n/translations.js";
import { CARD_COLOR_CSS, MY_ROUTE_COLOR, OPPONENT_ROUTE_COLOR } from "../colors.js";
import { BoardSvg } from "../components/BoardSvg.js";
import { PlayerHand } from "../components/PlayerHand.js";
import { OpponentSummary } from "../components/OpponentSummary.js";
import { FaceUpCards } from "../components/FaceUpCards.js";
import { TicketChooser } from "../components/TicketChooser.js";
import { ScoreBoard } from "../components/ScoreBoard.js";
import { HelpButton } from "../components/HelpButton.js";

/** Every card color that could pay for this route at all (just 1 for a colored route, possibly several for gray). */
function computeViableColors(route: { color: string; length: number }, hand: Hand): TrainColor[] {
  const candidateColors: TrainColor[] = route.color === "gray" ? TRAIN_COLORS : [route.color as TrainColor];
  return candidateColors.filter((color) => hand[color] + hand.wild >= route.length);
}

/** How many wilds could substitute for the chosen color, from "as few as possible" to "as many as you have". */
function wildsRangeFor(route: { length: number }, hand: Hand, color: TrainColor): { min: number; max: number } | null {
  const have = hand[color];
  const min = Math.max(0, route.length - have);
  const max = Math.min(route.length, hand.wild);
  return min <= max ? { min, max } : null;
}

function formatCardUsage(coloredUsed: number, colorLabel: string, wildsUsed: number, wildLabel: string): string {
  if (wildsUsed === 0) return `${coloredUsed} × ${colorLabel}`;
  if (coloredUsed === 0) return `${wildsUsed} × ${wildLabel}`;
  return `${coloredUsed} × ${colorLabel} + ${wildsUsed} × ${wildLabel}`;
}

export function GamePage({ gameView }: { gameView: PlayerGameView }) {
  const { identity, drawCard, claimRoute, drawTickets, cancelTicketDraw, chooseTickets, leaveRoom, lastError, clearError } =
    useGame();
  const { t, tError, language } = useLanguage();
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [hoveredTicketId, setHoveredTicketId] = useState<string | null>(null);
  const [pickedColor, setPickedColor] = useState<TrainColor | null>(null);
  const [pickedWilds, setPickedWilds] = useState<number | null>(null);

  const map = getMapById(gameView.mapId);
  const myPlayerId = identity?.playerId ?? gameView.me.playerId;
  const isMyTurn = gameView.turnPlayerId === myPlayerId;
  const canClaimAction = gameView.status === "playing" && isMyTurn && gameView.turnPhase === "awaiting_action";
  const canDrawAction =
    gameView.status === "playing" &&
    isMyTurn &&
    (gameView.turnPhase === "awaiting_action" || gameView.turnPhase === "drew_one");
  const isInitialTicketPhase = gameView.status === "starting";

  useEffect(() => {
    if (selectedRouteId && gameView.claimedRoutes.some((cr) => cr.routeId === selectedRouteId)) {
      setSelectedRouteId(null);
    }
  }, [gameView.claimedRoutes, selectedRouteId]);

  useEffect(() => {
    setPickedColor(null);
    setPickedWilds(null);
  }, [selectedRouteId]);

  function nameFor(playerId: string): string {
    if (playerId === gameView.me.playerId) return gameView.me.name;
    if (playerId === gameView.opponent?.playerId) return gameView.opponent.name;
    return "";
  }

  function cityLabel(cityId: string): string {
    return cityNameById(map, cityId, language);
  }

  const selectedRoute = selectedRouteId ? map.routes.find((r) => r.id === selectedRouteId) ?? null : null;
  const viableColors = selectedRoute ? computeViableColors(selectedRoute, gameView.me.hand) : [];
  const needsColorChoice = viableColors.length > 1;
  const effectiveColor = pickedColor ?? (viableColors.length === 1 ? viableColors[0] : null);
  const wildsRange =
    selectedRoute && effectiveColor ? wildsRangeFor(selectedRoute, gameView.me.hand, effectiveColor) : null;
  const needsWildsChoice = Boolean(wildsRange && wildsRange.min !== wildsRange.max);
  const effectiveWilds = pickedWilds ?? wildsRange?.min ?? null;
  const claimPayload: ClaimRoutePayload | null =
    selectedRoute && effectiveColor && effectiveWilds !== null
      ? { routeId: selectedRoute.id, colorUsed: effectiveColor, wildsUsed: effectiveWilds }
      : null;
  const notEnoughTrains = selectedRoute ? gameView.me.trainsRemaining < selectedRoute.length : false;
  const alreadyOwnSibling = selectedRoute
    ? findSiblingRoutes(map, selectedRoute).some((sibling) =>
        gameView.claimedRoutes.some((cr) => cr.routeId === sibling.id && cr.ownerId === myPlayerId),
      )
    : false;
  const canActuallyClaim = canClaimAction && Boolean(claimPayload) && !notEnoughTrains && !alreadyOwnSibling;

  const hoveredTicket = hoveredTicketId ? gameView.me.tickets.find((t) => t.id === hoveredTicketId) ?? null : null;
  const hoveredPath = hoveredTicket ? findShortestRoutePath(map, hoveredTicket.from, hoveredTicket.to) : null;
  const highlightedRouteIds = new Set(hoveredPath?.map((r) => r.id) ?? []);
  const highlightedCityIds = new Set(hoveredTicket ? [hoveredTicket.from, hoveredTicket.to] : []);

  return (
    <div className="game-page">
      <HelpButton />
      <header className="game-header">
        <span>{t("game.roomLabel", { code: gameView.roomCode })}</span>
        <span className={`turn-indicator ${isMyTurn ? "mine" : ""}`}>
          {gameView.status === "finished"
            ? t("game.gameOver")
            : isMyTurn
              ? t("game.yourTurn")
              : t("game.opponentTurn", { name: gameView.opponent?.name ?? "" })}
        </span>
        {gameView.isFinalRound && gameView.status !== "finished" && (
          <span className="final-round-banner">{t("game.finalRound")}</span>
        )}
        <button className="link-button" onClick={leaveRoom}>
          {t("game.leave")}
        </button>
      </header>

      {lastError && (
        <div className="error-banner game-error-banner">
          {tError(lastError)}
          <button className="link-button" onClick={clearError}>
            {t("game.dismiss")}
          </button>
        </div>
      )}

      <div className="game-body">
        <div className="board-panel">
          <div className="board-legend">
            <span className="legend-item">
              <span className="legend-swatch" style={{ background: MY_ROUTE_COLOR }} />
              {t("game.you")}
            </span>
            {gameView.opponent && (
              <span className="legend-item">
                <span className="legend-swatch" style={{ background: OPPONENT_ROUTE_COLOR }} />
                {gameView.opponent.name}
              </span>
            )}
          </div>
          <BoardSvg
            map={map}
            claimedRoutes={gameView.claimedRoutes}
            myPlayerId={myPlayerId}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
            language={language}
            highlightedRouteIds={highlightedRouteIds}
            highlightedCityIds={highlightedCityIds}
          />

          {selectedRoute && (
            <div className="route-detail">
              <div>
                <strong>{cityLabel(selectedRoute.from)}</strong> &rarr; <strong>{cityLabel(selectedRoute.to)}</strong>
                {"  "}({selectedRoute.length} {t(`color.${selectedRoute.color}` as TranslationKey)})
              </div>

              {canClaimAction && needsColorChoice && (
                <div className="claim-picker">
                  <span className="claim-picker-label">{t("game.chooseColor")}</span>
                  <div className="claim-color-swatches">
                    {viableColors.map((color) => (
                      <button
                        key={color}
                        className={`claim-color-swatch ${effectiveColor === color ? "selected" : ""}`}
                        style={{ background: CARD_COLOR_CSS[color] }}
                        onClick={() => {
                          setPickedColor(color);
                          setPickedWilds(null);
                        }}
                        aria-label={t(`color.${color}` as TranslationKey)}
                        title={t(`color.${color}` as TranslationKey)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {canClaimAction && effectiveColor && needsWildsChoice && wildsRange && (
                <div className="claim-picker">
                  <span className="claim-picker-label">{t("game.wildsToUse")}</span>
                  <div className="claim-wilds-stepper">
                    <button
                      type="button"
                      disabled={(effectiveWilds ?? wildsRange.min) <= wildsRange.min}
                      onClick={() => setPickedWilds(Math.max(wildsRange.min, (effectiveWilds ?? wildsRange.min) - 1))}
                    >
                      −
                    </button>
                    <span>{effectiveWilds}</span>
                    <button
                      type="button"
                      disabled={(effectiveWilds ?? wildsRange.min) >= wildsRange.max}
                      onClick={() => setPickedWilds(Math.min(wildsRange.max, (effectiveWilds ?? wildsRange.min) + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {canClaimAction && effectiveColor && effectiveWilds !== null && (
                <p className="claim-usage-summary">
                  {formatCardUsage(
                    selectedRoute.length - effectiveWilds,
                    t(`color.${effectiveColor}` as TranslationKey),
                    effectiveWilds,
                    t("color.wild"),
                  )}
                </p>
              )}

              {!canClaimAction && <p className="hint">{t("game.onlyYourTurn")}</p>}
              {canClaimAction && alreadyOwnSibling && <p className="hint">{tError("DUPLICATE_CONNECTION")}</p>}
              {canClaimAction && !alreadyOwnSibling && notEnoughTrains && <p className="hint">{t("game.notEnoughTrains")}</p>}
              {canClaimAction && !alreadyOwnSibling && !notEnoughTrains && viableColors.length === 0 && (
                <p className="hint">{t("game.notEnoughCards")}</p>
              )}
              <div className="route-detail-actions">
                <button
                  className="primary-button"
                  disabled={!canActuallyClaim}
                  onClick={() => {
                    if (claimPayload) claimRoute(claimPayload);
                    setSelectedRouteId(null);
                  }}
                >
                  {t("game.claimRoute")}
                </button>
                <button className="link-button" onClick={() => setSelectedRouteId(null)}>
                  {t("game.cancel")}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="side-panel">
          {gameView.opponent && <OpponentSummary opponent={gameView.opponent} />}

          <div className="my-panel">
            <h3>{t("game.yourHand")}</h3>
            <PlayerHand hand={gameView.me.hand} />
            <div className="my-stats">
              <span>{t("game.trainsLeft", { n: gameView.me.trainsRemaining })}</span>
            </div>
          </div>

          <div className="draw-panel">
            <h3>{t("game.draw")}</h3>
            <FaceUpCards
              faceUpCards={gameView.faceUpCards}
              deckCount={gameView.deckCount}
              canDraw={canDrawAction}
              onDrawFaceUp={(index) => drawCard({ source: "faceup", faceUpIndex: index })}
              onDrawDeck={() => drawCard({ source: "deck" })}
            />
            <button className="secondary-button" disabled={!canClaimAction || gameView.ticketDeckCount === 0} onClick={drawTickets}>
              {t("game.drawTickets", { n: gameView.ticketDeckCount })}
            </button>
          </div>

          <div className="tickets-panel">
            <h3>{t("game.yourTickets")}</h3>
            <ul>
              {gameView.me.tickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className={`ticket-hoverable ${ticket.completed ? "ticket-complete" : "ticket-incomplete"}`}
                  onMouseEnter={() => setHoveredTicketId(ticket.id)}
                  onMouseLeave={() => setHoveredTicketId((current) => (current === ticket.id ? null : current))}
                >
                  {cityLabel(ticket.from)} &rarr; {cityLabel(ticket.to)} ({ticket.points} pts) {ticket.completed ? "✓" : ""}
                </li>
              ))}
              {gameView.me.tickets.length === 0 && <li className="hint">{t("game.noTicketsYet")}</li>}
            </ul>
          </div>
        </aside>
      </div>

      {gameView.me.pendingTicketOffer && gameView.me.pendingTicketOffer.length > 0 && (
        <TicketChooser
          offer={gameView.me.pendingTicketOffer}
          minKeep={1}
          title={isInitialTicketPhase ? t("ticket.chooseInitial") : t("ticket.chooseMidGame")}
          formatCity={cityLabel}
          onConfirm={(keptTicketIds) => chooseTickets({ keptTicketIds })}
          onCancel={isInitialTicketPhase ? undefined : cancelTicketDraw}
        />
      )}

      {gameView.status === "finished" && gameView.scores && (
        <ScoreBoard scores={gameView.scores} winnerId={gameView.winnerId} myPlayerId={myPlayerId} nameFor={nameFor} />
      )}
    </div>
  );
}
