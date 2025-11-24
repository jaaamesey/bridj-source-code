import { Slider } from "../common/slider";
import Slide0_1 from "../assets/tutorial/0.svg?component-solid";
import Slide0_2 from "../assets/tutorial/0-2.svg?component-solid";
import slide1webm from "../assets/tutorial/1.webm";
import slide2webm from "../assets/tutorial/2.webm";
import slide3webm from "../assets/tutorial/3.webm";
import slide1mp4 from "../assets/tutorial/1.mp4";
import slide2mp4 from "../assets/tutorial/2.mp4";
import slide3mp4 from "../assets/tutorial/3.mp4";
import { For, JSX, createMemo, createSignal, onCleanup } from "solid-js";
import { mutatedCopy } from "../utils/immutable";

const slideScrollableAreaId = (idx: number) =>
  `-tutorial-slide-${idx}-scrollable-area`;

export function TutorialModal(props: { maxUndos: number; close: () => void }) {
  const [targetSlideIdx, setTargetSlideIdx] = createSignal(0);
  const [reportedSlideIdx, setReportedSlideIdx] = createSignal(0);

  const [scrollPositions, _setScrollPositions] = createSignal<
    ("end" | "elsewhere")[]
  >([]);

  const slides = [
    <>
      <div
        style={{
          display: "flex",
          "flex-direction": "column",
          "align-items": "center",
          opacity: 0.9,
        }}
      >
        <Slide0_1 style={{ height: "260px", width: "100%" }} />
        <Slide0_2
          style={{ height: "50px", width: "100%", "padding-top": "8px" }}
        />
      </div>
      <div
        style={{
          display: "flex",
          "flex-direction": "column",
          "align-items": "center",
          "text-align": "center",
          "font-size": "18px",
        }}
      >
        <h4 style={{ "margin-top": "28px", "margin-bottom": "8px" }}>
          Connect the top word to the bottom word.
        </h4>
        <p style={{ width: "320px" }}>
          Build a 'bridj' out of <strong>your own words</strong>, using the
          tiles provided.
        </p>
      </div>
    </>,
    <>
      <Video
        webm={slide1webm}
        mp4={slide1mp4}
        videoTransform="translateY(-16px)"
      />
      <h4>Tiles must be placed according to the following rules:</h4>
      <ul>
        <li>
          Tiles can only be placed{" "}
          <strong>next to tiles that are already connected</strong> to the
          starting word.
        </li>
        <li>
          All tile sequences <strong>must form words</strong>, from both{" "}
          <strong>top to bottom</strong> and <strong>left to right</strong>.
        </li>
        <li>
          Words must be <strong>at least three letters long</strong>, and must
          not be proper nouns (e.g. country names).
        </li>
      </ul>
    </>,
    <>
      <Video webm={slide2webm} mp4={slide2mp4} />
      <h4>You'll receive new tiles upon forming a word.</h4>
      <p>
        New tiles will <strong>not be provided</strong> if{" "}
        <strong>any sequence of tiles</strong> on the board{" "}
        <strong>does not yet form a word</strong>.
      </p>
      <p>
        If you've hit a dead end, you can use the <strong>"undo" button</strong>{" "}
        in the <strong>top left</strong> to go back up to{" "}
        <strong>{props.maxUndos}</strong> moves at a time.
      </p>
    </>,
    <>
      <Video webm={slide3webm} mp4={slide3mp4} />
      <h4>If you're feeling stuck, you can place a “Wild Tile."</h4>
      <ul>
        <li>Wild Tiles can represent any single letter.</li>
        <li>You can access them from the top right corner of the screen.</li>
      </ul>
      <p>
        You can access this guide at any time using the{" "}
        <strong>question mark button up top.</strong> Good luck!
      </p>
    </>,
  ].map((e, i) => (
    <Slide
      idx={i}
      reportScrollPosition={(idx, p) => {
        if (scrollPositions()[idx] === p) {
          return;
        }
        _setScrollPositions((arr) => mutatedCopy(arr, (cp) => (cp[idx] = p)));
      }}
    >
      {e}
    </Slide>
  ));

  const onLastSlide = () => reportedSlideIdx() >= slides.length - 1;

  const rightButtonState: () => {
    type?: "primary";
    text: string;
    onClick: () => void;
  } = createMemo(() => {
    if (scrollPositions()[reportedSlideIdx()] === "elsewhere") {
      return {
        text: "Scroll down ↓",
        onClick: () => {
          const el = document.getElementById(
            slideScrollableAreaId(reportedSlideIdx()),
          )!;
          el.scroll({ top: el.scrollTop + 300, behavior: "smooth" });
        },
      };
    }
    if (onLastSlide()) {
      return {
        type: "primary",
        text: "Play",
        onClick: () => props.close(),
      } as const;
    }
    return {
      text: "Next   >",
      onClick: () =>
        setTargetSlideIdx((n) => Math.min(slides.length - 1, n + 1)),
    } as const;
  });

  return (
    <div
      style={{
        display: "flex",
        "flex-direction": "column",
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
        style={{ "text-align": "center", margin: "16px", "margin-bottom": 0 }}
      >
        How to play
      </h2>
      <div style={{ "flex-basis": "100%", "min-height": "0" }}>
        <Slider
          targetSlideIdx={targetSlideIdx()}
          setSlideIdx={(i) => {
            setReportedSlideIdx(i);
            setTargetSlideIdx(i);
          }}
        >
          {slides}
        </Slider>
      </div>
      <div
        style={{
          display: "flex",
          gap: "6px",
          "justify-content": "center",
          padding: "16px",
        }}
      >
        <For each={slides}>
          {(_, i) => (
            <div
              style={{
                "background-color":
                  i() === reportedSlideIdx() ? "#333" : "#aaa",
                height: "8px",
                width: "8px",
                "border-radius": "100%",
                transition: "background-color 0.25s",
              }}
              onClick={() => setTargetSlideIdx(i())}
            />
          )}
        </For>
      </div>
      <div
        style={{
          display: "flex",
          "justify-content": "space-between",
          "align-items": "center",
          padding: "0 16px",
          "padding-bottom": "16px",
          gap: "32px",
        }}
      >
        <Button
          disabled={reportedSlideIdx() <= 0}
          onClick={() => setTargetSlideIdx((n) => Math.max(0, n - 1))}
        >
          {"<"}&nbsp;&nbsp;&nbsp;Back
        </Button>

        <Button
          type={rightButtonState().type}
          onClick={rightButtonState().onClick}
        >
          {rightButtonState().text}
        </Button>
      </div>
    </div>
  );
}

function Slide(props: {
  children: JSX.Element;
  idx: number;
  reportScrollPosition: (i: number, p: "end" | "elsewhere") => void;
}) {
  // TODO: Only run scroll interval for active slide - this wouldn't be performant if we had a lot of slides
  let scrollInterval: ReturnType<typeof setInterval> | undefined;
  onCleanup(() => clearInterval(scrollInterval));
  return (
    <div
      ref={(el) => {
        scrollInterval = setInterval(
          () =>
            props.reportScrollPosition(
              props.idx,
              Math.abs(el.scrollHeight - el.scrollTop - el.clientHeight) < 4
                ? "end"
                : "elsewhere",
            ),
          200,
        );
      }}
      id={slideScrollableAreaId(props.idx)}
      style={{
        height: "100%",
        "overflow-y": "auto",
        padding: "16px",
      }}
    >
      {props.children}
    </div>
  );
}

function Button(props: {
  type?: "primary" | "secondary";
  disabled?: boolean;
  onClick: () => void;
  children: JSX.Element;
}) {
  return (
    <button
      disabled={props.disabled}
      onClick={() => props.onClick()}
      style={{
        color: props.type === "primary" ? "white" : "black",
        "background-color":
          props.type === "primary" ? "rgb(78 78 104)" : "#ddd",
        border: "solid #aaa 2px",
        width: "100%",
        transition: "background-color 0.25s, color 0.25s, opacity 0.25s",
      }}
    >
      <div style={{ transform: "translateY(-1px)" }}>{props.children}</div>
    </button>
  );
}

function Video(props: { webm: string; mp4: string; videoTransform?: string }) {
  const [isLoaded, setLoaded] = createSignal(false);

  const height = "280px";

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        "justify-content": "center",
        overflow: "hidden",
      }}
    >
      <div style={{ "border-radius": "8px", overflow: "hidden", height }}>
        <video
          ref={(el) =>
            setTimeout(() => {
              new IntersectionObserver(function (entries) {
                if (entries.some((e) => e.isIntersecting)) {
                  el.currentTime = 0;
                  el.play();
                } else {
                  el.pause();
                }
              }).observe(el);
            }, 10)
          }
          onCanPlay={() => setLoaded(true)}
          style={{
            height,
            opacity: isLoaded() ? 1 : 0,
            transition: "opacity 1s",
            transform: props.videoTransform,
            "border-radius": "8px",
          }}
          loop
          autoplay
          muted
          playsinline
          controls={false}
          {...{ disablePictureInPicture: true }}
        >
          <source src={props.webm} type="video/webm" />
          <source src={props.mp4} type="video/mp4" />
        </video>
      </div>
    </div>
  );
}
