import { For } from "solid-js";
import { singleTilesByTier, tierScores } from "../scoring";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function ScoringModal(_props: { close: () => void }) {
  return (
    <div style={{ padding: "16px" }}>
      <div
        style={{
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
          style={{
            "text-align": "center",
            margin: "16px",
            "margin-bottom": "20px",
          }}
        >
          Scoring
        </h2>
        <strong>To maximise your score:</strong>
        <ol>
          <li>
            <strong>Avoid branching paths</strong>.
          </li>
          <li>
            Use as many <strong>high-scoring tiles</strong> as possible in your
            "bridj".
          </li>
          <li>
            Avoid using <strong>Wild Tiles.</strong>
          </li>
        </ol>
        <p>
          Score is calculated by multiplying your{" "}
          <strong style={{ color: "green" }}>bridj score</strong> by the number
          of <strong style={{ color: "#333" }}>tiles remaining</strong> in your
          hand.
        </p>
        <p>
          Your "bridj" (marked <strong style={{ color: "green" }}>green</strong>{" "}
          upon completion) is the shortest path between the top and bottom
          words. These tiles will be counted towards your{" "}
          <strong style={{ color: "green" }}>bridj score</strong>.{" "}
          <strong>Any tiles that remain white will be ignored.</strong>
        </p>
        <p>
          Each tile sits within one of the following{" "}
          <strong>scoring tiers</strong>:
        </p>
        <ul
          style={{ display: "flex", "flex-direction": "column", gap: "12px" }}
        >
          <li>
            <strong>Tier 1:</strong> Common letters (
            <strong>{tierScores[1]}</strong> points each)
            <SingleTilesInTier tier={1} />
          </li>
          <li>
            <strong>Tier 2:</strong> Less common letters (
            <strong>{tierScores[2]}</strong> points each)
            <br />
            <SingleTilesInTier tier={2} />
          </li>
          <li>
            <strong>Tier 3:</strong> Rare letters (
            <strong>{tierScores[3]}</strong> points each)
            <br />
            <SingleTilesInTier tier={3} />
          </li>
          <li>
            <strong>Tier 4:</strong> Double tiles (
            <strong>{tierScores[4]}</strong> points each)
            <br />
            e.g. &nbsp;
            <span style={{ display: "inline-flex", gap: "2px" }}>
              <TileIcon label="BR" />
              <TileIcon label="AW" />
              <TileIcon label="CK" />
              <TileIcon label="OP" />
            </span>
          </li>
        </ul>
        <p>
          <strong>Wild Tiles</strong> ( <TileIcon label="*" /> ) will subtract{" "}
          <strong>{-tierScores[-1]}</strong> points each from your{" "}
          <strong style={{ color: "green" }}>bridj score</strong>{" "}
          <strong>regardless of where they are on the board</strong>.
        </p>
        <p>
          Solutions using only <strong>three words</strong>,{" "}
          <strong>two columns</strong>, or <strong>one word</strong> will have a{" "}
          <strong style={{ color: "darkred" }}>bonus multiplier</strong> applied
          to the final score. This will only be applied if all tiles used end up
          turning <strong style={{ color: "green" }}>green</strong>.
        </p>
      </div>
    </div>
  );
}

function SingleTilesInTier(props: { tier: number }) {
  return (
    <div style={{ display: "flex", gap: "2px" }}>
      <For each={singleTilesByTier[props.tier]}>
        {(t) => <TileIcon label={t} />}
      </For>
    </div>
  );
}

function TileIcon(props: { label: string }) {
  return (
    <span
      style={{
        "font-family": "mono",
        "background-color": props.label === "*" ? "#dddd00" : "#005500",
        opacity: 0.75,
        width: "20px",
        height: "20px",
        color: props.label === "*" ? "black" : "white",
        "border-radius": "4px",
        display: "inline-flex",
        "align-items": "center",
        "justify-content": "center",
        "font-weight": 600,
      }}
    >
      <div
        style={
          props.label.length === 2 ? { transform: "scaleX(0.75)" } : undefined
        }
      >
        {props.label.toUpperCase()}
      </div>
    </span>
  );
}
