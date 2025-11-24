import {
  createSignal,
  batch,
  onMount,
  Switch,
  Match,
  createEffect,
  onCleanup,
  Show,
  createMemo,
} from "solid-js";
import { Immutable, mutatedCopy } from "./utils/immutable";
import { PuzzleSpec, getDayAndWeek } from "./puzzle";
import {
  setupBoard,
  GameState,
  getDerivedState,
  addTile,
  SoftError,
  getAvailableTiles,
} from "./game";
import { getTileScore, getScoringMultiplier } from "./scoring";
import { IsWordInDictFn, loadDict } from "./dict";
import { Board } from "./board";
import { DraggedTile, Hand } from "./hand";
import undoSvg from "./assets/undo.svg";
import resultsSvg from "./assets/results.svg";
import helpSvg from "./assets/help.svg";
import retrySvg from "./assets/retry.svg";
import menuSvg from "./assets/menu.svg";
import styles from "./puzzle_screen.module.css";
import { ModalWrapper } from "./common/modal_wrapper";
import { CompletionModal } from "./modals/completion_modal";
import { TutorialModal } from "./modals/tutorial_modal";
import { MenuModal } from "./modals/menu_modal";
import { ReadLinkModal } from "./modals/read_link_modal";
import { ScoringModal } from "./modals/scoring_modal";
import { PuzzleCreatorModal } from "./modals/puzzle_creator_modal";
import { Portal } from "solid-js/web";
import { A, useNavigate } from "@solidjs/router";
import {
  readPersistentState as _readPersistentState,
  writePersistentState as _writePersistentState,
} from "./puzzle_persistence";
import { count } from "./utils/iter";
import { PuzzleConfig } from "./puzzle_modes";
import { getUser } from "./auth";
import { createTimer } from "./timer";
import { TimeAttackModal } from "./modals/timed_launcher_modal";
import { FireEffect } from "./fire_effect";
import {
  MainScreenContent,
  MainScreenWrapper,
} from "./common/main_screen_wrapper";

export function createPuzzleScreen(puzzle: PuzzleSpec, config: PuzzleConfig) {
  const readPersistentState = config.singleAttempt
    ? _readPersistentState
    : () => null;
  const writePersistentState = config.singleAttempt
    ? _writePersistentState
    : () => {};

  const tiles = [...puzzle.startingTiles, ...puzzle.remainingTiles] as const;

  const PuzzleScreen = (props: {
    remount: () => void;
    retry: (() => void) | undefined;
  }) => {
    const usualMaxUndos = puzzle.startingTiles.length;
    const maxUndos = config.allowUnlimitedUndos ? Infinity : usualMaxUndos;
    const [_selectedTile, selectTile] = createSignal<number | "wild" | null>(
      null,
    );

    const initialPersistedState = readPersistentState(puzzle.id);
    const [gameState, setGameState] = createSignal<Immutable<GameState>>(
      initialPersistedState?.gameState ??
        (() => {
          const initialBoard = setupBoard(puzzle.topWord, puzzle.bottomWord);
          return {
            usedTilesMap: 0,
            tileIndexCap: 8,
            board: initialBoard,
            derivedState: getDerivedState(() => false, initialBoard),
          };
        })(),
    );
    const [undoStack, setUndoStack] = createSignal<Immutable<GameState[]>>(
      initialPersistedState?.undoStack ?? [],
    );
    const [revealedIndexCap, setRevealedIndexCap] = createSignal<number>(
      initialPersistedState?.revealedIndexCap ??
        // eslint-disable-next-line solid/reactivity
        gameState().tileIndexCap,
    );

    const startTimestampMs =
      initialPersistedState?.startTimestampMs ?? new Date().getTime();
    const [endTimestampMs, setEndTimestampMs] = createSignal(
      initialPersistedState?.endTimestampMs,
    );

    const timer = createTimer(
      !!config.useTimer,
      () => startTimestampMs,
      () => endTimestampMs(),
    );

    const hasWonAnyPuzzleLocalStorageKey = "has-won-any-puzzle";
    const setHasWonAnyPuzzle = () =>
      localStorage.setItem(hasWonAnyPuzzleLocalStorageKey, "true");
    const hasWonAnyPuzzle =
      localStorage.getItem(hasWonAnyPuzzleLocalStorageKey) === "true" ||
      !!getUser();

    createEffect(() => {
      const hasWon = gameState().derivedState.hasWon;
      if (hasWon) {
        setHasWonAnyPuzzle();
        if (!endTimestampMs()) {
          setEndTimestampMs(new Date().getTime());
        }
      }
      writePersistentState(puzzle.id, {
        gameState: gameState(),
        undoStack: undoStack(),
        revealedIndexCap: revealedIndexCap(),
        startTimestampMs: startTimestampMs,
        endTimestampMs: endTimestampMs(),
      });
    });

    const [isInDictFn, setIsInDictFn] = createSignal<
      IsWordInDictFn | undefined
    >();
    loadDict()
      .then(({ check }) => setIsInDictFn(() => (word: string) => check(word)))
      .catch(() => {
        alert(
          "Something went wrong when trying to load the game. You can press 'OK' to try loading it again.",
        );
        location.reload();
      });

    const isLoading = () => isInDictFn() == null;

    const selectedTile = () =>
      gameState().derivedState.hasWon ? null : _selectedTile();

    const canPlaceTile = (y: number, x: number) =>
      !isLoading() &&
      selectedTile() != null &&
      gameState().derivedState.legalMoves.has(`${y}-${x}`) &&
      !gameState().derivedState.hasWon;
    const [hasAppMounted, setAppMounted] = createSignal(false);
    onMount(() => setTimeout(() => setAppMounted(true), 1));

    const [draggedTile, setDraggedTile] = createSignal<DraggedTile | null>(
      null,
    );
    const [draggedTileDropZone, setDraggedTileDropZone] = createSignal<
      `${number}-${number}` | null
    >(null);

    const [notification, _setNotification] = createSignal("");
    const [notificationVisible, _setNotificationVisible] = createSignal(false);
    let _notificationTimeout: ReturnType<typeof setTimeout> | undefined;
    function showNotification(s: string) {
      _notificationTimeout != null && clearTimeout(_notificationTimeout);
      _setNotification(s);
      _setNotificationVisible(true);
      _notificationTimeout = setTimeout(
        () => _setNotificationVisible(false),
        4000,
      );
    }

    const makeMove = (y: number, x: number) =>
      batch(() => {
        if (!canPlaceTile(y, x)) {
          return;
        }
        navigator.vibrate?.([6]);
        const isInDict = isInDictFn();
        if (isInDict == null) {
          throw new Error(
            "Somehow tried to place tile before game fully loaded.",
          );
        }
        const prevGameState = gameState();
        const prevUndos = undoStack();
        try {
          const selectedTileId = selectedTile();
          const pos = { y, x };
          if (
            selectedTileId == null ||
            prevGameState.board[pos.y][pos.x] != null
          ) {
            return;
          }
          setUndoStack((prev) =>
            mutatedCopy(prev, (s, copy) => {
              s.push(copy(prevGameState));
              while (s.length > maxUndos) {
                s.shift();
              }
            }),
          );
          const newGameState = addTile(
            tiles,
            isInDict,
            prevGameState,
            pos,
            selectedTileId,
          );
          setGameState(newGameState);
          setRevealedIndexCap((prev) =>
            Math.max(prev, newGameState.tileIndexCap),
          );
          selectTile(null);
          navigator.vibrate?.(
            newGameState.derivedState.anyTilesNotFormingWord ||
              newGameState.derivedState.anyWordsRuined
              ? [5]
              : [5, 110, 7],
          );
        } catch (e) {
          selectTile(null);
          setGameState(prevGameState);
          setUndoStack(prevUndos);

          if (e instanceof SoftError) {
            showNotification(e.message);
          } else {
            alert(e);
          }
        }
      });

    // eslint-disable-next-line solid/reactivity
    const wonBeforeMount = gameState().derivedState.hasWon;

    const showSolutionComparisonOnly = wonBeforeMount && !!location.hash;

    const [canShowCompletionModal, setCanShowCompletionModal] =
      createSignal(wonBeforeMount);
    const [modal, setModal] = createSignal<
      | "tutorial"
      | "completion"
      | "menu"
      | "scoring"
      | "read_link"
      | "puzzle_creator"
      | "time_attack"
      | null
    >(
      (() => {
        if (!hasWonAnyPuzzle) {
          return "tutorial";
        }
        if (showSolutionComparisonOnly) {
          return "completion";
        }
        return null;
      })(),
    );

    const [isHandRevealed, setHandRevealed] = createSignal(false);
    createEffect(() => {
      if (hasAppMounted() && modal() == null) {
        setHandRevealed(true);
      }
    });

    const [greenTileScore, setGreenTileScore] = createSignal(0);
    const [greenTileCounterRaised, setGreenTileCounterRaised] =
      createSignal(false);
    const [showScoreProgress, setShowScoreProgress] = createSignal(false);

    createEffect(() => {
      if (gameState().derivedState.hasWon && !wonBeforeMount) {
        setTimeout(() => setShowScoreProgress(true), 300);
      }
    });

    let lastInteractedTime = new Date();
    const [goToTodaysPuzzleModalVisible, setGoToTodaysPuzzleModalVisible] =
      createSignal(false);

    (function setupAutoReload() {
      function reloadIfNextDay() {
        const time = new Date();
        if (
          time.getTime() - lastInteractedTime.getTime() > 30 * 60 * 1000 &&
          !_readPersistentState(getDayAndWeek().day.toString())
        ) {
          setGoToTodaysPuzzleModalVisible(true);
        }
        lastInteractedTime = time;
        if (
          config.isMainDailyPuzzle &&
          getDayAndWeek().day > (puzzle.day ?? 0)
        ) {
          window.setTimeout(() => location.replace("/today"), 100);
        }
      }
      createEffect(() => reloadIfNextDay());
      const reloadIfNextDayInterval = setInterval(
        () => reloadIfNextDay(),
        30_000,
      );
      addEventListener("visibilitychange", reloadIfNextDay);
      onCleanup(() => {
        clearInterval(reloadIfNextDayInterval);
        removeEventListener("visibilitychange", reloadIfNextDay);
      });
    })();

    const navigate = useNavigate();

    const { rootOverrideClass } = config;
    if (rootOverrideClass) {
      createEffect(() => {
        document.querySelector(":root")?.classList.add(rootOverrideClass);
      });
      onCleanup(() => {
        document.querySelector(":root")?.classList.remove(rootOverrideClass);
      });
    }

    const scoringMultiplier = createMemo(() =>
      gameState().derivedState.hasWon
        ? getScoringMultiplier(gameState())
        : null,
    );

    let wildTileBtnEl: HTMLDivElement | undefined;

    return (
      <MainScreenWrapper>
        <MainScreenContent containerClass={config.containerClass}>
          <div
            style={{
              width: "100%",
              height: "100%",
              position: "absolute",
              "z-index": -1,
            }}
          >
            {config.showFireEffect ? (
              <FireEffect
                pixelScale={100}
                getOffsetY={() => 1.0 - timer.getPercentRemaining()}
              />
            ) : undefined}
          </div>
          <div
            class={styles.nav}
            style={{
              opacity: hasAppMounted() ? 1 : 0,
              transition: "opacity 0.5s",
            }}
          >
            <div
              style={{
                display: "flex",
                "align-items": "center",
                width: "128px",
              }}
            >
              <div class={styles.navButton}>
                <button
                  type="button"
                  style={{
                    width: "100%",
                  }}
                  disabled={
                    !undoStack().length || gameState().derivedState.hasWon
                  }
                  onClick={() =>
                    batch(() => {
                      const prevState = undoStack()[undoStack().length - 1];
                      if (!prevState || gameState().derivedState.hasWon) {
                        return;
                      }
                      setGameState(prevState);
                      setUndoStack(
                        undoStack().slice(0, undoStack().length - 1),
                      );
                      selectTile(null);
                    })
                  }
                >
                  <img
                    src={undoSvg}
                    style={{
                      width: "100%",
                      filter: "invert(1)",
                      transform: "scale(1.5) translateY(-1.5px)",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      "pointer-events": "none",
                      "font-size": "6px",
                      "font-family": "ui",
                      transform: "translate(-1.5px, -3.5px)",
                      opacity: 0.75,
                      color: "white",
                    }}
                  >
                    UNDO
                  </div>
                  <div class={styles.navButtonBadgeTopRight}>
                    <div style={{ "margin-top": "-0.5px" }}>
                      {undoStack().length}
                    </div>
                  </div>
                </button>
              </div>
              <div class={styles.navButton} style={{ "margin-left": 0 }}>
                {
                  <button onClick={() => setModal("menu")}>
                    <img
                      src={menuSvg}
                      style={{
                        width: "100%",
                        transform: "scale(1.3) translateY(-1.5px)",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        "pointer-events": "none",
                        "font-size": "6px",
                        "font-family": "ui",
                        transform: "translate(-2px, -3.5px)",
                        opacity: 0.75,
                        color: "white",
                      }}
                    >
                      MENU
                    </div>
                  </button>
                }
              </div>
            </div>
            <div class={styles.logo}>
              {isLoading() && selectedTile() != null ? (
                "Loading, please wait..."
              ) : (
                <>
                  {config.useTimer ? (
                    <span>
                      {timer.getMinutes()}:{timer.getSeconds()}{" "}
                      <span
                        style={{
                          position: "absolute",
                          "transform-origin": "left top",
                          transform:
                            "scale(0.7) rotate(348deg) translate(10px, 19px)",
                          /* font-family: 'ui', */
                          padding: "2px 10px",
                          "border-radius": "12px",
                          "font-weight": "bolder",
                          "padding-bottom": "6px",
                          "text-align": "start",
                          "background-color": timer.getMultiplier().color,
                        }}
                      >
                        x
                        {(() => {
                          const multiplier = timer.getMultiplier().mult;
                          return multiplier.toFixed(1);
                        })()}
                      </span>
                    </span>
                  ) : (
                    <span
                      style={{ cursor: "pointer" }}
                      onClick={() =>
                        config.isMainDailyPuzzle
                          ? navigator.clipboard
                              .writeText(`https://bridj.link`)
                              .then(() =>
                                showNotification(
                                  "bridj.link copied to clipboard",
                                ),
                              )
                          : navigate("/")
                      }
                    >
                      bridj.link
                    </span>
                  )}
                  {config.getBelowLogoText == null ? null : (
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        width: "100%",
                        display: "flex",
                        "justify-content": "center",
                      }}
                    >
                      <div
                        style={{
                          "font-size": "12px",
                          "background-color": "#fff",
                          color: "black",
                          "border-radius": "8px",
                          padding: "2px 6px",
                          "text-align": "center",
                          "font-family": "ui",
                        }}
                      >
                        {config.getBelowLogoText(puzzle)}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            <div
              style={{
                display: "flex",
                "align-items": "center",
                "justify-content": "end",
                width: "128px",
              }}
            >
              <div class={styles.navButton} style={{ "margin-right": 0 }}>
                {config.singleAttempt ? (
                  canShowCompletionModal() ? (
                    <button onClick={() => setModal("completion")}>
                      <img
                        src={resultsSvg}
                        style={{
                          width: "100%",
                          transform: "scale(1.3) translateY(-2.5px)",
                        }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          "pointer-events": "none",
                          "font-size": "6px",
                          "font-family": "ui",
                          transform: "translate(-6px, -3.5px)",
                          opacity: 0.75,
                          color: "white",
                        }}
                      >
                        RESULTS
                      </div>
                    </button>
                  ) : (
                    <button onClick={() => setModal("tutorial")}>
                      <img
                        src={helpSvg}
                        style={{
                          width: "100%",
                          transform: "scale(1.3) translateY(-2.5px)",
                        }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          "pointer-events": "none",
                          "font-size": "6px",
                          "font-family": "ui",
                          transform: "translate(0px, -3.5px)",
                          opacity: 0.75,
                          color: "white",
                        }}
                      >
                        HELP
                      </div>
                    </button>
                  )
                ) : (
                  <button
                    onClick={() =>
                      props.retry ? props.retry() : props.remount()
                    }
                  >
                    <img
                      src={retrySvg}
                      style={{
                        width: "100%",
                        transform: "scale(1.2) translateY(-2.5px)",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        "pointer-events": "none",
                        "font-size": "6px",
                        "font-family": "ui",
                        transform: "translate(-2.5px, -3.5px)",
                        opacity: 0.75,
                        color: "white",
                      }}
                    >
                      RETRY
                    </div>
                  </button>
                )}
              </div>
              <div
                ref={wildTileBtnEl}
                class={styles.navButton}
                style={{ width: "unset" }}
              />
            </div>
          </div>
          <div class={styles.board}>
            <Board
              gameState={gameState()}
              draggedTileDropZone={draggedTileDropZone()}
              canPlaceTile={canPlaceTile}
              makeMove={makeMove}
              isRevealed={hasAppMounted()}
              onGreenTileCounted={(t) => {
                setTimeout(() => setGreenTileCounterRaised(true), 75);
                setTimeout(() => setGreenTileCounterRaised(false), 190);
                setTimeout(
                  () => setGreenTileScore((s) => s + getTileScore(t)),
                  200,
                );
              }}
              onWinAnimationDone={() => {
                setHasWonAnyPuzzle();
                setCanShowCompletionModal(true);
                setModal("completion");
              }}
            />
          </div>
          {wonBeforeMount ? (
            <div
              style={{
                "font-family": "ui, serif",
                padding: "32px",
                "padding-top": "8px",
                "font-size": "20px",
                background:
                  "linear-gradient(0deg, rgb(95 242 31 / 22%) 5%, transparent 100%)",
                width: "100vw",
              }}
            >
              <div style={{ padding: "0px 8px" }}>
                {config.isMainDailyPuzzle ? (
                  <>Well done! Come back tomorrow for the next puzzle.</>
                ) : (
                  <>
                    Complete! Click <A href="/today">here</A> to return to
                    today's puzzle.
                  </>
                )}
                <div style={{ "font-size": "16px" }}>
                  Or, click <A href="/practice">here</A> to practice.
                </div>
              </div>
            </div>
          ) : (
            <div style={{ width: "100%" }}>
              <div
                style={{
                  width: "100%",
                  opacity: showScoreProgress() ? 0.2 : 1,
                  transition: "opacity 0.5s",
                }}
              >
                <Hand
                  tiles={tiles}
                  gameState={gameState()}
                  revealedIndexCap={
                    config.revealAllTiles ? Infinity : revealedIndexCap()
                  }
                  draggedTile={draggedTile()}
                  setDraggedTile={setDraggedTile}
                  draggedTileDropZone={draggedTileDropZone()}
                  setDraggedTileDropZone={setDraggedTileDropZone}
                  selectedTile={selectedTile()}
                  selectTile={selectTile}
                  isRevealed={isHandRevealed()}
                  onDragToBoard={(y, x) => makeMove(y, x)}
                  wildTileBtnEl={wildTileBtnEl}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: "5px",
                  left: 0,
                  "text-align": "center",
                  width: "100%",
                  "font-family": "ui, serif",
                  color: "black",
                  opacity: showScoreProgress() || !isHandRevealed() ? 0 : 0.65,
                  "font-size": "13px",
                  "font-weight": 800,
                  transition: "opacity 6s",
                }}
              >
                Tiles remaining:
                <span
                  style={{
                    width: "34px",
                    display: "inline-block",
                  }}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: "18px",
                  left: 0,
                  "text-align": "center",
                  width: "100%",
                  "pointer-events": "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    "justify-content": "center",
                    "font-size": "36px",
                    "font-weight": 650,
                    gap: "2px",
                    opacity: isHandRevealed() ? 1 : 0,
                    transition: "opacity 6s",
                    transform: "scale(0.75)",
                  }}
                >
                  <div
                    style={{
                      "background-color": "#459241",
                      padding: "5px 14px",
                      height: "fit-content",
                      "line-height": "normal",
                      "border-radius": "8px",
                      outline: "solid rgb(140 191 138) 4px",
                      opacity: showScoreProgress() ? 1 : 0,
                      transition:
                        "transform 0.15s cubic-bezier(.2,.07,.47,1.89), opacity 0.7s 0.35s",
                      transform: greenTileCounterRaised()
                        ? "translateY(-4px)"
                        : undefined,
                      "box-shadow": "0px 0px 75px 0px rgba(4, 249, 82, 0.75)",
                    }}
                  >
                    <div
                      style={{
                        transform: "scale(1.1) scaleY(1.1)",
                      }}
                    >
                      {greenTileScore() < 10 ? (
                        <span style={{ opacity: 0 }}>0</span>
                      ) : undefined}
                      {greenTileScore()}
                    </div>
                  </div>
                  <div
                    style={{
                      transform: "scale(0.65)",
                      opacity: showScoreProgress() ? 1 : 0,
                      transition: "opacity 0.5s",
                      "transition-delay": "0.15s",
                    }}
                  >
                    X
                  </div>
                  <div
                    style={{
                      "background-color": "#222222",
                      padding: "5px 14px",
                      height: "fit-content",
                      "line-height": "normal",
                      "border-radius": "8px",
                      outline: showScoreProgress()
                        ? "solid rgb(106 122 139) 4px"
                        : undefined,
                      transform: showScoreProgress()
                        ? undefined
                        : "scale(calc(1 / 0.75)) scale(0.33) translate(38px, 94px)",
                      transition:
                        "outline 0.25s, opacity 0.25s, transform 0.4s 0.5s",
                      opacity: showScoreProgress() ? 1 : 0.65,
                      "box-shadow":
                        "0px 0px 75px 0px rgba(200, 200, 255, 0.75)",
                    }}
                  >
                    <div
                      style={{
                        transform: showScoreProgress()
                          ? "scaleY(1.2)"
                          : undefined,
                        transition: "transform 0.3s",
                      }}
                    >
                      {count(
                        getAvailableTiles({
                          usedTilesMap: gameState().usedTilesMap,
                          tileIndexCap: tiles.length,
                        }),
                      )}
                    </div>
                  </div>
                  <div
                    style={{
                      position: "absolute",
                      "font-family": "ui",
                      transform: "scale(0.7) translateY(-108px)",
                      display: "flex",
                      "white-space": "nowrap",
                      opacity:
                        gameState().derivedState.hasWon &&
                        scoringMultiplier() != null
                          ? 1
                          : 0,
                      transition: "opacity 2s",
                    }}
                  >
                    <div
                      style={{
                        "font-family": "mono",
                        "background-color": "#ff0000",
                        border: "solid #ffffff 6px",
                        "border-radius": "100px",
                        height: "70px",
                        width: "70px",
                      }}
                    >
                      <MultiplierNumber
                        multiplier={scoringMultiplier()?.multiplier ?? 0}
                      />
                    </div>
                    <div
                      style={{
                        transform: "translate(14px, 10px)",
                        "text-shadow": "black 0 0 6px",
                      }}
                    >
                      {scoringMultiplier()?.name}!
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <Portal>
            <div
              style={{
                position: "fixed",
                display: "flex",
                "flex-direction": "column",
                "align-items": "center",
                width: "100%",
                height: "100%",
                top: 0,
                left: 0,
                "margin-top": "128px",
                "text-align": "center",
                "font-family": "ui, serif",
                "font-size": "20px",
                color: "white",
                "pointer-events": "none",
              }}
            >
              <div
                style={{
                  "background-color": "#000000dd",
                  "-webkit-backdrop-filter": "blur(4px)",
                  "backdrop-filter": "blur(4px)",
                  "border-radius": "16px",
                  padding: "8px 16px",
                  opacity: notificationVisible() ? 1 : 0,
                  transition: "opacity 0.5s",
                  margin: "16px",
                }}
              >
                {notification()}
              </div>
            </div>
          </Portal>
          <Switch>
            <Match when={modal() === "tutorial"}>
              <ModalWrapper onClosed={() => setModal(null)}>
                {({ close }) => (
                  <TutorialModal maxUndos={usualMaxUndos} close={close} />
                )}
              </ModalWrapper>
            </Match>
            <Match when={modal() === "read_link"}>
              <ModalWrapper onClosed={() => setModal(null)}>
                {() => <ReadLinkModal />}
              </ModalWrapper>
            </Match>
            <Match when={modal() === "puzzle_creator"}>
              <ModalWrapper onClosed={() => setModal(null)}>
                {() => <PuzzleCreatorModal />}
              </ModalWrapper>
            </Match>
            <Match when={modal() === "time_attack"}>
              <ModalWrapper onClosed={() => setModal(null)}>
                {() => <TimeAttackModal />}
              </ModalWrapper>
            </Match>
            <Match when={modal() === "scoring"}>
              <ModalWrapper onClosed={() => setModal(null)} scrollable>
                {({ close }) => <ScoringModal close={close} />}
              </ModalWrapper>
            </Match>
            <Match when={modal() === "completion"}>
              <ModalWrapper onClosed={() => setModal(null)} scrollable>
                {({ isShown }) => (
                  <CompletionModal
                    tiles={tiles}
                    gameState={gameState()}
                    puzzle={puzzle}
                    puzzleConfig={config}
                    showSolutionComparisonOnly={showSolutionComparisonOnly}
                    isShown={isShown()}
                    openScoring={() => setModal("scoring")}
                    timerMult={timer.getMultiplier().mult}
                    retry={() => {
                      const retryUrl = config.getRetryUrl?.(puzzle);
                      if (retryUrl) {
                        navigate(retryUrl);
                      } else {
                        (props.retry ?? props.remount)();
                      }
                    }}
                  />
                )}
              </ModalWrapper>
            </Match>
            <Match when={modal() === "menu"}>
              <ModalWrapper
                onClosed={() => setModal(null)}
                slideInFrom="top"
                colorScheme="dark"
              >
                {({ close }) => (
                  <MenuModal
                    close={close}
                    openTutorial={() => setModal("tutorial")}
                    openScoring={() => setModal("scoring")}
                    openPuzzleCreator={() => setModal("puzzle_creator")}
                    openReadLink={() => setModal("read_link")}
                    openTimeAttack={() => setModal("time_attack")}
                    config={config}
                  />
                )}
              </ModalWrapper>
            </Match>
          </Switch>
        </MainScreenContent>
        {config.isMainDailyPuzzle ||
        !goToTodaysPuzzleModalVisible() ? undefined : (
          <Portal>
            <div
              style={{
                position: "fixed",
                display: "flex",
                "flex-direction": "column",
                "align-items": "center",
                "justify-content": "center",
                width: "100%",
                height: "100%",
                top: 0,
                left: 0,
                "text-align": "center",
                "font-family": "ui, serif",
                "font-size": "24px",
                color: "black",
                "backdrop-filter": "blur(10px)",
                "z-index": 999,
              }}
            >
              <div
                style={{
                  "background-color": "rgb(161 232 178 / 67%)",
                  "-webkit-backdrop-filter": "blur(4px)",
                  "backdrop-filter": "blur(4px)",
                  "border-radius": "16px",
                  padding: "8px 24px",
                  opacity: 1,
                  transition: "opacity 0.5s",
                  margin: "16px",
                  "font-weight": "bold",
                }}
              >
                Go to today's new puzzle?
                <div
                  style={{
                    margin: "8px",
                    display: "flex",
                    gap: "16px",
                    "justify-content": "center",
                  }}
                >
                  <button
                    style={{ color: "white", padding: "4px 12px" }}
                    onClick={() => setGoToTodaysPuzzleModalVisible(false)}
                  >
                    No
                  </button>
                  <button
                    style={{ color: "white", padding: "4px 12px" }}
                    onClick={() => location.replace("/today")}
                  >
                    Yes
                  </button>
                </div>
              </div>
            </div>
          </Portal>
        )}
      </MainScreenWrapper>
    );
  };

  return (props: { retry?: () => void }) => {
    const [mounted, setMounted] = createSignal(true);
    let hasUnmounted = false;
    onCleanup(() => (hasUnmounted = true));
    createEffect(() => {
      if (!hasUnmounted && !mounted()) {
        setMounted(true);
      }
    });
    return (
      <Show when={mounted()}>
        <PuzzleScreen remount={() => setMounted(false)} retry={props.retry} />
      </Show>
    );
  };
}

function MultiplierNumber(props: { multiplier: number }) {
  const multiplierSegments = createMemo(() =>
    props.multiplier.toString().split("."),
  );

  return (
    <>
      {multiplierSegments().length > 1 ? (
        <div
          style={{
            transform: "translateY(7px) rotate(-8deg)",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              width: "4px",
              height: "4px",
              "background-color": "white",
              "border-radius": "2px",
              transform: "translate(33px, 33px) scale(0.9)",
            }}
          />
          <span
            style={{
              display: "inline-flex",
              transform: "scale(0.75)",
              "transform-origin": "left",
            }}
          >
            <div style={{ transform: "scale(0.9)" }}>x</div>
            {multiplierSegments()[0]}
          </span>
          <span
            style={{
              display: "inline-flex",
              transform: "translate(-6px, -3px) scale(0.65)",
              "transform-origin": "left",
            }}
          >
            {multiplierSegments()[1][0]}
            {multiplierSegments()[1][1] ?? 0}
          </span>
        </div>
      ) : (
        <div style={{ transform: "translateY(7px) rotate(-8deg)" }}>
          x{multiplierSegments()[0]}
        </div>
      )}
    </>
  );
}
