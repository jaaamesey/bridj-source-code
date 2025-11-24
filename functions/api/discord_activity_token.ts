import { Env } from "../../functions_shared/utils";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const { code } = await request.json<Record<string, string>>();

  const res = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
        // REDACTED
        // REDACTED
      grant_type: "authorization_code",
      code,
    }),
  }).then((r) => r.json<{ access_token: string }>());

  return Response.json({ token: res.access_token });
};
