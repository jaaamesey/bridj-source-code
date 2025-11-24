import { Env } from "../../functions_shared/utils";
import * as cookie from "cookie";

export const onRequestPost: PagesFunction<Env> = async () => {
  return Response.json(
    {},
    {
      headers: new Headers({
        "Set-Cookie": cookie.serialize("BRIDJ_USER_TOKEN", "", {
          httpOnly: true,
          secure: true,
          sameSite: "strict",
          expires: new Date(0),
        }),
      }),
    },
  );
};
