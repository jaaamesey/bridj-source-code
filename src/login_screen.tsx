import { A, useNavigate } from "@solidjs/router";
import { JSXElement, createEffect, createSignal } from "solid-js";
import { login } from "./auth";
import { Plus } from "./common/plus";

export function LoginScreen() {
  const [email, setEmail] = createSignal("");
  const [subscreen, setSubscreen] = createSignal<"send-code" | "login">();

  function SendLoginCodeScreen() {
    return (
      <>
        <div style={{ display: "flex", gap: "12px", "align-items": "center" }}>
          <div style={{ "font-weight": "bold", "font-size": "1.2rem" }}>
            Email
          </div>
          <input
            style={{
              "flex-basis": "100%",
              "font-size": "1.2rem",
              "border-radius": "8px",
              padding: "8px",
            }}
            type="email"
            value={email()}
            onInput={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <button
            disabled={!email().includes("@")}
            onClick={() => setSubscreen("login")}
            style={{
              color: "white",
              "background-color": "#334e64",
              border: "#3f678a solid 2px",
              "font-weight": "bold",
              "font-size": "1.1rem",
            }}
          >
            Send login code
          </button>
        </div>
      </>
    );
  }

  function LoginWithCodeScreen(props: { email: string }) {
    const [code, setCode] = createSignal("");
    const [error, setError] = createSignal<
      "sending-code-failed" | "invalid-code" | "login-failed"
    >();

    createEffect(() =>
      fetch("https://bridj.link/api/send_login_code", {
        body: JSON.stringify({ email: props.email }),
        method: "POST",
      })
        .then((r) => {
          if (!r.ok) {
            throw new Error(r.statusText);
          }
        })
        .catch((e) => {
          setError("sending-code-failed");
          throw e;
        }),
    );

    const errorMessage = () => {
      switch (error()) {
        case "sending-code-failed":
          return (
            <p>
              An error occurred when trying to send the login code to{" "}
              <strong>{props.email}</strong>. Click{" "}
              <a onClick={() => location.reload()}>here</a> to retry.
            </p>
          );
        case "invalid-code":
          return (
            <p>
              The provided code is invalid or has expired. Click{" "}
              <a onClick={() => setSubscreen("send-code")}>here</a> to retry.
            </p>
          );
        case "login-failed":
          return (
            <p>
              An error occurred when trying to log in. Click{" "}
              <a onClick={() => location.reload()}>here</a> to retry.
            </p>
          );
        default:
          return null;
      }
    };

    const [tryingLogin, setTryingLogin] = createSignal(false);

    return (
      <>
        {errorMessage()
          ? (
            <>
              {errorMessage()}
              <p>
                If this issue persists, contact <MailLink />.
              </p>
            </>
          )
          : (
            <>
              <p>
                A login code will be sent to "<strong>{props.email}</strong>" if
                it is associated with a bridj+ membership.
              </p>
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  "align-items": "center",
                  "flex-direction": "column",
                }}
              >
                <div style={{ "font-weight": "bold", "font-size": "1.2rem" }}>
                  Paste your code here:
                </div>
                <input
                  style={{
                    "flex-basis": "100%",
                    "font-size": "1.2rem",
                    "border-radius": "8px",
                    padding: "8px",
                    "text-align": "center",
                    "font-family": "mono",
                  }}
                  type="email"
                  value={code()}
                  onInput={(e) => setCode(e.target.value)}
                />
              </div>
              <div>
                <button
                  disabled={code().length < 1 || tryingLogin()}
                  style={{
                    color: "white",
                    "background-color": "#334e64",
                    border: "#3f678a solid 2px",
                    "font-weight": "bold",
                    "font-size": "1.1rem",
                  }}
                  onClick={() => {
                    class InvalidCodeError extends Error {}
                    const usedEmail = email();

                    fetch("https://bridj.link/api/login", {
                      method: "POST",
                      body: JSON.stringify({
                        email: usedEmail,
                        password: code(),
                      }),
                    })
                      .then(async (r) => {
                        if (!r.ok) {
                          if ([401, 402, 403].includes(r.status)) {
                            throw new InvalidCodeError();
                          }
                          throw new Error("Login failed");
                        }
                        const { userId } = (await r.json()) || {};
                        if (typeof userId !== "number") {
                          throw new Error("Failed to parse");
                        }
                        login({ userId, usedEmail });
                      })
                      .catch((e) => {
                        setError(
                          e instanceof InvalidCodeError
                            ? "invalid-code"
                            : "login-failed",
                        );
                        throw e;
                      })
                      .finally(() => setTryingLogin(false));

                    setTryingLogin(true);
                  }}
                >
                  {tryingLogin() ? "Logging in..." : "Log in"}
                </button>
              </div>
              <ul
                style={{
                  "font-size": "0.8rem",
                  "text-align": "start",
                  display: "flex",
                  gap: "16px",
                  "flex-direction": "column",
                }}
              >
                <li>
                  This login code will expire after 10 minutes. It may take up
                  to 60 seconds for it to appear in your inbox.
                </li>
                <li>
                  Having issues? Click{" "}
                  <a onClick={() => location.reload()}>here</a> to try sending a
                  new code, or contact <MailLink />.
                </li>
              </ul>
            </>
          )}
      </>
    );
  }

  const navigate = useNavigate();

  return (
    <Screen
      backBehaviour={
        subscreen() === "login"
          ? { label: "< Back", onClick: () => setSubscreen("send-code") }
          : {
              label: (
                <span style={{ "font-family": "mono", "font-size": "0.7rem" }}>
                  bridj.link
                </span>
              ),

              onClick: () => navigate("/"),
            }
      }
    >
      <>
        {subscreen() === "login"
          ? <LoginWithCodeScreen email={email()} />
          : <SendLoginCodeScreen />}{" "}
        <div>
          Don't have a bridj+ membership?
          <br />
          {/* TODO: Link to dedicated explainer page once available*/}
          Sign up <A href="/register">here</A> for new game modes, cloud saves
          between devices, and more! It's only $4.99 a year!
        </div>
      </>
    </Screen>
  );
}

function Screen(props: {
  children: JSXElement;
  backBehaviour: { label: JSXElement; onClick: () => void };
}) {
  return (
    <div
      style={{
        display: "flex",
        "flex-direction": "column",
        "justify-content": "center",
        "align-items": "center",
        height: "100%",
      }}
    >
      <div
        style={{
          "font-family": "ui",
          height: "auto",
          width: "100%",
          "max-width": "320px",
          display: "flex",
          "flex-direction": "column",
          "justify-content": "center",
          "align-items": "center",
          gap: "20px",
          "background-color": "#00000055",
          "box-shadow": "#ddddff11 0 0 100px",
          padding: "32px",
          "border-radius": "32px",
          position: "relative",
        }}
      >
        <div>
          <button
            style={{
              color: "white",
              position: "absolute",
              left: "16px",
              top: "16px",
              "font-size": "0.8rem",
              "background-color": "#00000033",
            }}
            onClick={() => props.backBehaviour.onClick()}
          >
            {props.backBehaviour.label}
          </button>
        </div>
        <h2 style={{ margin: 0 }}>
          {/* TODO: Make this a link to plus page again */}
          <span>
            Log in with{" "}
            <span
              style={{
                "text-decoration": "none",
                color: "white",
                "font-weight": 700,
              }}
            >
              <span
                style={{
                  "font-family": "mono",
                  "background-color": "#00000066",
                  "border-radius": "8px",
                  padding: "8px",
                }}
              >
                bridj
                <Plus />
              </span>
            </span>
          </span>
        </h2>
        {props.children}
      </div>
    </div>
  );
}

function MailLink() {
  return <a href="mailto:mail@bridj.link">mail@bridj.link</a>;
}
