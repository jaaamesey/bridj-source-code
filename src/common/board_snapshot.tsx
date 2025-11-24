import { For } from "solid-js";
import { Immutable } from "../utils/immutable";
import { Board, gridWidth } from "../game";

export function BoardSnapshot(props: {
  board: Immutable<Board>;
  scoringTiles: ReadonlySet<`${number}-${number}`>;
  showLetters: boolean;
}) {
  const tileSize = "24px";
  return (
    <div
      style={{
        display: "grid",
        "grid-template-columns": `repeat(${gridWidth}, ${tileSize})`,
        gap: "2px",
        "text-align": "center",
        "font-family": "mono, monospace",
      }}
    >
      <For each={props.board}>
        {(row, y) => (
          <For each={row}>
            {(t, x) => (
              <div
                style={{
                  width: tileSize,
                  height: tileSize,
                  "font-weight": "bold",
                  "background-color":
                    t === null
                      ? "#00000099"
                      : t === "*"
                        ? "#ffff53"
                        : props.scoringTiles.has(`${y()}-${x()}`)
                          ? "rgb(74 147 74)"
                          : "white",
                  color:
                    props.scoringTiles.has(`${y()}-${x()}`) && t !== "*"
                      ? "white"
                      : "black",
                  "border-radius": "4px",
                }}
              >
                <div
                  style={{
                    transform: t?.length === 2 ? "scaleX(0.8)" : undefined,
                    "font-size": "16px",
                    visibility: props.showLetters ? undefined : "hidden",
                  }}
                >
                  {t?.toUpperCase() ?? ""}
                </div>
              </div>
            )}
          </For>
        )}
      </For>
    </div>
  );
}

export function ScorePill(props: { score: number }) {
  return (
    <div
      style={{
        "font-weight": 600,
        "font-size": "20px",
        opacity: 0.7,
      }}
    >
      <span
        style={{
          "font-family": "mono",
          "background-color": "black",
          "border-radius": "8px",
          padding: "4px 8px",
          color: "white",
        }}
      >
        {props.score}
      </span>
    </div>
  );
}
