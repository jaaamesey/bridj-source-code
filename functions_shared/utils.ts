import * as cookie from "cookie";
import { Kysely, sql } from "kysely";
import { DB } from "../database_tools/_generated_schema";
import { D1Dialect } from "kysely-d1";

export interface Env {
  BRIDJ_DATABASE: D1Database;
  // REDACTED
}

export type DBSchema = DB;

export const db = (env: Env) =>
  new Kysely<DBSchema>({
    dialect: new D1Dialect({ database: env.BRIDJ_DATABASE }),
  });

export const dbUtils = { currentTimestamp: sql.raw("CURRENT_TIMESTAMP") };

export const withAuthenticatedUser =
  (fn: ({ userId }: { userId: number }) => PagesFunction<Env>) =>
  async (...params: Parameters<PagesFunction<Env>>) => {
    const [{ request, env }] = params;
    const cookieHeader = request.headers.get("Cookie");
    const token = cookieHeader
      ? cookie.parse(cookieHeader)["BRIDJ_USER_TOKEN"]
      : undefined;
    const supposedUserId = parseInt(request.headers.get("BRIDJ_USER_ID") ?? "");

    if (isNaN(supposedUserId) || !token) {
      return httpError(400, "Missing or invalid auth headers");
    }
    const db = env.BRIDJ_DATABASE;
    const { id: userId } =
      (await db
        .prepare("SELECT id FROM user WHERE id=? AND session_token=?")
        .bind(supposedUserId, token)
        .first()) ?? {};

    if (typeof userId !== "number") {
      return httpError(403);
    }

    const res = await fn({ userId })(...params);
    // Attach refreshed session cookie
    res.headers.set(
      "Set-Cookie",
      cookie.serialize("BRIDJ_USER_TOKEN", token, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        expires: new Date(new Date().getTime() + 370 * 24 * 60 * 60 * 1000),
      })
    );
    return res;
  };

export async function httpError(status: number, errorMessage?: string) {
  return Response.json({ errorMessage }, { status });
}

export function parseQueryParams(url: string) {
  const params: Record<string, string> = {};
  for (const [k, v] of new URL(url).searchParams) {
    params[k] = v;
  }
  return params;
}
