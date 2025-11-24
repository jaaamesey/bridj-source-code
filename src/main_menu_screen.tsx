import timerSvg from "./assets/timer.svg";
import practiceSvg from "./assets/practice.svg";
import buildSvg from "./assets/build.svg";
import infiniteSvg from "./assets/infinite.svg";
import helpSvg from "./assets/help.svg";
import scoringSvg from "./assets/scoring.svg";
import scanSvg from "./assets/barcode_reader.svg";
import userSvg from "./assets/user.svg";
import mailSvg from "./assets/mail.svg";
import { BoardSnapshot } from "./common/board_snapshot";
import {
  MainScreenContent,
  MainScreenWrapper,
} from "./common/main_screen_wrapper";
import { ModalWrapper, ModalWrapperChildren } from "./common/modal_wrapper";
import {
  JSX,
  Show,
  createMemo,
  createResource,
  createSignal,
  onCleanup,
} from "solid-js";
import { readPersistentState } from "./puzzle_persistence";
import { getDailyPuzzleDate, getDayAndWeek, getPuzzle } from "./puzzle";
import { getScoringTiles, setupBoard } from "./game";
import { FireEffect } from "./fire_effect";
import { useNavigate } from "@solidjs/router";
import { TimeAttackModal } from "./modals/timed_launcher_modal";
import { PuzzleCreatorModal } from "./modals/puzzle_creator_modal";
import { TutorialModal } from "./modals/tutorial_modal";
import { ScoringModal } from "./modals/scoring_modal";
import { ReadLinkModal } from "./modals/read_link_modal";
import { getUser } from "./auth";
import selectableStyles from "./selectable.module.css";
import { discordIntegration } from "./discord_integration";

export function MainMenuScreen() {
  const [modal, _setModal] = createSignal<{
    modal: ModalWrapperChildren;
    scrollable: boolean;
  } | null>(null);
  const setModal = (modal: ModalWrapperChildren, scrollable: boolean = true) =>
    _setModal({ modal, scrollable });

  const navigate = useNavigate();

  function SmallPills() {
    const pills = [
      <SmallPill
        onClick={() =>
          setModal((p) => <TutorialModal close={p.close} maxUndos={8} />, false)
        }
        label="Tutorial"
        iconUrl={helpSvg}
      />,
      //<SmallPill label="bridj+"/>,
      <SmallPill
        onClick={() => setModal((p) => <ScoringModal close={p.close} />)}
        label="Scoring"
        iconUrl={scoringSvg}
      />,
      <SmallPill
        onClick={() => setModal(() => <ReadLinkModal />)}
        label="Scan link"
        iconUrl={scanSvg}
      />,
      <SmallPill
        onClick={() =>
          setModal(() => (
            <div
              class={selectableStyles.selectable}
              style={{ margin: "16px", "margin-top": "64px" }}
            >
              <p>
                Found a bug, have a suggestion, or just want to send us a
                message?
              </p>
              <p>
                Email us at <a href="mailto:mail@bridj.link">mail@bridj.link</a>
                !
              </p>
            </div>
          ))
        }
        label="Contact us"
        iconUrl={mailSvg}
      />,
    ];
    return (
      <>
        {pills}
        {pills.length % 2 === 0 ? undefined : (
          <div style={{ "flex-grow": 1, flex: "40%" }} />
        )}
      </>
    );
  }

  const navButtonStyle = {
    padding: "4px 8px",
    display: "flex",
    gap: "4px",
    color: "white",
  };

  const user = getUser();

  return (
    <MainScreenWrapper>
      <MainScreenContent containerClass={undefined}>
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            "flex-direction": "column",
            "justify-content": "space-between",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "52px",
              "background-color": "var(--bg-color-puzzle-panel)",
              display: "flex",
              "justify-content": "space-between",
              "align-items": "center",
            }}
          >
            <div />
            <div
              style={{
                "font-weight": "bold",
                "font-size": "1.2rem",
                "background-color": "#111111cc",
                padding: "2px 8px",
                "border-radius": "12px",
              }}
            >
              bridj.link
            </div>
            <div
              style={{
                display: "flex",
                "justify-content": "end",
                "font-family": "ui",
                width: 0,
                padding: "0 4px",
              }}
            >
              {user ? (
                <button
                  onClick={() => navigate("/logout")}
                  style={navButtonStyle}
                >
                  <img src={userSvg} />
                  <div>Log&nbspout</div>
                </button>
              ) : discordIntegration.enabled ? undefined : (
                <button
                  onClick={() => navigate("/login")}
                  style={navButtonStyle}
                >
                  <img src={userSvg} />
                  <div>Log&nbspin</div>
                </button>
              )}
            </div>
          </div>
          <div
            style={{
              height: "100%",
              display: "flex",
              "flex-direction": "column-reverse",
              "justify-content": "space-between",
              "max-width": "360px",
              "min-width": "340px",
              margin: "16px auto",
              "font-family": "ui",
              "font-weight": 600,
              "overflow-y": "auto",
              gap: "8px",
            }}
          >
            <div
              style={{
                display: "flex",
                "flex-direction": "column",
                "justify-content": "space-between",
              }}
            >
              <div
                style={{
                  "background-color": "#1B1B1B88",
                  "border-radius": "16px",
                  padding: "16px",
                  display: "flex",
                  gap: "16px",
                  "flex-direction": "row-reverse",
                  "flex-wrap": "wrap-reverse",
                }}
              >
                <DailyPill />
                <LargePill
                  temporarilyFree
                  iconUrl={timerSvg}
                  background="linear-gradient(3DEG, #fd7a7a, #e4dcbd)"
                  onClick={() => setModal(() => <TimeAttackModal />)}
                  label={
                    <div
                      style={{
                        "font-size": "2rem",
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          width: "100%",
                          height: "100%",
                          left: 0,
                          top: 0,
                          filter: "brightness(0.1)",
                          opacity: 0.5,
                        }}
                      >
                        <FireEffect pixelScale={25} getOffsetY={() => 0.2} />
                      </div>
                      <div style={{ "font-size": "45%" }}>Today's</div>
                      <div style={{ "margin-top": "-4px" }}>Blitz</div>
                    </div>
                  }
                />
                <LargePill
                  temporarilyFree
                  onClick={() => navigate("/infinite")}
                  background="rgb(184, 225, 255)"
                  iconUrl={infiniteSvg}
                  label="Infinite"
                />
                <LargePill
                  onClick={() => navigate("/practice")}
                  background="rgb(186, 255, 184)"
                  iconUrl={practiceSvg}
                  label="Practice"
                />
                <LargePill
                  temporarilyFree
                  onClick={() => setModal(() => <PuzzleCreatorModal />)}
                  background="rgb(253, 255, 184)"
                  iconUrl={buildSvg}
                  label="Puzzle Builder"
                />
              </div>
            </div>
            <div>
              <div
                style={{
                  "background-color": "#988FA522",
                  "border-radius": "16px",
                  padding: "16px",
                  display: "flex",
                  gap: "8px",
                  "flex-direction": "row",
                  "flex-wrap": "wrap",
                }}
              >
                <SmallPills />
              </div>
            </div>
          </div>
          <div
            style={{
              width: "100%",
              height: "48px",
              "background-color": "var(--bg-color-puzzle-panel)",
              display: "flex",
              "flex-direction": "column",
              "justify-content": "center",
              color: "#00000099",
            }}
          >
            by andrew serb & james karlsson
          </div>
        </div>
        <Show when={modal()}>
          {(modal) => (
            <ModalWrapper
              onClosed={() => _setModal(null)}
              scrollable={modal().scrollable}
            >
              {modal().modal}
            </ModalWrapper>
          )}
        </Show>
      </MainScreenContent>
    </MainScreenWrapper>
  );
}

function DailyPill() {
  const [puzzleDay, setPuzzleDay] = createSignal(getDayAndWeek().day);
  const interval = setInterval(() => setPuzzleDay(getDayAndWeek().day), 1000);
  onCleanup(() => clearInterval(interval));

  const [dailyPuzzle] = createResource(puzzleDay, (day: number) => {
    return getPuzzle(day);
  });
  const gameState = createMemo(() => {
    const p = dailyPuzzle();
    if (!p) {
      return;
    }
    const board =
      readPersistentState(p.id)?.gameState.board ??
      setupBoard(p.topWord, p.bottomWord);
    const scoringTiles = new Set(
      readPersistentState(p.id)?.gameState.derivedState.hasWon
        ? getScoringTiles(board)
        : undefined
    );
    return { board, scoringTiles, date: new Date() };
  });

  const navigate = useNavigate();

  return (
    <button
      style={{
        border: "none",
        padding: 0,
        "text-decoration": "none",
        width: "100%",
        height: "128px",
        background: "linear-gradient(-30deg,white,#ddd)",
        color: "black",
        "border-radius": "32px",
        display: "flex",
        "justify-content": "space-between",
        "align-items": "center",
      }}
      onClick={() => navigate("/today")}
    >
      <div
        style={{
          width: "50px",
          transform: "scale(0.45) translate(20%, 3%) rotate(-4deg)",
        }}
      >
        <Show when={!dailyPuzzle.loading && gameState()}>
          {(g) => (
            <BoardSnapshot
              board={g().board}
              scoringTiles={g().scoringTiles}
              showLetters={true}
            />
          )}
        </Show>
      </div>
      <div
        style={{
          "margin-right": "16px",
          "font-size": "1.7rem",
          "text-align": "end",
          display: "flex",
          "align-items": "center",
          gap: "16px",
        }}
      >
        <div>
          <div>Today's puzzle</div>
          <div style={{ "font-size": "0.9rem", "font-weight": "normal" }}>
            {getDailyPuzzleDate(puzzleDay()).toLocaleDateString(undefined, {
              dateStyle: "full",
            })}
          </div>
        </div>
        <div style={{ opacity: 0.5 }}>{">"}</div>
      </div>
    </button>
  );
}

function LargePill(props: {
  background: string;
  label: JSX.Element;
  iconUrl: string;
  temporarilyFree?: boolean;
  onClick: () => void;
}) {
  const user = getUser();
  return (
    <button
      onClick={() => props.onClick()}
      style={{
        border: "none",
        flex: "40%",
        "flex-grow": 1,
        height: "96px",
        background: props.background,
        color: "black",
        "border-radius": "32px",
        display: "flex",
        "justify-content": "start",
        gap: "8px",
        padding: "8px",
        "box-sizing": "border-box",
        "align-items": "center",
        "text-align": "start",
        "font-size": "1.5rem",
        "line-height": "1.75rem",
        "font-weight": 600,
        position: "relative",
      }}
    >
      <div
        style={{
          display: "contents",
          overflow: "hidden",
        }}
      >
        <img
          alt={props.label?.toString()}
          src={props.iconUrl}
          style={{ width: "32px", filter: "invert(1)" }}
        />
        <div style={{ "max-width": "100px" }}>{props.label}</div>
      </div>
      {props.temporarilyFree && !user ? (
        <div
          style={{
            position: "absolute",
            "background-color": "white",
            "font-size": "0.5rem",
            padding: "4px 8px",
            "line-height": "0.5rem",
            "border-radius": "16px",
            transform: "translate(4px,-270%) rotate(-3deg) scale(1.3)",
          }}
        >
          Free for a limited time!
        </div>
      ) : undefined}
    </button>
  );
}

function SmallPill(props: {
  label: JSX.Element;
  iconUrl: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={() => props.onClick()}
      style={{
        padding: "8px",
        gap: "6px",
        display: "flex",
        "align-items": "center",
        border: "none",
        flex: "40%",
        "flex-grow": 1,
        height: "32px",
        "background-color": "rgba(17, 17, 17, 0.8)",
        color: "white",
        "border-radius": "24px",
      }}
    >
      <img style={{ width: "24px" }} src={props.iconUrl} />
      <div>{props.label}</div>
    </button>
  );
}
