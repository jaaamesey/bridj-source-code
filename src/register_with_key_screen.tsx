import { JSX, createSignal, onMount } from "solid-js";
import { login } from "./auth";
import { Plus } from "./common/plus";

export function RegisterWithKeyScreen() {
  const [name, setName] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [key, setKey] = createSignal(
    new URLSearchParams(location.search).get("key") || "",
  );

  const [subscreen, setSubscreen] = createSignal(<UserInfoSubscreen />);

  function UserInfoSubscreen() {
    return (
      <>
        <TextField label="Name" value={name()} onInput={setName} />
        <TextField label="Email" value={email()} onInput={setEmail} />
        <TextField label="Activation Key" value={key()} onInput={setKey} />
        <div
          style={{
            "margin-top": "16px",
            display: "flex",
            "justify-content": "stretch",
          }}
        >
          <button
            disabled={!name() || !email().includes("@") || !key()}
            onClick={() => setSubscreen(createConfirmationSubscreen())}
            style={{
              color: "white",
              "background-color": "#334e64",
              border: "#3f678a solid 2px",
              "font-weight": "bold",
              "font-size": "1.1rem",
              width: "100%",
            }}
          >
            Next
          </button>
        </div>
      </>
    );
  }

  const createConfirmationSubscreen = () => () => {
    onMount(() =>
      fetch("https://bridj.link/api/send_verify_free_plus_registration_code", {
        body: JSON.stringify({ email: email().trim(), key: key().trim() }),
        method: "POST",
      })
        .then(async (r) => {
          const res = await r.json();
          if ("error" in res) {
            setSubscreen(createErrorSubscreen({ message: res.error }));
          }
        })
        .catch((e) => {
          setSubscreen(createErrorSubscreen({}));
          throw e;
        }),
    );

    const [code, setCode] = createSignal("");

    return (
      <>
        <BackButton
          onClick={() => setSubscreen(<UserInfoSubscreen />)}
          text="< Cancel"
        />
        <h3>Almost there!</h3>
        <div>
          A verification code will be sent to "{email()}" shortly. Please enter
          that code here to complete registration:
        </div>
        <input
          style={{
            width: "200px",
            "font-size": "24px",
            "align-self": "center",
            "text-align": "center",
            margin: "16px",
            "font-family": "mono",
          }}
          value={code()}
          onInput={(e) => setCode(e.target.value)}
        />
        <button
          disabled={!code().length}
          style={{
            color: "white",
            "background-color": "#334e64",
            border: "#3f678a solid 2px",
            "font-weight": "bold",
            "font-size": "1.1rem",
            width: "fit-content",
            "align-self": "center",
          }}
          onClick={() =>
            setSubscreen(
              createProcessingSubscreen({
                code: code(),
              }),
            )
          }
        >
          Confirm registration
        </button>
      </>
    );
  };

  const createProcessingSubscreen =
    ({ code }: { code: string }) =>
    () => {
      onMount(() =>
        fetch("https://bridj.link/api/finalize_free_plus_order", {
          body: JSON.stringify({
            email: email().trim(),
            key: key().trim(),
            name: name().trim(),
            code: code.trim(),
          }),
          method: "POST",
        })
          .then(async (res) => {
            if (!res.ok) {
              throw new Error("An unknown error occurred");
            }
            const body = await res.json();
            if (body.error) {
              setSubscreen(
                createErrorSubscreen({
                  message: body.message || "An unknown error occurred",
                  backSubscreen:
                    body.error === "INCORRECT_CODE"
                      ? <>{createConfirmationSubscreen()}</>
                      : body.error === "UNFULFILLED"
                        ? "disabled"
                        : undefined,
                }),
              );
              return;
            }
            login({ userId: body.userId, usedEmail: body.email });
          })
          .catch((e) => {
            setSubscreen(
              createErrorSubscreen({
                message:
                  "An error occurred whilst trying to redeem this key. Please try again later or contact mail@bridj.link for help.",
              }),
            );
            throw e;
          }),
      );

      return (
        <>
          <h3>Processing registration...</h3>
        </>
      );
    };

  const createErrorSubscreen =
    (opts: { message?: string; backSubscreen?: JSX.Element | "disabled" }) =>
    () => (
      <>
        <BackButton onClick={() => setSubscreen(<UserInfoSubscreen />)} />
        <div>
          {opts.message ||
            "An unknown error occurred. Please try again, or contact mail@bridj.link for help."}
        </div>
        {opts.backSubscreen === "disabled"
          ? undefined
          : (
            <button
              style={{ color: "white" }}
              onClick={() => {
                if (opts.backSubscreen) {
                  setSubscreen(opts.backSubscreen);
                } else {
                  location.reload();
                }
              }}
            >
              Try again
            </button>
          )}
      </>
    );

  return (
    <div
      style={{
        display: "flex",
        "justify-content": "start",
        "align-items": "center",
        height: "100%",
        "font-family": "ui",
        "flex-direction": "column",
        "padding-top": "120px",
        background: "linear-gradient(-45deg, #59532a, transparent)",
        position: "relative",
      }}
    >
      <h3 style={{ "text-shadow": "0px 0px 10px #ffffff77" }}>
        Redeem an activation key for bridj
        <Plus />
      </h3>
      <div
        style={{
          display: "flex",
          "flex-direction": "column",
          gap: "8px",
          "max-width": "400px",
        }}
      >
        {subscreen()}
      </div>
    </div>
  );
}

function TextField(props: {
  label: string;
  value: string;
  onInput: (value: string) => void;
}) {
  return (
    <label style={{ "text-align": "start" }}>
      <div>{props.label}</div>
      <input
        style={{
          "flex-basis": "100%",
          "font-size": "0.7rem",
          "border-radius": "8px",
          padding: "8px",
          "font-family": "mono",
          width: "280px",
        }}
        value={props.value}
        onInput={(e) => props.onInput(e.target.value)}
      />
    </label>
  );
}

function BackButton(props: { onClick: () => void; text?: string }) {
  return (
    <button
      style={{
        position: "absolute",
        top: "16px",
        left: "16px",
        "font-size": "12px",
        color: "#eee",
        "background-color": "#222",
      }}
      onClick={() => props.onClick()}
    >
      {props.text ?? "< Back"}
    </button>
  );
}
