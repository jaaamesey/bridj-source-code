import {
  withAuthenticatedUser,
  httpError,
  parseQueryParams,
  db,
} from "../../functions_shared/utils";

export const onRequestPut = withAuthenticatedUser(
  ({ userId }) =>
    async ({ env, request }) => {
      const { id, hasWon, data }: Record<string, unknown> =
        (await request.json()) ?? {};

      if (
        typeof id !== "string" ||
        typeof hasWon !== "boolean" ||
        typeof data !== "string"
      ) {
        return httpError(400);
      }

      // Ideally this should be a single query or transaction.
      // Long story short, D1 makes that really hard.
      const { has_won: hasAlreadyWon } =
        (await db(env)
          .selectFrom("puzzle_progress")
          .where("user_id", "=", userId)
          .where("puzzle_id", "=", id)
          .select("has_won")
          .executeTakeFirst()) ?? {};
      if (hasAlreadyWon) {
        return Response.json({});
      }

      await db(env)
        .replaceInto("puzzle_progress")
        .values({
          user_id: userId,
          puzzle_id: id,
          data: data,
          has_won: hasWon ? 1 : 0,
        })
        .execute();

      return Response.json({});
    },
);

export const onRequestGet = withAuthenticatedUser(
  ({ userId }) =>
    async ({ env, request }) => {
      const queryParams = parseQueryParams(request.url);

      const id = queryParams.id;
      if (!id) {
        return httpError(400);
      }

      const res = await db(env)
        .selectFrom("puzzle_progress")
        .where("user_id", "=", userId)
        .where("puzzle_id", "=", id)
        .select(["data", "has_won"])
        .executeTakeFirst();

      return Response.json({
        puzzleProgress: res
          ? { data: res.data, hasWon: res.has_won ? true : false }
          : null,
      });
    },
);
