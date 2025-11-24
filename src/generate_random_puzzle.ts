import {
  setupBoard,
  getDerivedState,
  GameState,
  Board,
  getAvailableTiles,
  addTileBatch,
} from "./game";
import { Immutable } from "./utils/immutable";
import { assertExists } from "./utils/assert";
import type { PuzzleSpec } from "./puzzle";
import { loadCommonWordsDict, loadDict } from "./dict";
import { customSerialization } from "./custom_puzzle";

export const _$trustedScriptUrl = import.meta.url;

const MAX_ADD_WORD_ATTEMPTS = 10000;

export async function createGenerator() {
  const wordsSet = await loadCommonWordsDict();
  const allWords = await loadDict();

  const wordsList = Array.from(wordsSet);

  const allowedVerticalWords = wordsList.filter(
    (s) => s.length >= 4 && s.length <= 8,
  );
  const allowedHorizontalWords = wordsList.filter(
    (s) => s.length >= 3 && s.length <= 5,
  );

  const alphabet = "abcdefghijklmnopqrstuvwxyz";

  const charCounts = new Array<number>(26).fill(0);
  const firstChar = new Array<number>(26).fill(0);
  const endingChar = new Array<number>(26).fill(0);
  for (const word of wordsList) {
    firstChar[alphabet.indexOf(word[0])] += 1;
    endingChar[alphabet.indexOf(word[word.length - 1])] += 1;
    for (const letter of word) {
      charCounts[alphabet.indexOf(letter)] += 1;
    }
  }
  const totalChars = charCounts.reduce((prev, curr) => prev + curr, 0);
  const charFreq = charCounts.map((charCount) => charCount / totalChars);

  const pairCounts = new Map<string, number>();
  const beginningPair = new Map<string, number>();
  const endingPair = new Map<string, number>();
  for (const word of wordsList) {
    const firstPair = word[0] + word[1];
    const lastPair = word[word.length - 2] + word[word.length - 1];
    beginningPair.set(firstPair, (beginningPair.get(firstPair) ?? 0) + 1);
    endingPair.set(lastPair, (endingPair.get(lastPair) ?? 0) + 1);
    //attempt to reduce common suffixes and prefixes of words.
    if (word.length > 6) {
      continue;
    }
    for (let i = 0; i < word.length - 1; i++) {
      const pair = word[i] + word[i + 1];
      pairCounts.set(pair, (pairCounts.get(pair) ?? 0) + 1);
    }
  }
  const totalPairs = Array.from(pairCounts.values()).reduce(
    (prev, curr) => prev + curr,
    0,
  );
  const pairFreq = new Map(
    Array.from(pairCounts).map(([pair, count]) => [pair, count / totalPairs]),
  );

  function findPairs(word: string) {
    // function only works for words with 11 or less letters or less than 6 letters
    const firstPairs = new Map<number, { frequency: number, pair: string }>();
    const lastPairs = new Map<number, { frequency: number, pair: string }>();
    const maxLength = word.length - 6;
    if (maxLength <= 0 || maxLength >= 6) {
      return null;
    }

    for (let i = 0; i < word.length - 1; i++) {
      const pair = word[i] + word[i + 1];
      firstPairs.set(i, { frequency: beginningPair.get(pair) ?? 0, pair });
      lastPairs.set(i, { frequency: endingPair.get(pair) ?? 0, pair });
    }
    const firstSortedPairs = Array.from(firstPairs.keys());
    firstSortedPairs.sort(
      (a, b) => firstPairs.get(b)!.frequency - firstPairs.get(a)!.frequency,
    );
    const lastSortedPairs = Array.from(lastPairs.keys());
    lastSortedPairs.sort(
      (a, b) => lastPairs.get(b)!.frequency - lastPairs.get(a)!.frequency,
    );

    const finalLastPairs = [lastSortedPairs[0]];
    for (let i = 1; i < lastSortedPairs.length; i++) {
      if (finalLastPairs.length >= maxLength) {
        break;
      }
      const existingPairsAdjacent = finalLastPairs.some(
        (finalLastPair) => Math.abs(lastSortedPairs[i] - finalLastPair) === 1,
      );
      if (!existingPairsAdjacent) {
        finalLastPairs.push(lastSortedPairs[i]);
      }
    }

    const finalFirstPairs = [firstSortedPairs[0]];
    for (let i = 1; i < firstSortedPairs.length; i++) {
      if (finalFirstPairs.length >= maxLength) {
        break;
      }
      const existingPairsAdjacent = finalFirstPairs.some(
        (finalFirstPair) =>
          Math.abs(firstSortedPairs[i] - finalFirstPair) === 1,
      );
      if (!existingPairsAdjacent) {
        finalFirstPairs.push(firstSortedPairs[i]);
      }
    }
    return { startPairs: finalFirstPairs, endPairs: finalLastPairs };
  }

  function evaluateWordValue(word: string) {
    let startPairs: number[] = [];
    let endPairs: number[] = [];
    if (word.length > 6) {
      const returnVal = findPairs(word)!;
      startPairs = returnVal.startPairs;
      endPairs = returnVal.endPairs;
    }
    let startValue = 0;
    let endValue = 0;
    for (let i = 0; i < word.length; i++) {
      if (startPairs!.includes(i)) {
        startValue += beginningPair.get(word[i] + word[i + 1]) ?? 0;
        i++;
      } else {
        startValue += firstChar[alphabet.indexOf(word[i])];
      }
    }
    for (let i = 0; i < word.length; i++) {
      if (endPairs!.includes(i)) {
        endValue += endingPair.get(word[i] + word[i + 1]) ?? 0;
        i++;
      } else {
        endValue += endingChar[alphabet.indexOf(word[i])];
      }
    }
    return { startValue, endValue, startPairs, endPairs };
  }

  function getRandomWordPair() {
    let topWord;
    let bottomWord;

    while (true) {
      const wordOne = randItem(wordsList)!;
      if (wordOne.length < 6 || wordOne.length >= 10) {
        continue;
      }
      const wordTwo = randItem(wordsList)!;
      if (wordTwo.length < 6 || wordTwo.length >= 10) {
        continue;
      }
      const wordOneValue = evaluateWordValue(wordOne);
      const wordTwoValue = evaluateWordValue(wordTwo);

      if (
        wordOneValue.startValue > wordTwoValue.startValue
        && wordOneValue.startValue > 1500
        && wordTwoValue.endValue > 1500
      ) {
        topWord = wordToString(wordOne, wordOneValue.startPairs);
        bottomWord = wordToString(wordTwo, wordTwoValue.endPairs);
        break;
      }
      if (
        wordTwoValue.startValue > wordOneValue.startValue
        && wordTwoValue.startValue > 1500
        && wordOneValue.endValue > 1500
      ) {
        topWord = wordToString(wordTwo, wordTwoValue.startPairs);
        bottomWord = wordToString(wordOne, wordOneValue.endPairs);
        break;
      }
    }

    return [topWord, bottomWord] as const;
  }

  function getWordPair(word1: string, word2: string, preserveOrder: boolean) {
    let topWord;
    let bottomWord;

    if (!allWords.check(word1)) {
      throw new Error("Word 1 is not in dictionary");
    }
    if (!allWords.check(word2)) {
      throw new Error("Word 2 is not in dictionary");
    }
    if (word1.length < 6 || word1.length >= 12) {
      throw new Error("Word 1 is not between 6 and 12 characters");
    }
    if (word2.length < 6 || word2.length >= 12) {
      throw new Error("Word 2 is not between 6 and 12 characters");
    }
    const word1Value = evaluateWordValue(word1);
    const word2Value = evaluateWordValue(word2);
    if (
      word1Value.startValue + word1Value.endValue
        > word2Value.startValue + word2Value.endValue
      || preserveOrder
    ) {
      topWord = wordToString(word1, word1Value.startPairs);
      bottomWord = wordToString(word2, word2Value.endPairs);
    } else {
      topWord = wordToString(word2, word2Value.startPairs);
      bottomWord = wordToString(word1, word1Value.endPairs);
    }

    return [topWord, bottomWord] as const;
  }

  function wordToString(word: string, pairs: number[]) {
    let string = "";
    for (let i = 0; i < word.length; i++) {
      if (pairs.includes(i)) {
        string += word[i] + word[i + 1];
        i++;
      } else {
        string += word[i];
      }
      string += "-";
    }
    string = string.substring(0, string.length - 1);
    return string;
  }
  // inspired by https://stackoverflow.com/questions/64010126/get-pseudo-random-item-with-given-probability
  function randomWeightedIndex(
    /** Array of probabilities from 0.0 to 1.0 - must sum up to 1.0 */
    items: number[],
  ) {
    const rnd = Math.random();
    let accumulator = 0;
    for (let i = 0; i < items.length; i++) {
      accumulator += items[i];
      if (rnd < accumulator) {
        return i;
      }
    }
  }

  function randomWeightedKey(
    /** Map of probabilities from 0.0 to 1.0 - must sum up to 1.0 */
    items: Map<string, number>,
  ) {
    const rnd = Math.random();
    let accumulator = 0;
    for (const [k, v] of items) {
      accumulator += v;
      if (rnd < accumulator) {
        return k;
      }
    }
  }

  function randInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function randIndex(arr: readonly unknown[]) {
    return arr.length ? Math.floor(Math.random() * arr.length) : undefined;
  }

  function randItem<T>(arr: T[]) {
    return arr.length ? arr[randIndex(arr)!] : undefined;
  }

  const isWordInDict = (s: string) => wordsSet.has(s);

  function matchingTilesInWord(
    word: string,
    tilesInHand: readonly string[],
    joiningIndexInWord: number,
    isJoiningTileDouble: boolean,
  ) {
    // null represents part of word that has already been filled
    const usedTiles: (number | null)[] = [];

    for (let index = 0; index < word.length; index++) {
      if (joiningIndexInWord === index) {
        if (isJoiningTileDouble) {
          index++;
        }
        usedTiles.push(null);
        continue;
      }
      const matchingPairTileIdx = tilesInHand.findIndex(
        (t) => t === word[index] + word[index + 1],
      );
      if (
        matchingPairTileIdx !== -1
        && !usedTiles.includes(matchingPairTileIdx)
      ) {
        usedTiles.push(matchingPairTileIdx);
        index += 1;
        continue;
      }
      const matchingTileIdx = tilesInHand.findIndex((t) => t === word[index]);
      if (matchingTileIdx !== -1 && !usedTiles.includes(matchingTileIdx)) {
        usedTiles.push(matchingTileIdx);
        continue;
      }
      return null;
    }

    if (!usedTiles.length) {
      return null;
    }

    return usedTiles;
  }

  function addFirstVerticalWord(
    tiles: readonly string[],
    state: Immutable<GameState>,
    bannedStartX: readonly number[],
  ) {
    const availableTileIndexes = Array.from(getAvailableTiles(state));
    const availableTiles = availableTileIndexes.map((id) => tiles[id]);
    const topWord = state.board[0];
    let matchingTiles: (number | null)[] | null = null;
    let joiningTileIndexInWord: number = -1;

    let numAttempts = 0;
    while (matchingTiles == null) {
      numAttempts++;
      if (numAttempts > 100) {
        return null;
      }
      while (true) {
        const currentWord = randItem(allowedVerticalWords)!;
        const firstLetter = currentWord[0];
        const firstTwoLetters = currentWord[0] + currentWord[1];
        joiningTileIndexInWord = topWord.indexOf(firstTwoLetters);
        if (
          joiningTileIndexInWord !== -1
          && !bannedStartX.includes(joiningTileIndexInWord)
        ) {
          matchingTiles = matchingTilesInWord(
            currentWord,
            availableTiles,
            0,
            true,
          );
        }
        joiningTileIndexInWord = topWord.indexOf(firstLetter);
        if (
          joiningTileIndexInWord === -1
          || bannedStartX.includes(joiningTileIndexInWord)
        ) {
          continue;
        }
        matchingTiles = matchingTilesInWord(
          currentWord,
          availableTiles,
          0,
          false,
        );
        break;
      }
    }

    state = addTileBatch(
      tiles,
      true,
      state,
      (function* () {
        for (let i = 0; i < matchingTiles.length; i++) {
          if (matchingTiles[i] == null) {
            continue;
          }
          yield {
            x: joiningTileIndexInWord,
            y: i,
            id: availableTileIndexes[matchingTiles[i]!],
          };
        }
      })(),
    );

    return {
      state,
      linkYStart:
        matchingTiles.length < 4
          ? matchingTiles.length - 1
          : matchingTiles.length - 2,
      linkYEnd: matchingTiles.length - 1,
      linkX: joiningTileIndexInWord,
      type: "first_vertical" as const,
      tiles,
    };
  }

  function addHorizontalWord(
    tiles: readonly string[],
    state: Immutable<GameState>,
    linkYStart: number,
    linkYEnd: number,
    linkX: number,
  ) {
    const initialTilesInHand: ReadonlyArray<number> = Array.from(
      getAvailableTiles(state),
    );
    const initialTileStrsInHand: ReadonlyArray<string> = initialTilesInHand.map(
      (id) => tiles[id],
    );

    let numAttempts = 0;
    while (true) {
      if (numAttempts > MAX_ADD_WORD_ATTEMPTS) {
        return null;
      }
      numAttempts++;
      const currentWord = randItem(allowedHorizontalWords)!;
      const y = randInt(linkYStart, linkYEnd);
      const linkTile = state.board[y][linkX];
      if (linkTile == null) {
        throw new Error("linkTile should not be null");
      }
      const indexInWord = currentWord.indexOf(linkTile);
      if (indexInWord < 0) {
        continue;
      }
      const matchingTiles = matchingTilesInWord(
        currentWord,
        initialTileStrsInHand,
        indexInWord,
        linkTile.length === 2,
      );
      if (!matchingTiles) {
        continue;
      }
      const linkPointInTiles = matchingTiles.findIndex((v) => v == null);
      if (linkPointInTiles < 0) {
        continue;
      }
      const startX = linkX - linkPointInTiles;
      const endX = startX + matchingTiles.length - 1;
      if (startX < 0 || endX >= state.board[0].length) {
        continue;
      }
      state = addTileBatch(
        tiles,
        true,
        state,
        (function* () {
          let i = 0;
          for (let x = startX; x <= endX; x++) {
            const matchingTile = matchingTiles[i];
            if (matchingTile != null) {
              yield { y, x, id: initialTilesInHand[matchingTile] };
            }
            i++;
          }
        })(),
      );
      return {
        state,
        type: "horizontal" as const,
        tiles,
        linkY: y,
        linkXStart: startX,
        linkXEnd: endX,
      };
    }
  }

  function addVerticalWord(
    tiles: readonly string[],
    state: Immutable<GameState>,
    linkY: number,
    linkXStart: number,
    linkXEnd: number,
    possibleEndingWords: readonly string[][],
  ) {
    const initialTilesInHand: ReadonlyArray<number> = Array.from(
      getAvailableTiles(state),
    );
    const initialTileStrsInHand: ReadonlyArray<string> = initialTilesInHand.map(
      (id) => tiles[id],
    );

    const safeXPositions = (() => {
      const positions: number[] = [];
      for (let x = linkXStart; x <= linkXEnd; x++) {
        const isSafe = (() => {
          if (state.board[linkY - 1][x] != null) {
            return false;
          }
          for (let y = linkY + 1; y < state.board.length - 1; y++) {
            if (
              state.board[y][x] != null
              || state.board[y][x - 1] != null
              || state.board[y][x + 1] != null
            ) {
              return false;
            }
          }
          return true;
        })();
        if (isSafe) {
          positions.push(x);
        }
      }
      return positions;
    })();

    if (!safeXPositions.length) {
      return null;
    }

    // TODO: Don't always try immediately winning
    const tryWinning = true;
    if (tryWinning) {
      for (const x of safeXPositions) {
        const linkTile = assertExists(state.board[linkY][x]);
        for (const word of possibleEndingWords[x]) {
          const indexInWord = word.indexOf(linkTile);
          if (indexInWord < 0) {
            continue;
          }
          const matchingTiles = matchingTilesInWord(
            word,
            initialTileStrsInHand,
            indexInWord,
            linkTile.length === 2,
          );
          if (!matchingTiles) {
            continue;
          }
          const linkPointInTiles = matchingTiles.findIndex((v) => v == null);
          if (linkPointInTiles < 0) {
            continue;
          }
          const startY = linkY - linkPointInTiles;
          const endY = startY + matchingTiles.length - 1;
          if (endY !== state.board.length - 2) {
            continue;
          }

          if (
            linkPointInTiles !== 0
            && (state.board[startY][x + 1] != null
              || state.board[startY][x - 1] != null
              || startY < 2)
          ) {
            return null;
          }

          state = addTileBatch(
            tiles,
            (w) => wordsSet.has(w),
            state,
            (function* () {
              let i = 0;
              for (let y = startY; y <= endY; y++) {
                const matchingTile = matchingTiles[i];
                if (matchingTile != null) {
                  yield { y, x, id: initialTilesInHand[matchingTile] };
                }
                i++;
              }
            })(),
          );

          if (!state.derivedState.hasWon) {
            // Something went wrong, trash the thing
            console.log("Final state of candidate board is invalid");
            return null;
          }
          return { state, type: "win" as const, tiles };
        }
      }
      return null;
    }

    let numAttempts = 0;
    while (true) {
      if (numAttempts > MAX_ADD_WORD_ATTEMPTS) {
        return null;
      }
      numAttempts++;
      const currentWord = randItem(allowedVerticalWords)!;
      const x = randItem(safeXPositions)!;

      const linkTile = assertExists(state.board[linkY][x]);
      const indexInWord = currentWord.indexOf(linkTile);
      if (indexInWord < 0) {
        continue;
      }
      const matchingTiles = matchingTilesInWord(
        currentWord,
        initialTileStrsInHand,
        indexInWord,
        linkTile.length === 2,
      );
      if (!matchingTiles) {
        continue;
      }
      const linkPointInTiles = matchingTiles.findIndex((v) => v == null);
      if (linkPointInTiles < 0) {
        continue;
      }
      const startY = linkY - linkPointInTiles;
      const endY = startY + matchingTiles.length - 1;
      if (
        startY < 0
        || endY >= state.board.length - 2
        || endY <= linkY + 2
        || state.board[startY][x - 1] != null
        || state.board[startY][x + 1]
        || (startY <= linkY && state.board[startY - 1][x] != null)
      ) {
        continue;
      }
      state = addTileBatch(
        tiles,
        true,
        state,
        (function* () {
          let i = 0;
          for (let y = startY; y <= endY; y++) {
            const matchingTile = matchingTiles[i];
            if (matchingTile != null) {
              yield { y, x, id: initialTilesInHand[matchingTile] };
            }
            i++;
          }
        })(),
      );
      return { state, type: "vertical" as const, tiles };
    }
  }

  function splitTiles(tiles: readonly string[]) {
    const tilesAsIndexes = tiles.map((_, i) => i);
    const splitPoint = 8;
    return {
      availableTiles: tilesAsIndexes.slice(0, splitPoint),
      upcomingTiles: tilesAsIndexes.slice(splitPoint),
    };
  }

  function createInitialState(initialBoard: Immutable<Board>) {
    const doubleLetterChance = 0.2;
    const randomLetterChance = 0.3;
    const splitAlphabet = alphabet.split("");
    let tiles: string[] = new Array(28)
      .fill(0)
      .map(() =>
        Math.random() < doubleLetterChance
          ? randomWeightedKey(pairFreq)!
          : (Math.random() < randomLetterChance
              ? randItem(splitAlphabet)
              : alphabet[randomWeightedIndex(charFreq)!])!,
      );
    tiles = tiles.map((tile) => (tile === "q" ? "qu" : tile));
    let lastVowel = 0;
    let lastAorE = 0;
    const vowels = ["a", "e", "i", "o", "u"];
    for (let i = 0; i < tiles.length; i++) {
      if (i > lastVowel + 4) {
        const replacedTileIndex = randInt(i - 3, i);
        const chosenVowel = randItem(vowels);
        tiles[replacedTileIndex] = chosenVowel!;
        lastVowel = replacedTileIndex;
        if (chosenVowel === "a" || chosenVowel === "e") {
          lastAorE = replacedTileIndex;
        }
      }
      if (i >= lastAorE + 7) {
        const replacedTileIndex = randInt(i - 7, i);
        if (replacedTileIndex % 2 === 0) {
          tiles[replacedTileIndex] = "a";
        } else {
          tiles[replacedTileIndex] = "e";
        }
        lastAorE = replacedTileIndex;
      }

      if (vowels.some((v) => tiles[i].includes(v))) {
        lastVowel = i;
        if (tiles[i] === "a" || tiles[i] === "e") {
          lastAorE = i;
        }
      }
    }

    // o nichan this sugoi little function makes sure you have at least one double tile in the starting hand desu ne.
    let anyDoubles = false;
    for (let i = 0; i < 8; i++) {
      if (tiles[i].length === 2) {
        anyDoubles = true;
        break;
      }
    }
    if (!anyDoubles) {
      tiles[randInt(0, 7)] = randomWeightedKey(pairFreq)!;
    }

    const initialState: Immutable<GameState> = {
      board: initialBoard,
      derivedState: getDerivedState(isWordInDict, initialBoard),
      tileIndexCap: 8,
      usedTilesMap: 0,
    };

    return {
      initialState,
      tiles: tiles as readonly string[],
      type: "initial" as const,
    };
  }

  type ActionResult =
    | ReturnType<typeof createInitialState>
    | ReturnType<typeof addFirstVerticalWord>
    | ReturnType<typeof addHorizontalWord>
    | ReturnType<typeof addVerticalWord>;

  function next(
    prev: ActionResult,
    bannedStartX: number[],
    possibleEndingWords: readonly string[][],
  ): Extract<ActionResult, { type: "win" }> | null {
    const action = (() => {
      switch (prev?.type) {
        case "initial":
          return addFirstVerticalWord(
            prev.tiles,
            prev.initialState,
            bannedStartX,
          );
        case "first_vertical":
          return addHorizontalWord(
            prev.tiles,
            prev.state,
            prev.linkYStart,
            prev.linkYEnd,
            prev.linkX,
          );
        case "horizontal":
          return addVerticalWord(
            prev.tiles,
            prev.state,
            prev.linkY,
            prev.linkXStart,
            prev.linkXEnd,
            possibleEndingWords,
          );
        case "vertical":
          throw new Error("TODO");
        case "win":
          return prev;
      }
      return null;
    })();
    if (action?.type === "win") {
      return action;
    }
    return action === null
      ? null
      : next(action, bannedStartX, possibleEndingWords);
  }

  function generatePuzzle(topWord: string[], bottomWord: string[]) {
    const initialBoard: Immutable<Board> = setupBoard(topWord, bottomWord);
    const possibleEndingWords = initialBoard[initialBoard.length - 1]!.map(
      (tile) =>
        wordsList
          .filter((word) => word.endsWith(assertExists(tile)))
          // Omit chars in ending tile
          .map((word) =>
            word.substring(0, word.length - (tile!.length === 2 ? 2 : 1)),
          ),
    );

    while (true) {
      const bannedStartX: number[] = [];
      const initialState = createInitialState(initialBoard);
      const res1 = next(initialState, bannedStartX, possibleEndingWords);
      if (res1?.type === "win") {
        // Verify that puzzle can be solved from a different starting point
        const firstStartX = res1.state.board[1].findIndex((t) => t != null);
        if (firstStartX === -1) {
          throw new Error("no first tile, Bucko!");
        }
        bannedStartX.push(firstStartX);
        const res2 = next(initialState, bannedStartX, possibleEndingWords);
        if (res2?.type !== "win") {
          continue;
        }
        return { board: res2.state.board, tiles: res2.tiles };
      }
    }
  }

  const generateRandomPuzzle: GeneratePuzzleFn = (
    word1,
    word2,
    preserveOrder,
  ) => {
    console.time("Puzzle generation");

    const [topWord, bottomWord] = (
      word1 && word2
        ? getWordPair(word1, word2, !!preserveOrder)
        : getRandomWordPair()
    ).map((w) => w.split("-"));
    const puzzle = generatePuzzle(topWord, bottomWord);
    const { availableTiles, upcomingTiles } = splitTiles(puzzle.tiles);
    const startingTiles = availableTiles.map((t) => puzzle.tiles[t]);
    const remainingTiles = upcomingTiles.map((t) => puzzle.tiles[t]);
    const spec: PuzzleSpec = {
      id: customSerialization(topWord, bottomWord, [
        ...startingTiles,
        ...remainingTiles,
      ]).substring(1),
      topWord,
      bottomWord,
      startingTiles,
      remainingTiles,
    };
    console.timeEnd("Puzzle generation");
    return spec;
  };

  return { generateRandomPuzzle };
}

export type GeneratePuzzleFn = (
  word1?: string,
  word2?: string,
  preserveOrder?: boolean,
) => PuzzleSpec;
