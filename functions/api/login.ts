import { Env, httpError, db, dbUtils } from "../../functions_shared/utils";
import * as cookie from "cookie";

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
  const { email, password } = await request.json<Record<string, string>>();

  if (typeof email !== "string" || typeof password !== "string") {
    throw new Error("Invalid params");
  }

  const { id: userId, session_token: token } =
    (await db(env)
      .selectFrom("user")
      .select(["id", "session_token"])
      .where("email", "=", email)
      .executeTakeFirst()) ?? {};

  if (typeof userId !== "number" || typeof token !== "string") {
    return httpError(403);
  }

  const passwordMatches = !!(await db(env)
    .selectFrom("login_code")
    .select("user_id")
    .where((b) =>
      b.and([
        b("user_id", "=", userId),
        b("password", "=", password),
        b(dbUtils.currentTimestamp, "<", b.ref("expiry")),
      ]),
    )
    .executeTakeFirst());

  if (!passwordMatches) {
    return httpError(403);
  }

  return Response.json(
    { userId },
    {
      headers: new Headers({
        "Set-Cookie": cookie.serialize("BRIDJ_USER_TOKEN", token, {
          httpOnly: true,
          secure: true,
          sameSite: "strict",
          maxAge: 370 * 24 * 60 * 60,
        }),
      }),
    },
  );
};
