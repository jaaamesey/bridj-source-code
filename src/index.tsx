/* @refresh reload */
import "ios-vibrator-pro-max";
import { Portal, render } from "solid-js/web";
import { createPuzzleScreen } from "./puzzle_screen";
import {
  getDailyPuzzle,
  getDayAndWeek,
  getPuzzle,
  getPracticePuzzle,
  getTimedPuzzle,
  getTimedDay,
} from "./puzzle";
import { getUser } from "./auth";
import "./index.css";
import { A, Route, Router, useLocation, useParams } from "@solidjs/router";
import { JSX, Show, createMemo, createResource, createSignal } from "solid-js";
import { pullPersistentState, readPersistentState } from "./puzzle_persistence";
import { puzzleConfigs } from "./puzzle_modes";
import { LoginScreen } from "./login_screen";
import { LogoutScreen } from "./logout_screen";
import { RegisterScreen } from "./register_screen";
import { customDeserialization } from "./custom_puzzle";
import { isShittyEmbeddedIOSBrowser } from "./utils/is_ios";
import { SupportScreen } from "./support_screen";
import { PrivacyScreen } from "./privacy";
import { MainMenuScreen } from "./main_menu_screen";
import { RegisterWithKeyScreen } from "./register_with_key_screen";
import { discordIntegration } from "./discord_integration";

if (discordIntegration.enabled) {
  const customId =
    discordIntegration.customId && discordIntegration.customId !== "undefined"
      ? discordIntegration.customId
      : "";
  history.replaceState(undefined, "", customId);
  console.log({ customId });
}

const root = document.getElementById("root")!;
root.innerHTML = "";

if (location.pathname === "/CLEAR-ALL") {
  if (window.confirm("Are you sure you want to clear all saved data?")) {
    localStorage.clear();
  }
  location.assign("/");
} else {
  init();
}

const chicaneryModeKey = "__DEBUG-CHICANERY-MODE";
if (location.pathname === "/CHICANERY-MODE-ON") {
  localStorage.setItem(chicaneryModeKey, "true");
} else if (location.pathname === "/CHICANERY-MODE-OFF") {
  localStorage.removeItem(chicaneryModeKey);
}
const chicaneryModeEnabled = localStorage.getItem(chicaneryModeKey) === "true";

async function init() {
  try {
    function handlePathRedirect() {
      const path = location.pathname.endsWith("/")
        ? location.pathname
        : location.pathname + "/";
      const today = getDayAndWeek().day;
      if (path === `/archive/${today}/`) {
        return "/today" + location.hash;
      }
    }
    function handleHashRedirect() {
      const hash = location.hash;
      const hashId = hash.split("/")[0]?.substring(1);

      for (const config of Object.values(puzzleConfigs)) {
        const redirectedPathname = config.handleRedirectToPathname?.(hashId);
        if (redirectedPathname) {
          return redirectedPathname + hash;
        }
      }

      const hashDay = parseInt(hashId);

      if (isNaN(hashDay)) {
        return;
      }
      const today = getDayAndWeek().day;
      if (hashDay !== today) {
        const path = `/archive/${hashDay}/`;
        if (location.pathname === path) {
          return;
        }
        return path + (hash.includes("/") ? hash : "");
      }
      return;
    }
    const redirectUrl = handlePathRedirect() ?? handleHashRedirect();
    if (redirectUrl && location.pathname + location.hash !== redirectUrl) {
      root.innerHTML =
        '<div style="opacity: 0.1; padding-top: 16px">Redirecting...</div>';
      location.replace(redirectUrl);
      return;
    }

    addEventListener("hashchange", () => {
      const redirect = handleHashRedirect();
      if (redirect && location.pathname !== redirectUrl) {
        location.replace(redirect);
      }
    });

    // Use app loading screen still if still waiting on initial puzzle
    await getDailyPuzzle();
    render(Main, root);
    document.getElementById("loader")!.style.opacity = "0";
  } catch (e) {
    console.error(e);
    alert(
      'Something went wrong when loading today\'s puzzle. You can press "OK" to reload the page, or try again later.'
    );
    location.reload();
    throw e;
  }
}

function HomeScreen() {
  const hasWonAnyPuzzle =
    localStorage.getItem("has-won-any-puzzle") === "true" || !!getUser();
  const location = useLocation();
  return (
    <>
      {hasWonAnyPuzzle && !location.hash ? (
        <MainMenuScreen />
      ) : (
        <DailyPuzzleScreen />
      )}
    </>
  );
}

function Main() {
  const [iOSWeirdnessModalDismissed, setIOSWeirdnessModalDismissed] =
    createSignal(false);

  return (
    <>
      <Router>
        <Route path="/today" component={DailyPuzzleScreen} />
        <Route path="/menu" component={MainMenuScreen} />
        <Route path="/archive/:day" component={ArchivedPuzzleScreen} />
        <Route path="/retry/:day" component={RetryPuzzleScreen} />
        <Route path="/practice" component={PracticePuzzleScreen} />
        <Route path="/login" component={LoginScreen} />
        <Route path="/logout" component={LogoutScreen} />
        <Route path="/register" component={RegisterScreen} />
        <Route path="/redeem" component={RegisterWithKeyScreen} />
        <Route path="/support" component={SupportScreen} />
        <Route path="/privacy" component={PrivacyScreen} />
        <Route path="/infinite" component={InfiniteScreen} />
        <Route path="/blitz" component={TimeTrialScreen} />
        <Route path="/blitz/:id" component={TimeTrialScreen} />
        <Route path="/custom" component={CustomScreen} />
        <Route path="/" component={HomeScreen} />
        <Route path="*" component={RouteNotFoundScreen} />
      </Router>
      <Portal>
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            "background-color": "#ffffffdd",
            "backdrop-filter": "blur(8px)",
            color: "black",
            "font-family": "ui",
            "z-index": 999999,
            display:
              !iOSWeirdnessModalDismissed() && isShittyEmbeddedIOSBrowser()
                ? "flex"
                : "none",
            "flex-direction": "column",
            "justify-content": "end",
            "align-content": "center",
          }}
        >
          <div
            style={{
              margin: "24px",
              "text-align": "center",
              "padding-bottom": "16px",
              position: "relative",
            }}
          >
            <strong>
              It looks like you're in some kind of embedded browser.
            </strong>
            <br />
            <br />
            Link sharing and saving progress will work more reliably in Safari.
            <br />
            <br />
            <br />
            <span
              onClick={() => {
                location.assign(
                  "x-safari-https://bridj.link" +
                    location.pathname +
                    location.search +
                    location.hash
                );
              }}
              style={{
                "background-color": "white",
                "border-radius": "20px",
                padding: "16px 36px",
                "font-size": "20px",
                border: "solid #aaa 2px",
                "font-weight": "bold",
              }}
            >
              Continue in Safari
            </span>
            <br />
            <br />
            <div
              onClick={() => setIOSWeirdnessModalDismissed(true)}
              style={{
                "margin-top": "16px",
                "font-size": "12px",
                "font-weight": "bold",
                display: "inline-block",
                "text-align": "right",
                color: "#333",
                "text-decoration": "underline",
              }}
            >
              Continue in this browser anyway
            </div>
          </div>
        </div>
        <div
          class="viewportTooSmall"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            "background-color": "white",
            color: "black",
            "font-family": "ui",
            "z-index": 999999,
            display: discordIntegration.enabled ? "none" : undefined,
          }}
        >
          <div style={{ margin: "24px auto", "text-align": "center" }}>
            <strong>
              Please rotate your device or decrease your zoom level.
            </strong>
            <br />
            <br />
            This window is currently too small to fit everything on screen.
          </div>
        </div>
      </Portal>
    </>
  );
}

function DailyPuzzleScreen() {
  const day = () => getDayAndWeek().day;
  const [puzzleScreenRes] = createResource(day, (day) =>
    Promise.all([getPuzzle(day), pullPersistentState(day.toString())])
      .then(([p]) => createPuzzleScreen(p, puzzleConfigs.daily))
      .catch((e) => {
        console.error(e);
        return undefined;
      })
  );

  return (
    <Show
      when={puzzleScreenRes()}
      fallback={
        <InfoScreen>
          {puzzleScreenRes.loading ? (
            <span style={{ opacity: 0.3 }}>Fetching save data...</span>
          ) : (
            <>
              <div>
                Something went wrong when loading today's puzzle. You can press
                the button below to reload the page, or try again later.
              </div>
              <button
                onClick={() => location.reload()}
                style={{ color: "white" }}
              >
                Reload
              </button>
            </>
          )}
        </InfoScreen>
      }
    >
      {(P) => {
        const PuzzleScreen = P();
        return <PuzzleScreen />;
      }}
    </Show>
  );
}

function TimeTrialScreen() {
  const params: { id?: string } = useParams();
  const id = params.id ?? getTimedDay() + "b";
  const [puzzleScreenRes] = createResource(() =>
    Promise.all([getTimedPuzzle(parseInt(id)), pullPersistentState(id)])
      .then(([p]) => createPuzzleScreen(p, puzzleConfigs.timeTrial))
      .catch((e) => {
        console.error(e);
        return undefined;
      })
  );

  return (
    <Show
      when={puzzleScreenRes()}
      fallback={
        <InfoScreen>
          {puzzleScreenRes.loading ? (
            "Loading, please wait..."
          ) : (
            <>
              <div>
                Something went wrong when loading today's puzzle. You can press
                the button below to reload the page, or try again later.
              </div>
              <button
                onClick={() => location.reload()}
                style={{ color: "white" }}
              >
                Reload
              </button>
            </>
          )}
        </InfoScreen>
      }
    >
      {(P) => {
        const PuzzleScreen = P();
        return <PuzzleScreen />;
      }}
    </Show>
  );
}

function ArchivedPuzzleScreen() {
  const params: { day: string } = useParams();
  const day = () => parseInt(params.day);
  const [puzzleScreenRes] = createResource(day, (day) =>
    Promise.all([getPuzzle(day), pullPersistentState(day.toString())])
      .then(([p]) => createPuzzleScreen(p, puzzleConfigs.archive))
      .catch((e) => {
        console.error(e);
        return undefined;
      })
  );

  const today = getDayAndWeek().day;
  return (
    <Show
      when={day() < today}
      fallback={
        <InfoScreen>
          <div>Puzzle #{day()} is not available in the archive yet.</div>
          <button
            onClick={() => location.assign("/today")}
            style={{ color: "white" }}
          >
            Go to today's puzzle
          </button>
        </InfoScreen>
      }
    >
      <Show
        when={puzzleScreenRes()}
        fallback={
          <InfoScreen>
            {puzzleScreenRes.loading ? (
              "Loading, please wait..."
            ) : (
              <>
                <div>
                  Something went wrong when loading the requested puzzle. You
                  can press the button below to reload the page, or try again
                  later.
                </div>
                <button
                  onClick={() => location.reload()}
                  style={{ color: "white" }}
                >
                  Reload
                </button>
              </>
            )}
          </InfoScreen>
        }
      >
        {(P) => {
          const PuzzleScreen = P();
          return <PuzzleScreen />;
        }}
      </Show>
    </Show>
  );
}

function RetryPuzzleScreen() {
  const params: { day: string } = useParams();
  const day = () => parseInt(params.day);
  const [puzzleScreenRes] = createResource(day, (day) =>
    getPuzzle(day)
      .then((p) => createPuzzleScreen(p, puzzleConfigs.retry))
      .catch((e) => {
        console.error(e);
        return undefined;
      })
  );

  const today = getDayAndWeek().day;

  return (
    <Show
      when={
        readPersistentState(day().toString())?.gameState.derivedState.hasWon ||
        chicaneryModeEnabled
      }
      fallback={
        <InfoScreen>
          It looks like you haven't completed this puzzle yet.
          <br />
          <A href={day() === today ? "/today" : `/archive/${day()}`}>
            Click here to continue to the puzzle.
          </A>
        </InfoScreen>
      }
    >
      <Show
        when={puzzleScreenRes()}
        fallback={
          <InfoScreen>
            {puzzleScreenRes.loading ? (
              "Loading, please wait..."
            ) : (
              <>
                <div>
                  Something went wrong when loading the requested puzzle. You
                  can press the button below to reload the page, or try again
                  later.
                </div>
                <button
                  onClick={() => location.reload()}
                  style={{ color: "white" }}
                >
                  Reload
                </button>
              </>
            )}
          </InfoScreen>
        }
      >
        {(P) => {
          const PuzzleScreen = P();
          return <PuzzleScreen />;
        }}
      </Show>
    </Show>
  );
}

function InfiniteScreen() {
  const [puzzleScreenRes, { mutate, refetch }] = createResource(() =>
    import("./generate_random_puzzle")
      .then(({ createGenerator }) =>
        createGenerator().then(({ generateRandomPuzzle }) =>
          generateRandomPuzzle()
        )
      )
      .then((p) => createPuzzleScreen(p, puzzleConfigs.infinite))
      .catch((e) => {
        console.error(e);
        return undefined;
      })
  );

  //const navigate = useNavigate();

  return (
    <Show
      when={puzzleScreenRes()}
      fallback={
        <InfoScreen>
          {puzzleScreenRes.loading ? (
            <>
              <div>Generating puzzle, please wait...</div>
              {/*<div>
                  <button
                    onClick={() => navigate("/menu")}
                    style={{ color: "white" }}
                  >
                    Cancel
                  </button>
                </div>*/}
            </>
          ) : (
            <>
              <div>
                Something went wrong when loading this puzzle. You can press the
                button below to reload the page, or try again later.
              </div>
              <button
                onClick={() => location.reload()}
                style={{ color: "white" }}
              >
                Reload
              </button>
            </>
          )}
        </InfoScreen>
      }
    >
      {(P) => {
        const PuzzleScreen = P();
        return (
          <PuzzleScreen
            retry={() => {
              mutate(undefined);
              refetch();
            }}
          />
        );
      }}
    </Show>
  );
}

function PracticePuzzleScreen() {
  const puzzle = getPracticePuzzle();
  const PuzzleScreen = createPuzzleScreen(puzzle, puzzleConfigs.practice);
  return <PuzzleScreen />;
}

function CustomScreen() {
  const location = useLocation();
  const screen = createMemo(() => {
    try {
      const puzzle = customDeserialization(location.hash);
      console.log({ puzzle });
      const PuzzleScreen = createPuzzleScreen(puzzle, puzzleConfigs.custom);
      return <PuzzleScreen />;
    } catch (error) {
      console.error(error);
      return (
        <InfoScreen>
          <div>The custom puzzle link you entered seems to be broken.</div>
          <button
            onClick={() => window.location.assign("/menu")}
            style={{ color: "white" }}
          >
            Return to main menu
          </button>
        </InfoScreen>
      );
    }
  });
  return <>{screen()}</>;
}

const RouteNotFoundScreen = () => (
  <InfoScreen>
    <div>
      <h1>404 - Page not found</h1>
    </div>
    <button onClick={() => location.assign("/menu")} style={{ color: "white" }}>
      Return to main menu
    </button>
  </InfoScreen>
);

const InfoScreen = (props: { children: JSX.Element }) => (
  <div
    style={{
      height: "100vh",
      display: "flex",
      "flex-direction": "column",
      "justify-content": "center",
      "align-items": "center",
      gap: "16px",
      color: "white",
      "font-family": "ui, serif",
    }}
  >
    {props.children}
  </div>
);
