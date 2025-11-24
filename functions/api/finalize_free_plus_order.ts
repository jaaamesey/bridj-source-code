import { Env, db } from "../../functions_shared/utils";
import cookie from "cookie";

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const { key, name, code, email } =
    await request.json<Record<string, string>>();

  if (
    typeof key !== "string" ||
    typeof code !== "string" ||
    typeof email !== "string" ||
    typeof name !== "string"
  ) {
    throw new Error("Invalid params");
  }

  const codeValid = !!(await db(env)
    .selectFrom("free_plus_keys")
    .where("key", "=", key)
    .where("confirmation_code", "=", code)
    .where("redeemed", "!=", 1)
    .select("confirmation_code")
    .executeTakeFirst());

  if (!codeValid) {
    return Response.json({
      error: "INCORRECT_CODE",
      message: "Incorrect verification code. Please try again.",
    });
  }

  const emailInUse = !!(await db(env)
    .selectFrom("user")
    .where("email", "=", email)
    .select("id")
    .executeTakeFirst());

  if (emailInUse) {
    throw new Error("Email already in use");
  }

  // Fulfil redemption
  try {
    const loginToken = generateSessionToken();
    // Rely on uniqueness constraint for email - should throw if duplicate emails exist
    const { id } = await db(env)
      .insertInto("user")
      .values({
        email,
        session_token: loginToken,
        name,
        plus_expiry: new Date(
          new Date().setFullYear(new Date().getFullYear() + 1000),
        ).toISOString(),
      })
      .returning("id as id")
      .executeTakeFirstOrThrow();

    await db(env)
      .updateTable("free_plus_keys")
      .where("key", "=", key)
      .set({ redeemed: 1 })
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
      "We're truly sorry - something went wrong when trying to redeem your key. Please try again, or contact mail@bridj.link for help resolving this.";

    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // REDACTED
      },
      body: JSON.stringify({
        from: "bridj support <mail@bridj.link>",
        to: [email, "mail@bridj.link", "bridj.link@gmail.com"],
        subject: "An error occurred when trying to redeem your key",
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
