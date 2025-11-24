import { For } from "solid-js";
import styles from "./tier_icon.module.css";

export function TierIcon(props: { tier: number }) {
  return (
    <div class={styles.container}>
      <For each={new Array(props.tier > 0 ? props.tier : 0).fill(0)}>
        {() => <div class={styles.item} />}
      </For>
    </div>
  );
}
