import { Env, db } from "../../functions_shared/utils";

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const { email, name } = await request.json<Record<string, string>>();

  if (
    typeof email !== "string" ||
    typeof name !== "string" ||
    !email.length ||
    !name.length
  ) {
    throw new Error("Invalid params");
  }

  const createOrderResponse = await fetch(
    "https://api-m.paypal.com/v2/checkout/orders",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
     // REDACTED
      },
      body: JSON.stringify({
        purchase_units: [{ amount: { currency_code: "USD", value: "4.99" } }],
        intent: "CAPTURE",
      }),
    },
  );

  if (!createOrderResponse.ok) {
    throw new Error(
      `PayPal order creation failed: ${createOrderResponse.status}`,
    );
  }

  const { id: orderId } = (await createOrderResponse.json()) as Record<
    string,
    unknown
  >;

  if (typeof orderId !== "string") {
    throw new Error("Could not parse response from PayPal");
  }

  await db(env)
    .insertInto("plus_pending_registration")
    .values({
      email,
      name,
      paypal_order_id: orderId,
      verification_code: generateVerificationCode(),
      timestamp: new Date().toISOString(),
    })
    .execute();

  return Response.json({ orderId });
};

function generateVerificationCode() {
  const allowedChars = "2346789";
  return Array.from(
    crypto.getRandomValues(new Uint32Array(6)),
    (v) => allowedChars[v % allowedChars.length],
  ).join("");
}
