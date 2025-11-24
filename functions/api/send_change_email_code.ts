import { httpError, withAuthenticatedUser } from "../../functions_shared/utils";

export const onRequestPost = withAuthenticatedUser(
  ({ userId }) =>
    async ({ env, request }) => {
      const { email: newEmail }: Record<string, unknown> =
        (await request.json()) ?? {};
      if (typeof newEmail !== "string") {
        return httpError(400, "Email not a string");
        // Fail silently to avoid sniffing
      }
      const db = env.BRIDJ_DATABASE;

      const { email: originalEmail } =
        (await db
          .prepare("SELECT email FROM user WHERE id=?")
          .bind(userId)
          .first()) || {};

      if (typeof originalEmail !== "string") {
        throw new Error("Missing email, bucko!");
        // Fail silently to avoid sniffing
      }

      const code = generateCode();

      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        // REDACTED
        },
        body: JSON.stringify({
          from: "bridj noreply <noreply@bridj.link>",
          to: [newEmail],
          subject: "bridj.link: Email change code",
          html: `A request has been made to transfer the bridj.link account associated with ${originalEmail} to this email address (${newEmail}). 
          Please use the below code to confirm transfer: <pre>${code}</pre>.`,
        }),
      });

      return Response.json({});
    },
);

function generateCode() {
  const allowedChars = "2346789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRTUVWXY";
  return Array.from(
    crypto.getRandomValues(new Uint32Array(12)),
    (v) => allowedChars[v % allowedChars.length],
  ).join("");
}
