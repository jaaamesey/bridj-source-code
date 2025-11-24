import userSvg from "../assets/user.svg";
import todaySvg from "../assets/today.svg";
import tutorialSvg from "../assets/help.svg";
import scoringSvg from "../assets/scoring.svg";
import practiceSvg from "../assets/practice.svg";
import buildSvg from "../assets/build.svg";
import scanSvg from "../assets/barcode_reader.svg";
import backSvg from "../assets/back.svg";
import timerSvg from "../assets/timer.svg";
import homeSvg from "../assets/home.svg";
import { JSX, Match, Switch } from "solid-js";
import { A } from "@solidjs/router";
import { PuzzleConfig } from "../puzzle_modes";
import { Plus } from "../common/plus";
import { getUser } from "../auth";

export function MenuModal(props: {
  close: () => void;
  openTutorial: () => void;
  openScoring: () => void;
  openReadLink: () => void;
  openPuzzleCreator: () => void;
  openTimeAttack: () => void;
  config: PuzzleConfig;
}) {
  function MenuItem(
    itemProps:
      & { label: JSX.Element; icon: string; disabled?: boolean }
      & (
          | { onClick: () => void }
          | { href: string; openInNewTab?: boolean }
          | { disabled: true }
        ),
  ) {
    function WrappingTag(p: { children: JSX.Element }) {
      return (
        <Switch fallback={p.children}>
          <Match when={(() => ("href" in itemProps ? itemProps : null))()}>
            {(res) => (
              <A
                style={{ "text-decoration": "none", color: "inherit" }}
                href={res().href}
                target={res().openInNewTab ? "_blank" : undefined}
              >
                {p.children}
              </A>
            )}
          </Match>
        </Switch>
      );
    }

    const onClick = () => {
      if ("onClick" in itemProps) {
        itemProps.onClick();
      }
      props.close();
    };

    return (
      <li
        style={{
          opacity: itemProps.disabled ? 0.5 : 1,
          "pointer-events": itemProps.disabled ? "none" : undefined,
        }}
      >
        <WrappingTag>
          <UnstyledButton onClick={onClick} style={{ cursor: "pointer" }}>
            <div
              style={{
                position: "absolute",
                transform: "translate(-36px, 4px)",
              }}
            >
              <img src={itemProps.icon} style={{ height: "28px" }} />
            </div>
            {itemProps.label}
          </UnstyledButton>
        </WrappingTag>
      </li>
    );
  }

  const user = getUser();
  const hideBridjPlus = !user;

  return (
    <ul
      style={{
        display: "flex",
        "flex-direction": "column",
        "font-size": "32px",
        "justify-content": "center",
        "list-style-type": "none",
        height: "99%",
        margin: 0,
        gap: "8px",
      }}
    >
      <MenuItem
        label={
          <span>
            <span style={{ "font-family": "mono", "font-size": "24px" }}>
              bridj
              <Plus />
            </span>{" "}
            <span
              style={{
                "font-size": "20px",
                transform: "skew(-10deg)",
                display: "inline-block",
              }}
            >
              (
              {user
                ? <A href="/logout">Log out</A>
                : hideBridjPlus
                  ? <>Coming soon!</>
                  : (
                    <>
                      <A href="/login">log in</A> / <A href="/plus">sign up</A>
                    </>
                  )}
              )
            </span>
          </span>
        }
        icon={userSvg}
        // TODO: Go to bridj plus page once it exists
        onClick={() => {}}
        disabled={hideBridjPlus}
      />
      {props.config.isMainDailyPuzzle
        ? undefined
        : <MenuItem label="Today's puzzle" icon={todaySvg} href="/today" />}
      <MenuItem label="Main menu" icon={homeSvg} href="/menu" />
      <MenuItem
        label="Tutorial"
        icon={tutorialSvg}
        onClick={props.openTutorial}
      />
      <MenuItem label="Scan link" icon={scanSvg} onClick={props.openReadLink} />
      <MenuItem label="Scoring" icon={scoringSvg} onClick={props.openScoring} />
      {user
        ? (
          <MenuItem
            label="Puzzle builder"
            icon={buildSvg}
            onClick={props.openPuzzleCreator}
          />
        )
        : undefined}
      {user
        ? (
          <MenuItem
            label="Time attack"
            icon={timerSvg}
            onClick={props.openTimeAttack}
          />
        )
        : undefined}
      <MenuItem label="Practice" icon={practiceSvg} href="/practice" />
      <MenuItem label="Back" icon={backSvg} onClick={() => {}} />
    </ul>
  );
}

function UnstyledButton(
  props:
    & Omit<JSX.HTMLAttributes<HTMLButtonElement>, "style">
    & {
        style?: JSX.CSSProperties;
      },
) {
  return (
    <button
      {...props}
      style={{
        "background-color": "transparent",
        "border-width": 0,
        "font-family": "inherit",
        "font-size": "inherit",
        "font-style": "inherit",
        "font-weight": "inherit",
        "line-height": "inherit",
        outline: "none",
        color: "inherit",
        padding: 0,
        ...props.style,
      }}
    />
  );
}
