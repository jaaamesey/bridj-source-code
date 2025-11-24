import { IsWordInDictFn } from "./dict";
import { assertExists } from "./utils/assert";
import { Immutable, mutatedCopy } from "./utils/immutable";

export type Board = (string | null)[][];

export type TileId = number;

export type GameState = {
  // Starts at zero
  usedTilesMap: number;
  tileIndexCap: number;
  board: Board;
  derivedState: ReturnType<typeof getDerivedState>;
};

export const gridWidth = 6;
export const gridHeight = 9;

export function setupBoard(startingWord: string[], endingWord: string[]) {
  const board: Board = new Array(gridHeight)
    .fill(0)
    .map(() => new Array(gridWidth).fill(null));
  board[0] = startingWord;
  board[board.length - 1] = endingWord;
  return board;
}

function addTileInPlace(
  tiles: readonly string[],
  s: GameState,
  pos: { y: number; x: number },
  selectedTileId: number | "wild",
): void {
  const selectedTile = selectedTileId === "wild" ? "*" : tiles[selectedTileId];
  if (s.board[pos.y][pos.x] != null) {
    throw new Error("Somehow tried to place tile in a space already occupied");
  }
  if (selectedTileId != "wild") {
    if (s.usedTilesMap & (1 << selectedTileId)) {
      throw new Error("Unavailable tile selected");
    }
    s.usedTilesMap |= 1 << selectedTileId;
  }
  s.board[pos.y][pos.x] = assertExists(selectedTile);
}

function updateDerivedStateAndTileCap(
  s: GameState,
  isWordInDict: IsWordInDictFn | true,
): void {
  const assumeCorrect = isWordInDict === true;
  if (!assumeCorrect) {
    s.derivedState = getDerivedState(isWordInDict, s.board);
  }
  if (
    assumeCorrect ||
    (!s.derivedState.anyTilesNotFormingWord && !s.derivedState.anyWordsRuined)
  ) {
    let numUsedTiles = 0;
    for (let i = 0; i < s.tileIndexCap; i++) {
      if (s.usedTilesMap & (1 << i)) {
        numUsedTiles++;
      }
    }
    s.tileIndexCap = numUsedTiles + 8;
  }
}

export const addTile = (
  tiles: readonly string[],
  isWordInDict: IsWordInDictFn,
  prevState: Immutable<GameState>,
  pos: { y: number; x: number },
  selectedTileId: number | "wild",
) =>
  mutatedCopy(prevState, (s) => {
    addTileInPlace(tiles, s, pos, selectedTileId);
    updateDerivedStateAndTileCap(s, isWordInDict);
  });

export const addTileBatch = (
  tiles: readonly string[],
  isWordInDict: IsWordInDictFn | true,
  prevState: Immutable<GameState>,
  placements: Iterable<{ y: number; x: number; id: number | "wild" }>,
) =>
  mutatedCopy(prevState, (s) => {
    for (const placement of placements) {
      addTileInPlace(tiles, s, placement, placement.id);
    }
    updateDerivedStateAndTileCap(s, isWordInDict);
  });

export function* getAvailableTiles({
  usedTilesMap,
  tileIndexCap,
}: Pick<GameState, "usedTilesMap" | "tileIndexCap">) {
  for (let i = 0; i < tileIndexCap; i++) {
    if (!(usedTilesMap & (1 << i))) {
      yield i;
    }
  }
}

export function getDerivedState(
  isWordInDict: IsWordInDictFn,
  board: Immutable<Board>,
) {
  // Check for words left to right
  const tilesInWordHorizontal = new Set<`${number}-${number}`>();
  for (let y = 0; y < gridHeight; y++) {
    let currentSequence = {
      word: "",
      positions: [] as `${number}-${number}`[],
    };
    for (let x = 0; x < gridWidth; x++) {
      const tile = board[y][x];
      if (!tile) {
        currentSequence = { word: "", positions: [] };
        continue;
      }
      currentSequence.word += tile;
      currentSequence.positions.push(`${y}-${x}`);
      if (
        board[y][x + 1] == null &&
        currentSequence.positions.length > 1 &&
        (isAcceptedWord(isWordInDict, currentSequence.word) ||
          y === 0 ||
          y === gridHeight - 1)
      ) {
        currentSequence.positions.forEach((pos) =>
          tilesInWordHorizontal.add(pos),
        );
      }
    }
  }
  // Check for words top to bottom
  const tilesInWordVertical = new Set<`${number}-${number}`>();
  for (let x = 0; x < gridWidth; x++) {
    let currentSequence = {
      word: "",
      positions: [] as `${number}-${number}`[],
    };
    for (let y = 0; y < gridHeight; y++) {
      const tile = board[y][x];
      if (!tile) {
        currentSequence = { word: "", positions: [] };
        continue;
      }
      currentSequence.word += tile;
      currentSequence.positions.push(`${y}-${x}`);
      if (
        board[y + 1]?.[x] == null &&
        currentSequence.positions.length > 1 &&
        isAcceptedWord(isWordInDict, currentSequence.word)
      ) {
        currentSequence.positions.forEach((pos) =>
          tilesInWordVertical.add(pos),
        );
      }
    }
  }

  const tilesInWord = new Set([
    ...tilesInWordHorizontal,
    ...tilesInWordVertical,
  ]);

  const ruinedWords = {
    left: new Set<`${number}-${number}`>(),
    up: new Set<`${number}-${number}`>(),
  } as const;

  tilesInWord.forEach((pos) => {
    const [y, x] = pos.split("-").map((s) => parseInt(s));
    if (!tilesInWordHorizontal.has(pos)) {
      if (board[y][x - 1] && tilesInWord.has(`${y}-${x - 1}`)) {
        ruinedWords.left.add(pos);
      }
      if (board[y][x + 1] && tilesInWord.has(`${y}-${x + 1}`)) {
        ruinedWords.left.add(`${y}-${x + 1}`);
      }
    }
    if (!tilesInWordVertical.has(pos)) {
      if (board[y - 1]?.[x] && tilesInWord.has(`${y - 1}-${x}`)) {
        ruinedWords.up.add(pos);
      }
      if (board[y + 1]?.[x] && tilesInWord.has(`${y + 1}-${x}`)) {
        ruinedWords.up.add(`${y + 1}-${x}`);
      }
    }
  });

  const legalMoves = new Set<`${number}-${number}`>();
  for (let y = 0; y < gridHeight - 1; y++) {
    for (let x = 0; x < gridWidth; x++) {
      if (board[y][x] == null) {
        continue;
      }
      [
        [y + 1, x],
        [y - 1, x],
        [y, x + 1],
        [y, x - 1],
      ].forEach(([ny, nx]) => {
        if (board[ny]?.[nx] === null) {
          legalMoves.add(`${ny}-${nx}`);
        }
      });
    }
  }

  const anyTilesNotFormingWord = board.some((row, y) =>
    row.some((tile, x) => tile && !tilesInWord.has(`${y}-${x}`)),
  );
  const anyWordsRuined = Object.values(ruinedWords).some(
    (wordsInDir) => wordsInDir.size !== 0,
  );

  const hasWon =
    !anyTilesNotFormingWord &&
    !anyWordsRuined &&
    board[gridHeight - 2].some((t) => t != null);

  return {
    tilesInWord,
    ruinedWords,
    anyWordsRuined,
    anyTilesNotFormingWord,
    legalMoves,
    hasWon,
  };
}

export function getScoringTiles(board: Immutable<Board>) {
  type Node = { parentCoord: `${number}-${number}` | null; distance: number };
  const queue: `${number}-${number}`[] = [];
  const shortestPath: `${number}-${number}`[] = [];
  const nodeStore = new Map<`${number}-${number}`, Node>();
  let endPoint: `${number}-${number}` = "0-0";
  for (let i = 0; i < gridWidth; i++) {
    queue.push(`${0}-${i}`);
    nodeStore.set(`${0}-${i}`, { parentCoord: null, distance: 0 });
  }
  while (queue.length > 0) {
    const currentCoord = queue.pop()!;
    const currentNode = nodeStore.get(currentCoord)!;
    const [y, x] = currentCoord.split("-").map((s) => parseInt(s, 10));
    if (y === gridHeight - 1) {
      endPoint = currentCoord;
      break;
    }
    [
      [y + 1, x],
      [y - 1, x],
      [y, x + 1],
      [y, x - 1],
    ].forEach(([ny, nx]) => {
      if (board[ny]?.[nx] != null) {
        const neighborNode = nodeStore.get(`${ny}-${nx}`)!;
        if (!neighborNode) {
          nodeStore.set(`${ny}-${nx}`, {
            parentCoord: currentCoord,
            distance: currentNode.distance + 1,
          });
          queue.unshift(`${ny}-${nx}`);
        }
      }
    });
  }
  if (endPoint === "0-0") {
    return null;
  }
  let backTrace = nodeStore.get(endPoint);
  shortestPath.push(endPoint);
  while (backTrace?.parentCoord) {
    shortestPath.unshift(backTrace.parentCoord);
    backTrace = nodeStore.get(backTrace.parentCoord);
  }

  const wildTilesOutsidePath: `${number}-${number}`[] = [];
  for (let y = 1; y < board.length - 1; y++) {
    for (let x = 0; x < board[0].length; x++) {
      if (board[y][x] == "*" && !shortestPath.includes(`${y}-${x}`)) {
        wildTilesOutsidePath.push(`${y}-${x}`);
      }
    }
  }

  return [...shortestPath, ...wildTilesOutsidePath];
}

function isAcceptedWord(isWordInDict: IsWordInDictFn, word: string) {
  function isWord(word: string) {
    word = word.toLowerCase();
    if (word.length < 2) {
      return false;
    }
    return isWordInDict(word);
  }

  let asteriskIndex = -1;
  for (let i = 0; i < word.length; i++) {
    if (word[i] === "*") {
      if (asteriskIndex !== -1) {
        throw new SoftError(
          "You cannot have more than one Wild Tile in a word.",
        );
      }
      asteriskIndex = i;
    }
  }

  if (asteriskIndex === -1) {
    return isWord(word);
  }

  for (const letter of "abcdefghijklmnopqrstuvwxyz") {
    if (
      isWord(
        word.substring(0, asteriskIndex) +
          letter +
          word.substring(asteriskIndex + 1),
      )
    ) {
      return true;
    }
  }
  return false;
}

export const isWordRuined = (
  {
    derivedState: {
      ruinedWords: { left, up },
    },
  }: Immutable<GameState>,
  pos: `${number}-${number}`,
) => left.has(pos) || up.has(pos);

export class SoftError extends Error {}
