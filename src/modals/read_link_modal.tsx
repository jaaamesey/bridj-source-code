import { Show, createMemo, createSignal } from "solid-js";
import { deserializeSolutionHash } from "../common/solution_serialization";
import { BoardSnapshot, ScorePill } from "../common/board_snapshot";
import { getScoringTiles } from "../game";
import { getDayAndWeek } from "../puzzle";
import { readPersistentState } from "../puzzle_persistence";

export function ReadLinkModal() {
  const [error, setError] = createSignal("");
  const [url, _setUrl] = createSignal(
    location.href.includes("#") ? location.href : "",
  );
  const setUrl = (s: string) => {
    setError("");
    _setUrl(s);
  };
  const [revealHidden, setRevealHidden] = createSignal(false);

  const linkResult = createMemo(() => {
    const possibleHashes = url()
      .replace(/:\/\//g, " ")
      .match(/#.[^\s]*/g);
    possibleHashes?.reverse();
    console.log(possibleHashes);
    for (const hash of possibleHashes ?? []) {
      try {
        const solution = deserializeSolutionHash(hash);
        const scoringTiles = new Set(getScoringTiles(solution.board) ?? []);
        const isArchived = !solution.day || solution.day < getDayAndWeek().day;
        const browserHasCompleted = !!readPersistentState(solution.id)
          ?.gameState.derivedState.hasWon;
        return {
          solution,
          scoringTiles,
          isHidden: !revealHidden() && !isArchived && !browserHasCompleted,
        };
      } catch (e) {
        console.error(e);
      }
    }
    return null;
  });

  const pasteAgainError = "Reading clipboard...";

  return (
    <div
      style={{
        display: "flex",
        "flex-direction": "column",
        height: "100%",
        width: "100%",
        "min-height": 0,
        "max-width": "440px",
        "font-family": "ui",
        "font-weight": 400,
        "font-size": "16px",
        "align-items": "center",
        gap: "12px",
      }}
    >
      <h3>Scan a bridj link</h3>
      <div>Paste the link you want to scan here:</div>
      <textarea
        value={url()}
        onInput={(e) => setUrl(e.target.value)}
        style={{
          "max-width": "calc(100% - 32px)",
          width: "800px",
          padding: "4px",
          resize: "none",
        }}
      />
      <div style={{ display: "flex", gap: "20px" }}>
        <button
          style={{ color: "white", "font-size": "12px" }}
          onClick={() => setUrl("")}
        >
          Clear
        </button>
        <button
          style={{ color: "white", "font-size": "12px" }}
          disabled={error() === pasteAgainError}
          onClick={() => {
            setError(pasteAgainError);
            setTimeout(() => {
              navigator.clipboard
                .readText()
                .then((text) => {
                  if (text) {
                    setUrl(text);
                    setError("");
                  } else {
                    setError(
                      "Your clipboard does not currently have any text.",
                    );
                  }
                })
                .catch(() =>
                  setError(
                    "Could not read your clipboard. Please try pasting again.",
                  ),
                );
            }, 100);
          }}
        >
          Paste from clipboard
        </button>
      </div>
      {error() ? (
        <strong style={{ width: "90%", "text-align": "center" }}>
          {error()}
        </strong>
      ) : undefined}
      <Show when={linkResult()}>
        {(r) => (
          <div
            style={{
              display: "flex",
              "flex-direction": "column",
              "align-items": "center",
              gap: "8px",
            }}
          >
            {r().solution.id === getDayAndWeek().day.toString() ? (
              <span style={{ "text-align": "center" }}>
                <strong>Today's puzzle</strong>
                &nbsp;(#{r().solution.id})
              </span>
            ) : (
              <strong>Puzzle #{r().solution.id}</strong>
            )}
            <div style={{ position: "relative", "margin-top": "8px" }}>
              <div style={{ filter: r().isHidden ? "blur(8px)" : undefined }}>
                <BoardSnapshot
                  board={r().solution.board}
                  scoringTiles={r().scoringTiles}
                  showLetters={!r().isHidden}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  display: r().isHidden ? "flex" : "none",
                  "justify-content": "center",
                  "align-items": "center",
                }}
              >
                <button
                  style={{
                    "font-size": "18px",
                    "background-color": "white",
                    "border-radius": "16px",
                    padding: "8px 16px",
                    cursor: "pointer",
                  }}
                  onClick={() => setRevealHidden(true)}
                >
                  Reveal
                </button>
              </div>
            </div>
            <Show when={r().solution.score}>
              {(score) => <ScorePill score={score()} />}
            </Show>
          </div>
        )}
      </Show>
    </div>
  );
}
