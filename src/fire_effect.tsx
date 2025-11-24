import frag from "./fire_effect_frag.glsl?raw";
import FragmentCanvas from "fragment-canvas";

export function FireEffect(props: {
  pixelScale: number;
  getOffsetY: () => number;
}) {
  return (
    <canvas
      ref={(el) => {
        new FragmentCanvas(el, {
          fragmentShader: frag,
          uniforms: {
            offset_y: (gl, location) =>
              gl.uniform1f(location, props.getOffsetY()),
          },
        });
      }}
      width={props.pixelScale * 2}
      height={props.pixelScale * 3}
      style={{
        height: "100%",
        width: "100%",
      }}
    />
  );
}
