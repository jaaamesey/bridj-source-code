import { JSX, createSignal } from "solid-js";
import styles from "./main_screen_wrapper.module.css";

export function MainScreenWrapper(props: { children: JSX.Element }) {
  const _isTallViewport = () => window.innerHeight >= 860;
  const [isTallViewport, _setTallViewport] = createSignal(_isTallViewport());
  window.addEventListener("resize", () => _setTallViewport(_isTallViewport));
  return (
    <div
      classList={{ [styles.tallViewport]: isTallViewport() }}
      style={{
        height: "100%",
        display: "flex",
        "flex-direction": "column",
        "justify-content": "center",
        "align-items": "center",
      }}
    >
      {props.children}
    </div>
  );
}

export function MainScreenContent(props: {
  children: JSX.Element;
  containerClass: string | undefined;
}) {
  return (
    <div
      classList={{
        [styles.container]: true,
        ...(props.containerClass ? { [props.containerClass]: true } : {}),
      }}
    >
      {props.children}
    </div>
  );
}
