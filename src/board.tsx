import { For, createEffect, createMemo, createSignal } from "solid-js";
import {
  GameState,
  gridHeight,
  gridWidth,
  isWordRuined,
  getScoringTiles,
} from "./game";
import { getTileScore } from "./scoring";
import { Immutable, mutatedCopy } from "./utils/immutable";
import styles from "./board.module.css";
import { assertExists } from "./utils/assert";

const tileSize = `52px`;

export function Board(props: {
  gameState: Immutable<GameState>;
  draggedTileDropZone: string | null;
  canPlaceTile: (y: number, x: number) => boolean;
  makeMove: (y: number, x: number) => void;
  isRevealed: boolean;
  onWinAnimationDone: () => void;
  onGreenTileCounted: (tile: string) => void;
}) {
  const isStartingRow = (yPos: number) => yPos === 0 || yPos === gridHeight - 1;

  const [currentTileInWinAnimation, setCurrentTileInWinAnimation] =
    createSignal<`${number}-${number}` | null>(null);
  const [tilesMarkedInWinAnimation, setTilesMarkedInWinAnimation] =
    createSignal<Immutable<Set<`${number}-${number}`>>>(new Set());

  // eslint-disable-next-line
  const hasWonBeforeMount = props.gameState.derivedState.hasWon;

  createEffect(() => {
    const tilePos = currentTileInWinAnimation();
    if (!tilePos) {
      return;
    }
    const [y, x] = tilePos.split("-").map((p) => parseInt(p));
    props.onGreenTileCounted(assertExists(props.gameState.board[y][x]));
  });

  createEffect(() => {
    if (!props.gameState.derivedState.hasWon) {
      return;
    }
    const path = getScoringTiles(props.gameState.board)!.reverse();
    setTimeout(() => {
      const interval = setInterval(() => {
        if (!path.length) {
          setCurrentTileInWinAnimation(null);
          !hasWonBeforeMount &&
            setTimeout(() => {
              props.onWinAnimationDone();
            }, 800);
          clearInterval(interval);
          return;
        }
        const letter = path.pop()!;
        navigator.vibrate?.([0, 100, 5, 110, 7, 110, 2]);
        setTilesMarkedInWinAnimation((prev) =>
          mutatedCopy(prev, (s) => s.add(letter)),
        );
        setCurrentTileInWinAnimation(letter);
      }, 350);
    }, 1000);
  });

  return (
    <div
      class={styles.board}
      style={{
        display: "grid",
        "grid-template-columns": `repeat(${gridWidth}, ${tileSize})`,
        gap: "6px",
        opacity: props.isRevealed ? "1" : "0",
        transform: props.isRevealed ? undefined : "translateY(80px)",
        transition: "transform 0.5s, opacity 1.2s",
      }}
    >
      <For each={new Array(gridHeight).fill(0)}>
        {(_, y) => (
          <For each={new Array(gridWidth).fill(0)}>
            {(_, x) => (
              <div>
                <div
                  classList={{
                    [styles.tile]: true,
                    [styles.wildTile]: props.gameState.board[y()][x()] === "*",
                    [styles.tileInWinPath]: tilesMarkedInWinAnimation().has(
                      `${y()}-${x()}`,
                    ),
                    [styles.tileFormingWord]:
                      props.gameState.derivedState.tilesInWord.has(
                        `${y()}-${x()}`,
                      ),
                    placeableBoardPos: props.canPlaceTile(y(), x()),
                  }}
                  style={{
                    width: tileSize,
                    height: tileSize,
                    position: "relative",
                    "box-sizing": "border-box",
                    border: props.canPlaceTile(y(), x())
                      ? "2px solid #ffffff77"
                      : "2px solid #ffffff00",
                    filter:
                      props.draggedTileDropZone === `${y()}-${x()}` &&
                      props.canPlaceTile(y(), x())
                        ? "invert(0.3)"
                        : undefined,
                    transform:
                      currentTileInWinAnimation() === `${y()}-${x()}`
                        ? "scale(1.15)"
                        : undefined,
                    transition: tilesMarkedInWinAnimation().size
                      ? "transform 0.33s, background-color 0.5s, color 0.5s"
                      : undefined,
                  }}
                  onClick={() => props.makeMove(y(), x())}
                  data-tile-pos={`${y()}-${x()}`}
                >
                  <div style={{ "will-change": "unset" }}>
                    <For
                      each={
                        [
                          [
                            [0, -1],
                            () => props.gameState.derivedState.ruinedWords.left,
                          ],
                          [
                            [-1, 0],
                            () => props.gameState.derivedState.ruinedWords.up,
                          ],
                        ] as const
                      }
                    >
                      {([[dy, dx], ruinedWordsInDir]) => (
                        <div
                          style={{
                            opacity: ruinedWordsInDir().has(`${y()}-${x()}`)
                              ? 1
                              : 0,
                            position: "absolute",
                            top: "6px",
                            left: "22px",
                            filter:
                              props.gameState.derivedState.tilesInWord.has(
                                `${y()}-${x()}`,
                              )
                                ? "invert(1)"
                                : undefined,
                            transform: `translate(calc(${dx} * ${tileSize} / 2), calc(${dy} * ${tileSize} / 2))`,
                            "pointer-events": "none",
                            transition: "opacity 0.2s",
                          }}
                        >
                          <div
                            style={{
                              position: "absolute",
                              top: 0,
                              left: 0,
                              width: "6px",
                              height: "36px",
                              "border-radius": "12px",
                              "background-color": "rgb(193 37 37)",
                              transform: "rotate(45deg)",
                            }}
                          />
                          <div
                            style={{
                              position: "absolute",
                              top: 0,
                              left: 0,
                              width: "6px",
                              height: "36px",
                              "border-radius": "12px",
                              "background-color": "rgb(193 37 37)",
                              transform: "rotate(-45deg)",
                            }}
                          />
                        </div>
                      )}
                    </For>
                    <div class={styles.tileText}>
                      <div
                        style={{
                          transform:
                            props.gameState.board[y()][x()]?.length === 2
                              ? "scaleX(0.8)"
                              : undefined,
                        }}
                      >
                        {props.gameState.board[y()][x()]?.toUpperCase()}
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <div
                    style={{
                      position: "absolute",
                      visibility: isWordRuined(props.gameState, `${y()}-${x()}`)
                        ? "hidden"
                        : "visible",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        opacity:
                          props.gameState.board[y()]?.[x() - 1] &&
                          props.gameState.board[y()][x()] &&
                          !isStartingRow(y())
                            ? 1
                            : 0,
                        top: `-29px`,
                        left: `-13px`,
                        height: "6px",
                        width: "20px",
                        "background-color": "rgb(133 108 79)",
                        "border-radius": "6px",
                        transform: "scaleX(0.75)",
                        transition: "opacity 0.25s",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        opacity:
                          props.gameState.board[y() - 1]?.[x()] &&
                          props.gameState.board[y()][x()]
                            ? 1
                            : 0,
                        top: `-58px`,
                        left: `16px`,
                        height: "6px",
                        width: "20px",
                        "background-color": "rgb(133 108 79)",
                        "border-radius": "6px",
                        transform: "scaleY(0.75) rotate(90deg)",
                        transition: "opacity 0.25s",
                      }}
                    />
                    {props.gameState.derivedState.hasWon &&
                    props.gameState.board[y()][x()] ? (
                      <div
                        style={{
                          position: "absolute",
                          transform: "translate(-24px, -70px) scale(0.9)",
                          "justify-content": "center",
                          display: "flex",
                          width: "100px",
                        }}
                      >
                        <TileScoreIndicator
                          tile={props.gameState.board[y()][x()]}
                          show={currentTileInWinAnimation() === `${y()}-${x()}`}
                        />
                      </div>
                    ) : undefined}
                  </div>
                </div>
              </div>
            )}
          </For>
        )}
      </For>
    </div>
  );
}

function TileScoreIndicator(props: { tile: string | null; show: boolean }) {
  const score = createMemo(() => (props.tile ? getTileScore(props.tile) : 0));
  const [hasShown, setShown] = createSignal(false);
  createEffect(() => {
    if (props.show) {
      setShown(true);
    }
  });
  const isExiting = () => hasShown() && !props.show;
  return (
    <div
      style={{
        "background-color": props.tile === "*" ? "#F4F598" : "#77C176",
        color: props.tile === "*" ? "black" : "white",
        padding: "0px 5px",
        display: "flex",
        gap: "1px",
        "border-radius": "8px",
        "font-weight": 600,
        opacity: props.show ? 1 : 0,
        transform: props.show
          ? undefined
          : `translateY(${isExiting() ? -2 : 4}px)`,
        transition: `opacity 0.4s ${isExiting() ? "0.2s" : "0s"},
transform 0.7s`,
      }}
    >
      <span style={{ transform: "translate(0px, -1px)" }}>
        {score() < 0 ? "-" : "+"}
      </span>
      <span>{Math.abs(score())}</span>
    </div>
  );
}

export function getTileUnderDocumentPos(y: number, x: number) {
  // Yes, this is actually ~10x as fast as elementFromPoint.
  // We could probably speed this up by caching elements and their positions,
  // or with some fancy maths, but this is good enough for now.
  const els = document.querySelectorAll(".placeableBoardPos");
  for (const el of els) {
    const rect = el.getBoundingClientRect();
    if (
      x > (rect.x) &&
      x < ((rect.x + rect.width)) &&
      y > (rect.y) &&
      y < ((rect.y + rect.height))
    ) {
      const attr = el.attributes.getNamedItem("data-tile-pos");
      if (attr) {
        return attr.value as `${number}-${number}`;
      }
    }
  }
  return null;
}
