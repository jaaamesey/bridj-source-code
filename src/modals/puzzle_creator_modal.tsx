import { createSignal, onCleanup } from "solid-js";
import { customSerialization } from "../custom_puzzle";
import { useNavigate } from "@solidjs/router";
import {
  GeneratePuzzleParams,
  GeneratePuzzleReturn,
} from "../worker_generate_random_puzzle";

export function PuzzleCreatorModal() {
  const navigate = useNavigate();
  const [word1, setWord1] = createSignal("");
  const [word2, setWord2] = createSignal("");
  const [preserveOrder, setPreserveOrder] = createSignal(false);
  const [text, setText] = createSignal("");
  let worker: Worker | undefined;

  onCleanup(() => worker?.terminate());

  return (
    <div style={{ padding: "16px" }}>
      <div
        style={{
          height: "100%",
          width: "100%",
          "min-height": 0,
          "max-width": "440px",
          "font-family": "ui, Garamond, Georgia, serif",
          "font-weight": 400,
          "font-size": "16px",
        }}
      >
        <h2
          style={{
            "text-align": "center",
            margin: "16px",
            "margin-bottom": "20px",
          }}
        >
          Puzzle Builder
        </h2>
        <form
          style={{
            display: "flex",
            "flex-direction": "column",
            gap: "6px",
            "align-items": "center",
          }}
        >
          <label>
            <div>Word 1</div>
            <input
              style={{
                "flex-basis": "100%",
                "font-size": "1.2rem",
                "border-radius": "8px",
                "margin-left": "4px",
                width: "150px",
                padding: "8px",
                "font-family": "mono",
              }}
              value={word1()}
              onInput={(e) => setWord1(e.target.value.trim())}
            />
          </label>
          <label>
            <div>Word 2</div>
            <input
              style={{
                "flex-basis": "100%",
                "font-size": "1.2rem",
                "border-radius": "8px",
                "margin-left": "4px",
                width: "150px",
                padding: "8px",
                "font-family": "mono",
              }}
              value={word2()}
              onInput={(e) => setWord2(e.target.value.trim())}
            />
          </label>
          <label>
            <input
              type="checkbox"
              value={preserveOrder() ? "checked" : undefined}
              onInput={(e) => setPreserveOrder(e.target.checked)}
            />
            Preserve word order
          </label>
          <button
            disabled={!word1() || !word2()}
            style={{
              color: "white",
              "font-size": "12px",
              display: "flex",
              gap: "6px",
              "margin-top": "8px",
            }}
            onClick={async (e) => {
              e.preventDefault();
              const one = word1().toLowerCase();
              const two = word2().toLowerCase();
              const preserve = preserveOrder();
              setText("Generating puzzle...");
              if (worker) {
                worker.terminate();
              }
              worker = new Worker(
                new URL("../worker_generate_random_puzzle.ts", import.meta.url),
                { type: "module" },
              );

              const w = worker;

              const timeout = setTimeout(() => {
                w.terminate();
                setText(
                  "Puzzle generation timed out. Please try again with a different set of words.",
                );
              }, 10_000);

              w.postMessage([
                one,
                two,
                preserve,
              ] satisfies GeneratePuzzleParams);

              w.onmessage = (e) => {
                w.terminate();
                clearTimeout(timeout);
                const puzzle = e.data as GeneratePuzzleReturn;
                if (puzzle instanceof Error) {
                  setText(puzzle + "");
                  return;
                }
                const serializedPuzzle = customSerialization(
                  puzzle.topWord,
                  puzzle.bottomWord,
                  [...puzzle.startingTiles, ...puzzle.remainingTiles],
                );
                navigate("/custom" + serializedPuzzle);
              };
            }}
          >
            <div style={{ transform: "translateY(-1.5px)" }}>Submit</div>
          </button>
          <div>{text()}</div>
        </form>
      </div>
    </div>
  );
}
