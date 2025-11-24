import {
  Accessor,
  JSX,
  Show,
  createSignal,
  onCleanup,
  onMount,
} from "solid-js";
import { Portal } from "solid-js/web";
import styles from "./modal_wrapper.module.css";

const fadeTimeSeconds = 0.7;

export type ModalWrapperChildren = (opts: {
  close: () => void;
  isShown: Accessor<boolean>;
}) => JSX.Element;

export function ModalWrapper(props: {
  onClosed: () => void;
  children: ModalWrapperChildren;
  scrollable?: boolean;
  slideInFrom?: "bottom" | "top";
  colorScheme?: "light" | "dark";
}) {
  const [isShown, setShown] = createSignal(false);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      scheduleClose();
    }
  }
  onMount(() =>
    setTimeout(() => {
      setShown(true);
      document.addEventListener("keydown", onKeyDown);
    }, 0),
  );

  let hasUnmounted = false;

  onCleanup(() => {
    document.removeEventListener("keydown", onKeyDown);
    hasUnmounted = true;
  });

  const scheduleClose = () => {
    setShown(false);
    setTimeout(() => {
      if (hasUnmounted) {
        return;
      }
      props.onClosed();
    }, fadeTimeSeconds * 1000);
  };

  const { scrollableRef, scrollableFaderClass } = createScrollDetector();

  return (
    <Portal>
      <div
        style={{
          position: "fixed",
          display: "flex",
          "flex-direction": "column",
          "justify-content": "center",
          top: 0,
          left: 0,
          height: "100%",
          width: "100vw",
          "background-color":
            props.colorScheme === "dark"
              ? "#000000dd"
              : "rgba(255, 255, 255, 0.9)",
          "-webkit-backdrop-filter": "blur(4px)",
          "backdrop-filter": "blur(4px)",
          opacity: isShown() ? 1 : 0,
          "pointer-events": isShown() ? undefined : "none",
          transition: `opacity ${fadeTimeSeconds}s`,
          "font-family": "ui, serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: "8px",
            top: "8px",
            opacity: 0.7,
            cursor: "pointer",
            "z-index": 1,
          }}
          onClick={scheduleClose}
        >
          <div
            style={{
              "background-color": "black",
              width: "40px",
              height: "40px",
              "border-radius": "100%",
              transform: "scale(0.75)",
            }}
          >
            <div
              style={{
                position: "absolute",
                "background-color": "white",
                "border-radius": "4px",
                transform: "translate(8px, 18px) rotate(45deg)",
                width: "24px",
                height: "4px",
              }}
            />
            <div
              style={{
                position: "absolute",
                "background-color": "white",
                "border-radius": "4px",
                transform: "translate(8px, 18px) rotate(-45deg)",
                width: "24px",
                height: "4px",
              }}
            />
          </div>
        </div>
        <div
          ref={scrollableRef}
          class={scrollableFaderClass()}
          style={{
            display: "flex",
            "flex-direction": "column",
            "align-items": "center",
            height: "100%",
            "max-height": "760px",
            /* Prevents scrolling from closing nav bar (somehow) */
            "margin-top": "-1px",
            color: props.colorScheme === "dark" ? "white" : "black",
            gap: "16px",
            transform: isShown()
              ? undefined
              : `translateY(${(props.slideInFrom === "top" ? -1 : 1) * 100}px)`,
            "overflow-y": props.scrollable ? "scroll" : "hidden",
          }}
        >
          {props.children({ close: scheduleClose, isShown })}
          <Show when={props.scrollable}>
            <div style={{ "min-height": "100px" }} />
          </Show>
        </div>
      </div>
    </Portal>
  );
}

function createScrollDetector() {
  const [getPos, setPos] = createSignal<"start" | "middle" | "end" | "all">(
    "start" as const,
  );
  const margin = 16;
  let ref: HTMLElement | undefined;
  const interval = setInterval(() => {
    if (!ref) return;
    setPos(
      (() => {
        if (Math.abs(ref.scrollHeight - ref.clientHeight) < margin) {
          return "all";
        }
        if (ref.scrollTop < margin) {
          return "start";
        }
        if (ref.offsetHeight + ref.scrollTop >= ref.scrollHeight - margin) {
          return "end";
        }
        return "middle";
      })(),
    );
  }, 200);
  onCleanup(() => clearInterval(interval));
  const scrollableFaderClass: Accessor<string> = () => {
    switch (getPos()) {
      case "start":
        return styles.scrollTop;
      case "end":
        return styles.scrollBottom;
      case "middle":
        return styles.scrollMiddle;
      case "all":
        return styles.scrollAll;
    }
  };
  return {
    scrollableRef: (el: HTMLElement) => {
      ref = el;
    },
    scrollableFaderClass,
  };
}
