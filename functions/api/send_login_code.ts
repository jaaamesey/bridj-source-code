import { Env } from "../../functions_shared/utils";

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const ok = Response.json({});

  const req: { email?: string } = (await request.json()) ?? {};
  const db = env.BRIDJ_DATABASE;

  const { id: userId } =
    (await db
      .prepare("SELECT id FROM user WHERE email=?")
      .bind(req.email)
      .first()) || {};

  if (typeof userId !== "number") {
    // Fail silently to avoid sniffing
    return ok;
  }

  const code = generateLoginCode();

  await db.batch([
    db
      .prepare(
        "DELETE FROM login_code WHERE user_id=?1 AND CURRENT_TIMESTAMP > expiry",
      )
      .bind(userId),
    db
      .prepare(
        "INSERT INTO login_code VALUES (?1, ?2, datetime(CURRENT_TIMESTAMP, '+10 minute'))",
      )
      .bind(userId, code),
  ]);

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
        // REDACTED
    },
    body: JSON.stringify({
      from: "bridj noreply <noreply@bridj.link>",
      to: [req.email],
      subject: "bridj.link: Login code",
      html: `Your login code for bridj.link is <pre>${code}</pre>`,
    }),
  });

  return ok;
};

function generateLoginCode() {
  const allowedChars = "2346789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRTUVWXY";
  return Array.from(
    crypto.getRandomValues(new Uint32Array(12)),
    (v) => allowedChars[v % allowedChars.length],
  ).join("");
}
