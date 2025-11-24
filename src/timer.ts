import { createSignal, onCleanup } from "solid-js";

export function createTimer(
  enableMultiplier: boolean,
  startTimestampMs: () => number,
  endTimestampMs: () => number | undefined,
) {
  const time = 300000;
  const getTimeRemaining = () =>
    Math.max(
      time - ((endTimestampMs() ?? new Date().getTime()) - startTimestampMs()),
      0,
    );

  const [timeRemaining, setTimeRemaining] = createSignal(getTimeRemaining());

  const timer = setInterval(() => {
    setTimeRemaining(getTimeRemaining());
  }, 300);
  onCleanup(() => clearInterval(timer));

  function getSeconds() {
    const secondString = (Math.floor(timeRemaining() / 1000) % 60).toString();
    if (secondString.length < 2) {
      return "0" + secondString;
    }
    return secondString;
  }
  function getMinutes() {
    return Math.floor(timeRemaining() / 60000);
  }
  function getMultiplier() {
    if (!enableMultiplier) {
      return { mult: 1, color: "#000" };
    }
    if (timeRemaining() >= 60 * 1000 * 3) {
      return { mult: 1.5, color: "#58097d" };
    } else if (timeRemaining() >= 60 * 1000 * 2) {
      return { mult: 1.2, color: "#613f00" };
    } else if (timeRemaining() > 0) {
      return { mult: 1.0, color: "#6b0000" };
    }
    return { mult: 0.1, color: "#2c2c2c" };
  }
  return {
    getMinutes,
    getSeconds,
    getMultiplier,
    getPercentRemaining: () => getTimeRemaining() / time,
  };
}
