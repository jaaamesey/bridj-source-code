import { useNavigate } from "@solidjs/router";
import { FireEffect } from "../fire_effect";

export function TimeAttackModal() {
  const navigate = useNavigate();
  return (
    <div
      style={{
        display: "flex",
        "flex-direction": "column",
        "align-items": "center",
        gap: "4px",
        "max-width": "400px",
        height: "100%",
      }}
    >
      <h2
        style={{
          "text-align": "center",
        }}
      >
        Blitz
      </h2>
      <p style={{ margin: "16px" }}>
        In Blitz puzzles, the{" "}
        <span style={{ "font-weight": "bold" }}>
          amount of time you take to complete a puzzle
        </span>{" "}
        will influence your final score.
      </p>
      <p style={{ margin: "16px" }}>
        <span style={{ "font-weight": "bold" }}>
          All tiles are also revealed ahead of time
        </span>
        , and you have{" "}
        <span style={{ "font-weight": "bold" }}>unlimited undos</span>.
      </p>
      <p style={{ margin: "16px" }}>
        <span style={{ "font-weight": "bold" }}>
          The timer cannot be paused.
        </span>{" "}
        Blitz puzzles must be completed within a single sitting, so make sure
        you have a few minutes of uninterrupted time to spare.
      </p>
      <div style={{ "flex-basis": "100%" }} />
      <button
        onClick={() => navigate("/blitz")}
        style={{
          color: "white",
          "text-decoration": "none",
          padding: "16px 24px",
          "background-color": "rgb(111, 18, 9)",
          "border-radius": "16px",
          "font-size": "1.4rem",
          width: "250px",
          position: "relative",
          "font-weight": 700,
        }}
      >
        <div
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            left: 0,
            top: 0,
            opacity: 0.5,
          }}
        >
          <FireEffect pixelScale={25} getOffsetY={() => 0} />
        </div>
        Start today's
        <br />
        Blitz puzzle
      </button>
    </div>
  );
}
