import { Env, db } from "../../functions_shared/utils";
import cookie from "cookie";

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const { orderId, code } = await request.json<Record<string, string>>();

  if (typeof orderId !== "string" || typeof code !== "string") {
    throw new Error("Invalid params");
  }

  const res = await db(env)
    .selectFrom("plus_pending_registration")
    .where("paypal_order_id", "=", orderId)
    .where("verification_code", "=", code)
    .select(["paypal_order_id", "email", "name"])
    .executeTakeFirst();

  if (!res) {
    return Response.json({
      error: "INCORRECT_CODE",
      message: "Incorrect verification code. Please try again.",
    });
  }

  const { paypal_order_id: dbOrderId, email, name } = res;

  if (dbOrderId !== orderId) {
    throw new Error("Order IDs don't match");
  }

  const emailInUse = !!(await db(env)
    .selectFrom("user")
    .where("email", "=", email)
    .select("id")
    .executeTakeFirst());

  if (emailInUse) {
    throw new Error("Email already in use");
  }

  const confirmOrderResponse = await fetch(
    `https://api-m.paypal.com/v2/checkout/orders/${orderId}/capture`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
     // REDACTED
      },
    },
  );

  if (confirmOrderResponse.status !== 201) {
    throw new Error(
      `PayPal order confirmation failed: ${confirmOrderResponse.status}, ${JSON.stringify(await confirmOrderResponse.json().catch(() => "null"))}`,
    );
  }

  // The user has paid for the order - now we must fulfill it.
  try {
    await db(env)
      .insertInto("payment_receipt")
      .values({
        type: "PLUS_INITIAL_REGISTRATION",
        timestamp: new Date().toISOString(),
        paypal_order_id: orderId,
      })
      .execute();

    const loginToken = generateSessionToken();
    // Rely on uniqueness constraint for email - should throw if duplicate emails exist
    const { id } = await db(env)
      .insertInto("user")
      .values({
        email,
        session_token: loginToken,
        name,
        plus_expiry: new Date(
          new Date().setFullYear(new Date().getFullYear() + 1),
        ).toISOString(),
      })
      .returning("id as id")
      .executeTakeFirstOrThrow();

    await db(env)
      .updateTable("payment_receipt")
      .where("paypal_order_id", "=", orderId)
      .set({ user_id: id })
      .execute();

    return Response.json(
      { userId: id, email },
      {
        headers: new Headers({
          "Set-Cookie": cookie.serialize("BRIDJ_USER_TOKEN", loginToken, {
            httpOnly: true,
            secure: true,
            sameSite: "strict",
            maxAge: 370 * 24 * 60 * 60,
          }),
        }),
      },
    );
  } catch (e) {
    console.error(e);

    const unfulfilledMessage =
      "We're truly sorry - your payment was accepted, but an error on our end prevented it from being fulfilled. Please contact mail@bridj.link for a resolution or refund.";

    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // REDACTED
      },
      body: JSON.stringify({
        from: "bridj support <mail@bridj.link>",
        to: [email, "mail@bridj.link", "bridj.link@gmail.com"],
        subject: "An error occurred when trying to fulfill your payment",
        html: unfulfilledMessage,
      }),
    });

    return Response.json({ error: "UNFULFILLED", message: unfulfilledMessage });
  }
};

function generateSessionToken() {
  const allowedChars =
    "012345689abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_";
  return Array.from(
    crypto.getRandomValues(new Uint32Array(64)),
    (v) => allowedChars[v % allowedChars.length],
  ).join("");
}
