import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onCleanup,
  Setter,
  Show,
} from "solid-js";
import { Immutable } from "./utils/immutable";
import { GameState, getAvailableTiles, TileId } from "./game";
import { getTileTier } from "./scoring";
import styles from "./hand.module.css";
import { TransitionGroup } from "solid-transition-group";
import { createStore } from "solid-js/store";
import { getTileUnderDocumentPos } from "./board";
import { Portal } from "solid-js/web";
import { TierIcon } from "./common/tier_icon";

export type DraggedTile = Immutable<{
  mouseOffsetFromCenter: { x: number; y: number };
}>;

export function Hand(props: {
  tiles: readonly string[];
  gameState: Immutable<GameState>;
  revealedIndexCap: TileId;
  draggedTile: DraggedTile | null;
  setDraggedTile: Setter<DraggedTile | null>;
  draggedTileDropZone: `${number}-${number}` | null;
  setDraggedTileDropZone: Setter<`${number}-${number}` | null>;
  selectedTile: number | "wild" | null;
  selectTile: Setter<number | "wild" | null>;
  isRevealed: boolean;
  onDragToBoard(y: number, x: number): void;
  wildTileBtnEl: HTMLElement | undefined;
}) {
  const [mousePos, setMousePos] = createStore({ x: 0, y: 0 });

  const updateDropZoneInterval = setInterval(() => {
    if (props.draggedTile) {
      props.setDraggedTileDropZone(
        getTileUnderDocumentPos(mousePos.y, mousePos.x),
      );
    }
  }, 100);
  onCleanup(() => {
    clearInterval(updateDropZoneInterval);
  });

  const onMouseMove = (e: MouseEvent | TouchEvent) => {
    const x = e instanceof MouseEvent ? e.clientX : e.targetTouches[0].clientX;
    const y = e instanceof MouseEvent ? e.clientY : e.targetTouches[0].clientY;
    setMousePos({ x, y });
  };

  document.ondblclick = (e) => e.preventDefault();
  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("touchstart", onMouseMove);
  document.addEventListener("touchmove", onMouseMove);
  onCleanup(() => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("touchstart", onMouseMove);
    document.removeEventListener("touchmove", onMouseMove);
  });

  const allTilesInHand = createMemo(() => [
    ...getAvailableTiles({
      usedTilesMap: props.gameState.usedTilesMap,
      tileIndexCap: props.tiles.length,
    }),
  ]);
  const availableTilesSet = createMemo(
    () => new Set(getAvailableTiles(props.gameState)),
  );

  let hasScrolledDuringDragTimeout = false;

  const shouldShowBounceAnimation = (() => {
    const [get, set] = createSignal(false);
    createEffect(() => {
      if (props.isRevealed) {
        set(true);
        setTimeout(() => {
          set(false);
        }, 4000);
      }
    });
    return get;
  })();

  let scrollableEl: HTMLDivElement | null = null;
  const [scrollPos, _setScrollPos] = createSignal<
    "start" | "middle" | "end" | "all-visible"
  >("start");
  const updateScrollPos = () => {
    const scroll = scrollableEl!.scrollLeft;
    if (scrollableEl!.scrollWidth - scrollableEl!.clientWidth < 16) {
      _setScrollPos("all-visible");
    } else if (scroll < 16) {
      _setScrollPos("start");
    } else if (
      scrollableEl!.scrollWidth - scrollableEl!.clientWidth - scroll <
      16
    ) {
      _setScrollPos("end");
    } else {
      _setScrollPos("middle");
    }
  };
  const setScrollTarget = (left: number) => {
    updateScrollPos();
    scrollableEl!.scrollTo({ left });
  };

  function Tile(props: {
    tileLabel: string;
    isSelected: boolean;
    isAvailable: boolean;
    isRevealed: boolean;
    onMouseDown(offset: { x: number; y: number } | null): void;
  }) {
    const [isMouseDown, setMouseDown] = createSignal(false);
    return (
      <div
        class={styles.tile}
        style={{
          position: "relative",
          "min-width": "42px",
          height: "42px",
          "background-color":
            props.isSelected || (props.isAvailable && isMouseDown())
              ? "#444"
              : "#111",
          border: `solid ${props.isSelected ? "#fff" : "#222"} 2px`,
          "box-sizing": "border-box",
          "font-size": "2rem",
          transform: props.isSelected
            ? "translateY(-1px) scale(1.2)"
            : undefined,
          transition: `transform ${props.isSelected ? 0.1 : 0.15}s, opacity ${
            props.isAvailable ? 1.6 : 0.3
          }s`,
          opacity: props.isAvailable ? 1 : 0.5,
        }}
        onMouseDown={(e) => {
          setMouseDown(true);
          hasScrolledDuringDragTimeout = false;
          const tileRect = e.currentTarget.getBoundingClientRect();
          const offset = {
            x: -(e.clientX - (tileRect.x + tileRect.width / 2)),
            y: -(e.clientY - (tileRect.y + tileRect.height / 2)),
          };
          props.onMouseDown(null);
          const timeout = setTimeout(() => {
            if (!hasScrolledDuringDragTimeout) {
              props.onMouseDown(offset);
            }
            setMouseDown(false);
          }, 150);
          document.addEventListener("mouseup", function l(): void {
            setMouseDown(false);
            clearTimeout(timeout);
            document.removeEventListener("mouseup", l);
          });
        }}
        onTouchStart={(e) => {
          setMouseDown(true);
          const tileRect = e.currentTarget.getBoundingClientRect();
          const startX = e.targetTouches[0].clientX;
          const startY = e.targetTouches[0].clientY;
          e.targetTouches[0].identifier;

          const offset = {
            x: -(startX - (tileRect.x + tileRect.width / 2)),
            y: -(startY - (tileRect.y + tileRect.height / 2)),
          };

          function onTouchEnd(): void {
            clearTimeout(timeout);
            document.removeEventListener("touchend", onTouchEnd);
            setMouseDown(false);
          }

          hasScrolledDuringDragTimeout = false;
          const timeout = setTimeout(() => {
            if (!hasScrolledDuringDragTimeout) {
              props.onMouseDown(offset);
            }
            document.removeEventListener("touchend", onTouchEnd);
            setMouseDown(false);
          }, 150);

          document.addEventListener("touchend", onTouchEnd);
        }}
      >
        <div style={{ "margin-top": "-2px" }}>
          <div
            style={{
              transform:
                props.tileLabel.length === 1 ? undefined : "scaleX(0.8)",
              display: "flex",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                transform: `translate(-50%,-50%) translateY(${
                  props.isRevealed ? -1 : 8
                }px)`,
                opacity: props.isRevealed ? 1 : 0,
                transition: "transform 1s, opacity 1s",
              }}
            >
              {props.tileLabel.toUpperCase()}
            </div>
            <div
              style={{
                position: "absolute",
                transform: "translate(-50%,-50%)",
                opacity: props.isRevealed ? 0 : 1,
                transition: "opacity 0.3s",
              }}
            >
              {props.tileLabel.length === 1 ? "?" : "??"}
            </div>
          </div>
        </div>
        {props.tileLabel === "*" ? (
          <div
            style={{
              position: "absolute",
              "pointer-events": "none",
              "font-size": "6px",
              "font-family": "ui",
              transform: "translate(0px, 12px)",
              opacity: 0.75,
            }}
          >
            WILD TILE
          </div>
        ) : (
          <div
            style={{
              position: "absolute",
              transform: "translateY(15px) scale(0.45)",
            }}
          >
            <TierIcon tier={getTileTier(props.tileLabel)} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          position: "relative",
          overflow: "hidden",
          "border-radius": "8px 8px 0px 0px",
          "pointer-events": props.gameState.derivedState.hasWon
            ? "none"
            : undefined,
        }}
      >
        <div
          ref={(el) => {
            scrollableEl = el;
            updateScrollPos();
            const ro = new ResizeObserver(() => updateScrollPos());
            const mo = new MutationObserver(() => updateScrollPos());
            mo.observe(el, { subtree: true, childList: true });
            ro.observe(el);
            const onTouchScroll = (e: Event) => {
              hasScrolledDuringDragTimeout = true;
              if (props.draggedTile) {
                if (e.cancelable) {
                  e.preventDefault();
                } else {
                  el.style.overflowX = "hidden";
                  document.addEventListener("touchend", function f() {
                    el.style.removeProperty("overflow-x");
                    document.removeEventListener("touchend", f);
                  });
                }
              }
            };
            el.addEventListener("touchmove", onTouchScroll, { passive: false });
            onCleanup(() => {
              el.removeEventListener("touchmove", onTouchScroll);
              ro.disconnect();
              mo.disconnect();
            });
          }}
          class={styles.hand}
          style={{
            opacity: props.isRevealed ? 1 : 0,
            transition: "opacity 2.2s",
            "overflow-y": "hidden",
            "touch-action": props.draggedTile ? "none" : "pan-x",
            "scroll-behavior": "smooth",
          }}
          onScroll={updateScrollPos}
        >
          <div style={{ display: "flex", gap: "4px", margin: "0 8px" }}>
            <TransitionGroup
              enterClass={styles.tileEnteringHand}
              onExit={(_, done) => setTimeout(done, 1)}
            >
              <For each={allTilesInHand()}>
                {(t, i) => (
                  <div
                    class={styles.tileInHand}
                    style={{
                      transition:
                        t === props.selectedTile && !!props.draggedTile
                          ? "unset"
                          : undefined,
                      opacity:
                        t === props.selectedTile && !!props.draggedTile
                          ? 0.3
                          : undefined,
                      "--indexInHand": i(),
                    }}
                  >
                    <div
                      classList={{
                        [styles.tileBouncer]: shouldShowBounceAnimation(),
                      }}
                    >
                      <Tile
                        tileLabel={props.tiles[t]}
                        isSelected={t === props.selectedTile}
                        isAvailable={
                          availableTilesSet().has(t) &&
                          !props.gameState.derivedState.hasWon
                        }
                        isRevealed={t < props.revealedIndexCap}
                        onMouseDown={(offset) => {
                          if (!availableTilesSet().has(t)) return;
                          props.selectTile(t);
                          navigator.vibrate?.([4]);
                          if (offset) {
                            props.setDraggedTile({
                              mouseOffsetFromCenter: offset,
                            });
                            setTimeout(() => {
                              props.setDraggedTile((d) =>
                                d
                                  ? {
                                      mouseOffsetFromCenter: { x: 0, y: 0 },
                                    }
                                  : d,
                              );
                            }, 80);
                          }
                          function onMouseUp() {
                            const pos = props.draggedTileDropZone;
                            if (pos) {
                              const { y, x } = deserializeTilePos(pos);
                              props.onDragToBoard(y, x);
                            }
                            props.setDraggedTileDropZone(null);
                            props.setDraggedTile(null);
                            document.removeEventListener("mouseup", onMouseUp);
                            document.removeEventListener("touchend", onMouseUp);
                          }
                          document.addEventListener("mouseup", onMouseUp);
                          document.addEventListener("touchend", onMouseUp);
                        }}
                      />
                    </div>
                  </div>
                )}
              </For>
            </TransitionGroup>
          </div>
        </div>
        <div
          style={{
            opacity: props.isRevealed ? 1 : 0,
            transition: "opacity 2s 1s",
            display: scrollPos() === "all-visible" ? "none" : undefined,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              background:
                "linear-gradient(90deg, var(--bg-color-puzzle-panel) 20%, transparent)",
              height: "100%",
              width: "64px",
              "pointer-events": "none",
              opacity: scrollPos() === "start" ? 0 : 1,
              transition: "opacity 0.2s",
            }}
          >
            <div
              style={{
                transform: "translate(4px, 18px)",
                width: "32px",
                height: "32px",
                "background-color": "#ffffffee",
                color: "#555555",
                "border-radius": "100%",
                "pointer-events":
                  scrollPos() === "start" || props.gameState.derivedState.hasWon
                    ? "none"
                    : "all",
              }}
              onClick={() =>
                setScrollTarget(
                  Math.max(
                    scrollableEl!.scrollLeft - scrollableEl!.clientWidth * 0.9,
                    0,
                  ),
                )
              }
            >
              <div
                style={{
                  transform: "translate(-1px, 2px) scale(1.2, 2)",
                  "font-weight": 1000,
                }}
              >
                {"<"}
              </div>
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              background:
                "linear-gradient(-90deg, var(--bg-color-puzzle-panel) 20%, transparent)",
              height: "100%",
              width: "64px",
              "pointer-events": "none",
              opacity: scrollPos() === "end" ? 0 : 1,
              transition: "opacity 0.2s",
            }}
          >
            <div
              style={{
                transform: "translate(28px, 18px)",
                width: "32px",
                height: "32px",
                "background-color": "#ffffffee",
                color: "#555555",
                "border-radius": "100%",
                "pointer-events":
                  scrollPos() === "end" || props.gameState.derivedState.hasWon
                    ? "none"
                    : "all",
              }}
              onClick={() =>
                setScrollTarget(
                  Math.min(
                    scrollableEl!.scrollLeft + scrollableEl!.clientWidth * 0.9,
                    scrollableEl!.scrollWidth,
                  ),
                )
              }
            >
              <div
                style={{
                  transform: "translate(1px, 2px) scale(1.2, 2)",
                  "font-weight": 1000,
                }}
              >
                {">"}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Portal>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            "pointer-events": "none",
            overflow: "hidden",
          }}
        >
          <div style={{ position: "relative", width: "100%", height: "100%" }}>
            <div
              style={{
                position: "absolute",
                transform: `translate(-50%, -50%) translate3d(${mousePos.x}px, ${mousePos.y}px, 0px)`,
                "pointer-events": "none",
              }}
            >
              <Show
                when={(() => {
                  const selected = props.selectedTile;
                  const dragged = props.draggedTile;
                  const label =
                    selected != null
                      ? selected === "wild"
                        ? "*"
                        : props.tiles[selected]
                      : undefined;
                  return dragged && label
                    ? {
                        label,
                        offset: dragged.mouseOffsetFromCenter,
                      }
                    : undefined;
                })()}
              >
                {(opts) => (
                  <div
                    style={{
                      transform: `translate(${opts().offset.x}px, ${
                        opts().offset.y
                      }px)`,
                      transition: "transform 0.25s",
                    }}
                  >
                    <Tile
                      tileLabel={opts().label}
                      isSelected={true}
                      isAvailable={true}
                      isRevealed={true}
                      onMouseDown={() => {}}
                    />
                  </div>
                )}
              </Show>
            </div>
          </div>
        </div>
      </Portal>
      <Portal mount={props.wildTileBtnEl}>
        <div>
          <Tile
            tileLabel="*"
            isSelected={props.selectedTile === "wild"}
            isAvailable={!props.gameState.derivedState.hasWon}
            isRevealed={true}
            onMouseDown={(offset) => {
              props.selectTile("wild");
              if (offset) {
                props.setDraggedTile({
                  mouseOffsetFromCenter: offset,
                });
                setTimeout(() => {
                  props.setDraggedTile((d) =>
                    d
                      ? {
                          mouseOffsetFromCenter: { x: 0, y: 0 },
                        }
                      : d,
                  );
                }, 80);
              }
              function onMouseUp() {
                const pos = getTileUnderDocumentPos(mousePos.y, mousePos.x);
                if (pos) {
                  const { y, x } = deserializeTilePos(pos);
                  props.onDragToBoard(y, x);
                }
                props.setDraggedTileDropZone(null);
                props.setDraggedTile(null);
                document.removeEventListener("mouseup", onMouseUp);
                document.removeEventListener("touchend", onMouseUp);
              }
              document.addEventListener("mouseup", onMouseUp);
              document.addEventListener("touchend", onMouseUp);
            }}
          />
        </div>
      </Portal>
    </div>
  );
}

function deserializeTilePos(str: string) {
  const [y, x] = str.split("-").map((s) => parseInt(s, 10));
  return { y, x } as const;
}
