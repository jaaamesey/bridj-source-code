import { GameState, gridHeight, gridWidth, getScoringTiles } from "../game";
import { getTotalScore } from "../scoring";
import shareIcon from "../assets/share.svg";
import linkIcon from "../assets/link.svg";
import donateIcon from "../assets/kofi.svg";
import retryIcon from "../assets/retry.svg";
import practiceIcon from "../assets/practice.svg";
import {
  Show,
  createEffect,
  createMemo,
  createSignal,
  onMount,
} from "solid-js";
import { Immutable } from "../utils/immutable";
import { A, useLocation, useNavigate } from "@solidjs/router";
import {
  deserializeSolutionHash,
  serializeSolution,
} from "../common/solution_serialization";
import { fireAnalyticsEvent } from "../common/analytics";
import { Portal } from "solid-js/web";
import { PuzzleConfig } from "../puzzle_modes";
import { PuzzleSpec, getDailyPuzzleDate, getTimedPuzzleDate } from "../puzzle";
import { BoardSnapshot } from "../common/board_snapshot";
import { discordIntegration } from "../discord_integration";

export function CompletionModal(props: {
  tiles: readonly string[];
  gameState: Immutable<GameState>;
  puzzle: PuzzleSpec;
  puzzleConfig: PuzzleConfig;
  showSolutionComparisonOnly: boolean;
  isShown: boolean;
  timerMult: number;
  openScoring: () => void;
  retry: () => void;
}) {
  const useRealShare =
    // Desktop share menus suck (no "copy to clipboard" on Windows)
    !!navigator.userAgent.match(/iPhone|iPad|Android/i) &&
    // Firefox says it can share, but really can't
    !/firefox/i.test(navigator.userAgent);
  const [copiedToClipboardTextVisible, setCopiedToClipboardTextVisible] =
    createSignal(false);

  const location = useLocation();

  const score = createMemo(() =>
    getTotalScore(props.tiles, props.gameState, props.timerMult)
  );

  const theirSolution = createMemo(() => {
    try {
      const hash = location.hash.trim();
      if (hash) {
        const deserialized = deserializeSolutionHash(hash);
        if (
          deserialized.board.length !== gridHeight ||
          deserialized.board[0].length !== gridWidth
        ) {
          console.error("Incorrect board dimensions in share hash");
          return null;
        }
        if (
          deserialized.board[0].some(
            (t, i) => t !== props.gameState.board[0][i]
          )
        ) {
          console.error("Share hash does not have same starting word");
          return null;
        }
        return deserialized;
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  const shareContent = createMemo(() => {
    let emojiBoard = "";
    const path = new Set(getScoringTiles(props.gameState.board) ?? []);
    props.gameState.board.forEach((row, y) => {
      if (y !== 0) {
        emojiBoard += "\n";
      }
      row.forEach((v, x) => {
        if (v === "*") {
          emojiBoard += "🟨";
        } else if (path.has(`${y}-${x}`) && v) {
          emojiBoard += "🟩";
        } else if ((y === 0 || y === props.gameState.board.length - 1) && v) {
          emojiBoard += "⬜";
        } else if (v != null) {
          emojiBoard += "⬜";
        } else {
          emojiBoard += "⬛";
        }
      });
    });
    const day = props.puzzle.day;
    const id = props.puzzle.id.startsWith("#")
      ? props.puzzle.id.substring(1)
      : props.puzzle.id;
    const serializedSolution = serializeSolution(
      id,
      props.gameState.board,
      path,
      score()
    );
    const pathOnwards = `${
      props.puzzleConfig.shareLinkPathname ?? ""
    }${serializedSolution}`;
    const url = `https://bridj.link/${pathOnwards}`;
    const incitementText = theirSolution()
      ? "My solution (spoiler-free)"
      : "Challenge me";
    const header = `bridj.link ${
      !day
        ? ""
        : id.endsWith("b")
        ? getTimedPuzzleDate(day).toLocaleDateString() + "b"
        : getDailyPuzzleDate(day).toLocaleDateString()
    }`;
    return {
      str: `${header}\n${emojiBoard}\nScore: ${score()}\n${incitementText}: ${url}`,
      url,
      emojiBoard,
      header,
      score: score(),
      pathOnwards,
    };
  });
  const share = async () => {
    const shareObj = { text: shareContent().str };
    try {
      if (!useRealShare || !navigator.canShare?.(shareObj)) {
        throw new Error("Share API not supported");
      }
      navigator.share(shareObj);
    } catch (e) {
      console.warn(e);
      navigator.clipboard
        .writeText(shareContent().str)
        .then(() => setCopiedToClipboardTextVisible(true));
    }
    fireAnalyticsEvent("share_from_modal");
  };

  const [showOtherSolution, setShowOtherSolution] = createSignal(false);
  onMount(() => setTimeout(() => setShowOtherSolution(true), 100));

  onMount(() =>
    ((window as unknown as { adsbygoogle: object[] }).adsbygoogle =
      (window as unknown as { adsbygoogle: object[] }).adsbygoogle || []).push(
      {}
    )
  );

  const navigate = useNavigate();

  createEffect(() => {
    setTimeout(() => {
      props.puzzleConfig.canShare &&
        discordIntegration.share?.(
          `${shareContent().header}\n${shareContent().emojiBoard}\nScore:${
            shareContent().score
          }`,
          shareContent().pathOnwards
        );
    }, 1500);
  });

  return (
    <>
      <h2 style={{ "margin-top": "100px", "font-size": "28px" }}>
        {props.showSolutionComparisonOnly && props.puzzle.day
          ? `Puzzle #${props.puzzle.id}`
          : "Congratulations!"}
      </h2>
      <div>
        <div
          style={{
            display: "flex",
            gap: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              "flex-direction": "column",
              "align-items": "center",
              gap: "12px",
            }}
          >
            <Show when={theirSolution()}>
              <strong>Your solution</strong>
            </Show>
            <BoardSnapshot
              board={props.gameState.board}
              scoringTiles={
                new Set(getScoringTiles(props.gameState.board) ?? [])
              }
              showLetters={!!theirSolution()}
            />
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
                {score()}
              </span>
            </div>
          </div>
          <Show when={theirSolution()}>
            {(theirs) => (
              <div
                style={{
                  display: "flex",
                  "flex-direction": "column",
                  "align-items": "center",
                  gap: "12px",
                  transform: showOtherSolution()
                    ? undefined
                    : "translateY(8px)",
                  opacity: showOtherSolution() ? 1 : 0,
                  transition: "transform 1s, opacity 1s",
                  "transition-delay": "0.9s",
                }}
              >
                <strong>Their solution</strong>
                <BoardSnapshot
                  board={theirs().board}
                  scoringTiles={theirs().scoringTiles}
                  showLetters={!!theirSolution()}
                />
                {theirs().score ? (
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
                      {theirs().score}
                    </span>
                  </div>
                ) : undefined}
              </div>
            )}
          </Show>
        </div>
      </div>
      <div
        onClick={() => props.openScoring()}
        style={{
          cursor: "pointer",
          "text-decoration": "underline",
          "font-weight": "bold",
          "padding-bottom": "4px",
          "margin-top": "-8px",
        }}
      >
        How is score calculated?
      </div>
      {props.puzzleConfig.canShare && !discordIntegration.enabled ? (
        <div>
          <button
            onClick={share}
            style={{
              display: "flex",
              color: "white",
            }}
          >
            <img
              src={shareIcon}
              style={{
                height: "100%",
                filter: "invert(1)",
                "padding-right": "12px",
                transform: "translateY(-1px) scale(1.1)",
              }}
            />
            <span style={{ transform: "translateY(-2px)" }}>
              {props.showSolutionComparisonOnly
                ? "Share your solution"
                : "Share"}
            </span>
          </button>
          <div
            style={{
              visibility: copiedToClipboardTextVisible() ? undefined : "hidden",
              "font-size": "12px",
              "padding-top": "6px",
              "text-align": "center",
            }}
          >
            Copied to clipboard!
          </div>
        </div>
      ) : undefined}
      {props.puzzleConfig.canRetry ? (
        <button
          style={{
            color: "white",
            "font-size": "12px",
            display: "flex",
            gap: "6px",
          }}
          onClick={() => props.retry()}
        >
          <img src={retryIcon} style={{ height: "16px" }} />
          <div style={{ transform: "translateY(-1.5px)" }}>Retry</div>
        </button>
      ) : (
        <button
          style={{
            color: "white",
            "font-size": "12px",
            display: "flex",
            gap: "6px",
          }}
          onClick={() => navigate("/practice")}
        >
          <img
            src={practiceIcon}
            style={{
              height: "16px",
              transform: "scale(1.2) translate(-1px, 0px)",
            }}
          />
          <div style={{ transform: "translateY(-1.5px)" }}>Practice</div>
        </button>
      )}
      {!props.puzzleConfig.isMainDailyPuzzle ? (
        <div>
          Click <A href="/today">here</A> to return to today's puzzle.
        </div>
      ) : undefined}
      {props.puzzleConfig.getOriginalSolutionUrl ? (
        <div>
          Click{" "}
          <A href={props.puzzleConfig.getOriginalSolutionUrl(props.puzzle)}>
            here
          </A>{" "}
          to return to your original solution.
        </div>
      ) : undefined}
      <ins
        class="adsbygoogle"
        style={{ display: "block" }}
        data-ad-format="fluid"
        data-ad-layout-key="-fb+5t+4v-dd+6v"
        data-ad-client="ca-pub-3189467143246154"
        data-ad-slot="5469863536"
      />
      {props.showSolutionComparisonOnly ||
      !props.puzzleConfig.canShare ||
      discordIntegration.enabled ? undefined : (
        <div
          style={{
            "font-size": "16px",
            width: "100%",
            "text-align": "center",
          }}
        >
          <h4>Those you share with will see:</h4>
          <div
            style={{
              display: "flex",
              gap: "24px",
              width: "100%",
              "justify-content": "center",
            }}
          >
            <div style={{ width: "120px" }}>
              <pre
                style={{
                  transform: "scale(0.73)",
                  "transform-origin": "top",
                  height: "120px",
                  margin: 0,
                  "font-size": "12px",
                }}
              >
                {shareContent().emojiBoard}
              </pre>
              <p style={{ "font-size": "12px" }}>
                <strong>An emoji summary of your solution</strong>, viewable
                instantly as part of the message itself.
                <strong> The exact tiles you used will not be visible.</strong>
              </p>
            </div>
            <div style={{ width: "120px", height: "0px" }}>
              <div
                style={{
                  transform: "scale(0.5)",
                  "transform-origin": "35% 0%",
                  height: "120px",
                }}
              >
                <BoardSnapshot
                  board={props.gameState.board}
                  scoringTiles={
                    new Set(getScoringTiles(props.gameState.board) ?? [])
                  }
                  showLetters={true}
                />
                <img
                  src={linkIcon}
                  style={{
                    position: "absolute",
                    transform: "translate(4px,-135px) scale(3) rotate(-10deg)",
                    "background-color": "#ffffffaa",
                    "border-radius": "5px",
                  }}
                  onClick={share}
                />
              </div>
              <p style={{ "font-size": "12px" }}>
                <strong>A personalized share link</strong> that will display
                your full solution
                <strong>
                  {" "}
                  only once they have completed today's puzzle themselves
                </strong>
                , or once the next puzzle has been released.
              </p>
            </div>
          </div>
          <Portal>
            <div
              style={{
                position: "fixed",
                bottom: "4px",
                left: "6px",
                opacity: props.isShown ? 1 : 0,
                transition: "opacity 0.3s",
              }}
            >
              <a href="https://ko-fi.com/W7W7ZIDE9" target="_blank">
                <img
                  src={donateIcon}
                  style={{
                    height: "48px",
                    width: "48px",
                    "background-color": "rgb(66 64 89)",
                    padding: "2px",
                    "border-radius": "48px",
                  }}
                />
              </a>
            </div>
          </Portal>
        </div>
      )}
    </>
  );
}
