import { caesarCipherChar } from "./common/solution_serialization";
import { PuzzleSpec } from "./puzzle";

const customArray = "" // REDACTED

export function customSerialization(
  topWord: readonly string[],
  bottomWord: readonly string[],
  availableTiles: readonly string[],
) {
  const key = (topWord[4].charCodeAt(0) ^ 0) % 52;
  const allTiles = [...topWord, ...bottomWord, ...availableTiles]
    .map((t) => (t.length === 1 ? t.toLowerCase() : t.toUpperCase()))
    .join("");
  let obfuscated = "";
  for (let i = 0; i < allTiles.length; i++) {
    const c = allTiles[i];
    obfuscated += caesarCipherChar(c, key + i, false);
  }
  const keyChar = customArray[key];
  obfuscated = [...obfuscated].reverse().join("");
  return `#C${keyChar}-${obfuscated}`;
}

export function customDeserialization(hashStr: string): PuzzleSpec {
  const [serializedPuzzle] = hashStr.split("/");
  const [hashType, reversedhashedCustom] = serializedPuzzle.split("-");
  const hashedCustom = [...reversedhashedCustom].reverse();

  const topWord: string[] = [];
  const bottomWord: string[] = [];
  const startingTiles: string[] = [];
  const remainingTiles: string[] = [];

  const decryptKey = customArray.indexOf(hashType[2]);

  let tiles = 0;

  for (let i = 0; i < hashedCustom.length; i++) {
    let tile = caesarCipherChar(hashedCustom[i], decryptKey + i, true);

    if (hashedCustom[i] === hashedCustom[i].toUpperCase()) {
      tile = `${tile.toLowerCase()}${caesarCipherChar(
        hashedCustom[i + 1],
        decryptKey + i + 1,
        true,
      ).toLowerCase()}`;
      i++;
    }
    if (tiles < 6) {
      topWord.push(tile);
    } else if (tiles >= 6 && tiles < 12) {
      bottomWord.push(tile);
    } else if (tiles >= 12 && tiles < 20) {
      startingTiles.push(tile);
    } else {
      remainingTiles.push(tile);
    }
    tiles++;
  }
  return {
    id: customSerialization(topWord, bottomWord, [
      ...startingTiles,
      ...remainingTiles,
    ]),
    topWord,
    bottomWord,
    startingTiles,
    remainingTiles,
  };
}
