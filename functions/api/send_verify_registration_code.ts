import { Env, db, httpError } from "../../functions_shared/utils";

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const { email, orderId }: Record<string, unknown> =
    (await request.json()) ?? {};

  if (typeof email !== "string" || typeof orderId !== "string") {
    return httpError(400);
  }

  const emailInUse = !!(await db(env)
    .selectFrom("user")
    .where("email", "=", email)
    .select("id")
    .executeTakeFirst());

  if (emailInUse) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // REDACTED
      },
      body: JSON.stringify({
        from: "bridj noreply <noreply@bridj.link>",
        to: [email],
        subject: "bridj.link: Email already in use",
        html: `A request was made to sign up for a bridj+ account using the email address "${email}", but that email address is already linked to an account.<br><br>
You have not been charged.<br><br>
Please contact mail@bridj.link if you require further assistance.`,
      }),
    });
    return Response.json({});
  }

  const { verification_code: code } = await db(env)
    .selectFrom("plus_pending_registration")
    .where("paypal_order_id", "=", orderId)
    .where("email", "=", email)
    .select("verification_code")
    .executeTakeFirstOrThrow();

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
        // REDACTED
    },
    body: JSON.stringify({
      from: "bridj noreply <noreply@bridj.link>",
      to: [email],
      subject: "bridj.link: Verify bridj+ registration",
      html: `Your bridj+ account will be linked to the email address "${email}". <br><br>
Please use the following code to complete payment: <br><br>
<pre>${code}</pre>`,
    }),
  });

  return Response.json({});
};
