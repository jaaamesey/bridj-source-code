import "keen-slider/keen-slider.min.css";
import KeenSlider, { KeenSliderInstance } from "keen-slider";
import { For, JSX, createEffect, createSignal } from "solid-js";
import { assertExists } from "../utils/assert";

export function Slider(props: {
  children: JSX.Element[];
  targetSlideIdx: number;
  setSlideIdx: (n: number) => void;
  width?: "100%" | "auto";
  height?: "100%" | "auto";
}) {
  const [slider, setSlider] = createSignal<KeenSliderInstance | undefined>();
  const [isInAnimation, setInAnimation] = createSignal(false);

  createEffect(() => {
    if (
      !isInAnimation() &&
      slider()?.track.details.rel !== props.targetSlideIdx
    ) {
      slider()?.moveToIdx(props.targetSlideIdx);
    }
  });

  const getInternalSlideIdx = () => slider()?.track.details.rel;

  function WheelControls(slider: KeenSliderInstance) {
    let touchTimeout: ReturnType<typeof setTimeout>;
    let position = { x: 0, y: 0 };
    let wheelActive = false;

    function dispatch(e: WheelEvent, name: string) {
      position.x -= e.deltaX;
      position.y -= e.deltaY;
      slider.container.dispatchEvent(
        new CustomEvent(name, {
          detail: {
            x: position.x,
            y: position.y,
          },
        }),
      );
    }

    function wheelStart(e: WheelEvent) {
      position = {
        x: e.pageX,
        y: e.pageY,
      };
      dispatch(e, "ksDragStart");
    }

    function wheel(e: WheelEvent) {
      dispatch(e, "ksDrag");
    }

    function wheelEnd(e: WheelEvent) {
      dispatch(e, "ksDragEnd");
    }

    function eventWheel(e: WheelEvent) {
      if (e.deltaY === 0) {
        e.preventDefault();
      }
      if (!wheelActive) {
        wheelStart(e);
        wheelActive = true;
      }
      wheel(e);
      clearTimeout(touchTimeout);
      touchTimeout = setTimeout(() => {
        wheelActive = false;
        wheelEnd(e);
      }, 50);
    }

    slider.on("created", () => {
      slider.container.addEventListener("wheel", eventWheel, {
        passive: false,
      });
    });
  }

  return (
    <div
      class="keen-slider"
      ref={(el) => {
        setTimeout(() => {
          const slider = new KeenSlider(
            el,
            {
              loop: false,
              rubberband: false,
              vertical: false,
            },
            [WheelControls],
          );
          slider.on(
            "slideChanged",
            /* eslint-disable-next-line solid/reactivity */
            () => props.setSlideIdx(assertExists(getInternalSlideIdx())),
          );
          slider.on("dragStarted", () => setInAnimation(true));
          slider.on("dragEnded", () => setInAnimation(false));
          setSlider(slider);
        });
      }}
      style={{ width: props.width ?? "100%", height: props.height ?? "100%" }}
    >
      <For each={props.children}>
        {(child) => <div class="keen-slider__slide">{child}</div>}
      </For>
    </div>
  );
}
