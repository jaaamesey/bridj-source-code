import { Env, db, httpError } from "../../functions_shared/utils";

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const { email, key }: Record<string, unknown> = (await request.json()) ?? {};

  if (typeof email !== "string" || typeof key !== "string") {
    return httpError(400);
  }

  const { confirmation_code: code } =
    (await db(env)
      .selectFrom("free_plus_keys")
      .where("key", "=", key)
      .where("redeemed", "!=", 1)
      .select("confirmation_code")
      .executeTakeFirst()) ?? {};

  if (!code) {
    return Response.json({
      error: "The key entered is either invalid or has already been used.",
    });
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
Don't worry, the key used has not been redeemed.<br><br>
Please try again with a different email address, or contact mail@bridj.link if you require further assistance.`,
      }),
    });
    return Response.json({});
  }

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
Please use the following code to complete registration: <br><br>
<pre>${code}</pre>`,
    }),
  });

  return Response.json({});
};
