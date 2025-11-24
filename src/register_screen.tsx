import { loadScript } from "@paypal/paypal-js";
import { JSX, createSignal, onMount } from "solid-js";
import { login } from "./auth";
import { Plus } from "./common/plus";

export function RegisterScreen() {
  const [subscreen, setSubscreen] = createSignal(<UserInfoSubscreen />);

  function UserInfoSubscreen() {
    const [name, setName] = createSignal("");
    const [email, setEmail] = createSignal("");

    return (
      <>
        <BackButton onClick={() => location.assign("/menu")} />
        <TextField label="Name" value={name()} onInput={setName} />
        <TextField label="Email" value={email()} onInput={setEmail} />
        <div
          style={{
            "margin-top": "16px",
            display: "flex",
            "justify-content": "space-between",
          }}
        >
          <div
            style={{
              "font-size": "14px",
              "text-align": "start",
            }}
          >
            Already have an account?
            {/* TODO: Use proper A tag from solid router - they break at the moment due to how subscreens switch */}
            <br /> Log in <a href="/login">here</a>!
          </div>
          <button
            disabled={!name() || !email().includes("@")}
            onClick={() =>
              setSubscreen(
                createAuthorizePaymentSubscreen({
                  email: email(),
                  name: name(),
                }),
              )
            }
            style={{
              color: "white",
              "background-color": "#334e64",
              border: "#3f678a solid 2px",
              "font-weight": "bold",
              "font-size": "1.1rem",
              width: "fit-content",
            }}
          >
            Next
          </button>
        </div>
      </>
    );
  }

  const createAuthorizePaymentSubscreen =
    ({ name, email }: { name: string; email: string }) =>
    () => {
      return (
        <>
          <BackButton onClick={() => setSubscreen(<UserInfoSubscreen />)} />
          <div>
            <strong>bridj+ membership (1 year): 4.99 USD</strong>
          </div>
          <div
            style={{
              "text-align": "start",
              "font-size": "0.7rem",
              "align-self": "center",
            }}
          >
            <div>Name: {name}</div>
            <div>Email: {email}</div>
          </div>
          <br />
          <div>
            <strong>Please select a payment method:</strong>
          </div>
          <div
            ref={async (el) => {
              try {
                // ask for email address
                const paypal = await loadScript({
                  clientId:
                    "AXEuuZ29NVLoJXNdfE9_PQrGERUuuru6foreDqVG2QLr5QL1h-W6Dh2H5HCrLY3ihzY282DdbsrVedb7",
                  vault: true,
                  intent: "capture",
                });
                await paypal!.Buttons!({
                  style: { shape: "pill" },
                  async createOrder() {
                    const res = await (
                      await fetch(
                        "https://bridj.link/api/create_initial_plus_order",
                        {
                          body: JSON.stringify({
                            email,
                            name,
                          }),
                          method: "POST",
                        },
                      )
                    ).json();
                    return res.orderId;
                  },
                  onError(e) {
                    setSubscreen(createErrorSubscreen({}));
                    throw e;
                  },
                  async onApprove(data) {
                    setSubscreen(
                      createConfirmationSubscreen({
                        email,
                        orderId: data.orderID,
                      }),
                    );
                  },
                }).render(el);
              } catch (error) {
                console.error("Failed to load PayPal", error);
                setSubscreen(createErrorSubscreen({}));
              }
            }}
          />
        </>
      );
    };

  const createConfirmationSubscreen =
    ({ email, orderId }: { email: string; orderId: string }) =>
    () => {
      onMount(() =>
        fetch("https://bridj.link/api/send_verify_registration_code", {
          body: JSON.stringify({ email, orderId }),
          method: "POST",
        }).catch((e) => {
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
            A verification code will be sent to "{email}" shortly. Please enter
            that code here to complete payment:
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
                createProcessingPaymentSubscreen({
                  email,
                  orderId,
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

  const createProcessingPaymentSubscreen =
    ({
      email,
      orderId,
      code,
    }: {
      email: string;
      orderId: string;
      code: string;
    }) =>
    () => {
      onMount(() =>
        fetch("https://bridj.link/api/finalize_initial_plus_order", {
          body: JSON.stringify({ email, orderId, code }),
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
                      ? (
                        <>
                          {createConfirmationSubscreen({
                            email,
                            orderId,
                          })}
                        </>
                      )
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
                  "An error occurred whilst processing your order. Please try again later or contact mail@bridj.link for help.",
              }),
            );
            throw e;
          }),
      );

      return (
        <>
          <h3>Processing payment...</h3>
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
        Sign up for bridj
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
