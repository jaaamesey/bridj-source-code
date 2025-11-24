import { Board, GameState, getAvailableTiles, getScoringTiles } from "./game";
import { assertExists } from "./utils/assert";
import { Immutable } from "./utils/immutable";
import { count } from "./utils/iter";

const tier1Tiles = "esiarnot";
const tier3Tiles = "vkwzxqj";
export function getTileTier(tile: string) {
  if (tile === "*") {
    return -1;
  }
  if (tile.length === 2) {
    return 4;
  }
  if (tier1Tiles.includes(tile)) {
    return 1;
  }
  if (tier3Tiles.includes(tile)) {
    return 3;
  }
  return 2;
}

export const tierScores = { [-1]: -10, 1: 3, 2: 5, 3: 8, 4: 10 } as const;

export const getTileScore = (tile: string) => {
  const tier = getTileTier(tile);
  return tierScores[tier];
};

export const singleTilesByTier = (() => {
  const tiers: Record<number, string[] | undefined> = {};
  for (const c of "abcdefghijklmnopqrstuvwxyz") {
    const tier = getTileTier(c);
    tiers[tier] ??= [];
    tiers[tier]!.push(c);
  }
  return tiers as Immutable<typeof tiers>;
})();

export const getTotalScore = (
  tiles: readonly string[],
  state: Immutable<GameState>,
  timedMultiplier: number,
) => {
  const path = assertExists(getScoringTiles(state.board));
  const greenPathSum = path.reduce((acc, pos) => {
    const [y, x] = pos.split("-").map((v) => parseInt(v));
    return acc + getTileScore(assertExists(state.board[y][x]));
  }, 0);
  return Math.floor(
    greenPathSum *
      count(
        getAvailableTiles({
          usedTilesMap: state.usedTilesMap,
          tileIndexCap: tiles.length,
        }),
      ) *
      (getScoringMultiplier(state)?.multiplier ?? 1) *
      timedMultiplier,
  );
};

export function getScoringMultiplier({
  board,
  derivedState,
}: Immutable<GameState>) {
  if (!derivedState.hasWon) {
    return null;
  }
  const path = getScoringTiles(board);
  if (
    !path ||
    board.some(
      (row, y) =>
        y > 0 &&
        y < board.length - 1 &&
        row.some(
          (t, x) => t === "*" || (t != null && !path.includes(`${y}-${x}`)),
        ),
    )
  ) {
    return null;
  }
  if (shouldGetSingleWordBonus(board)) {
    return { multiplier: 3, name: "Single word bonus" };
  }
  if (shouldGetTwoLineBonus(board)) {
    return { multiplier: 1.5, name: "Two column bonus" };
  }
  if (shouldGetThreeWordBonus(board)) {
    return { multiplier: 1.25, name: "Three word bonus" };
  }
  return null;
}

function shouldGetThreeWordBonus(board: Immutable<Board>) {
  let numhorizontalwords = 0;
  for (let y = 1; y < board.length - 1; y++) {
    let numTiles = 0;
    for (let x = 0; x < board[0].length; x++) {
      const tile = board[y][x];
      if (tile === "*") {
        return false;
      }
      if (tile) {
        numTiles++;
      }
    }
    if (!numTiles) {
      return false;
    }
    if (numTiles > 1) {
      numhorizontalwords++;
    }
    if (numhorizontalwords > 1) {
      return false;
    }
  }
  return true;
}

function shouldGetTwoLineBonus(board: Immutable<Board>) {
  let xAxis: number | undefined;
  let isFirstLine = true;
  let crossoverY = 0;
  for (let x = 0; x < board[0].length; x++) {
    const tile = board[1][x];
    if (tile) {
      xAxis = x;
    }
  }
  if (xAxis == null) {
    return false;
  }

  for (let y = 1; y < board.length - 1; y++) {
    for (let x = 0; x < board[0].length; x++) {
      const tile = board[y][x];
      if (tile === "*") {
        return false;
      }
      if (tile && Math.abs(x - xAxis) > 1) {
        return false;
      }
      if (tile && x !== xAxis && !isFirstLine && y !== crossoverY) {
        return false;
      }
      if (tile && Math.abs(x - xAxis) == 1 && isFirstLine) {
        xAxis = x;
        isFirstLine = false;
        crossoverY = y;
      }
      if (!tile && xAxis != null && x === xAxis) {
        return false;
      }
    }
  }

  return true;
}

function shouldGetSingleWordBonus(board: Immutable<Board>) {
  let requiredLineX: number | undefined;
  for (let y = 1; y < board.length - 1; y++) {
    for (let x = 0; x < board[0].length; x++) {
      const tile = board[y][x];
      if (tile === "*") {
        return false;
      }
      if (tile && requiredLineX != null && x !== requiredLineX) {
        return false;
      }
      if (!tile && requiredLineX != null && x === requiredLineX) {
        return false;
      }
      if (tile && requiredLineX == null) {
        requiredLineX = x;
      }
    }
    if (requiredLineX == null) {
      return false;
    }
  }
  return requiredLineX != null;
}
