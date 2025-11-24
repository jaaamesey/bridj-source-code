import { Board, gridHeight, gridWidth } from "../game";
import { Immutable } from "../utils/immutable";

export function serializeSolution(
  id: string,
  board: Immutable<Board>,
  scoringTiles: ReadonlySet<`${number}-${number}`>,
  score: number,
) {
  let serialized = "";
  board.forEach((row, y) => {
    row.forEach((v, x) => {
      if (v === "*") {
        serialized += "_";
        return;
      }
      if (!v) {
        serialized += "1";
        return;
      } else if (v.length == 2) {
        v = "-" + v;
      }
      if (scoringTiles.has(`${y}-${x}`)) {
        serialized += v?.toLowerCase();
      } else {
        serialized += v.toUpperCase();
      }
    });
  });
  let compressed = "";
  let numBlank = 0;
  for (let i = 0; i < serialized.length; i++) {
    const c = serialized[i];
    if (c === "1") {
      numBlank++;
    } else {
      if (numBlank > 0) {
        compressed += numBlank;
        numBlank = 0;
      }
      compressed += c;
    }
  }
  compressed += toBase62(score);
  const day = (() => {
    // Apparently, parseInt still works for strings like "107b"
    const d = parseInt(id, 10);
    return isNaN(d) ? 0 : d;
  })();
  let obfuscated = "";
  for (let i = 0; i < compressed.length; i++) {
    const c = compressed[i];
    obfuscated += caesarCipherChar(c, day + i);
  }
  obfuscated = [...obfuscated].reverse().join("");
  return `#${id}/${obfuscated}`;
}

export function deserializeSolutionHash(hashStr: string) {
  const [hashAndId, reversedObfuscatedSolution] = hashStr.split("/");
  const id = hashAndId.substring(1);
  const day = (() => {
    const d = parseInt(id, 10);
    return isNaN(d) ? 0 : d;
  })();
  const obfuscated = [...reversedObfuscatedSolution].reverse().join("");
  let compressed = "";
  for (let i = 0; i < obfuscated.length; i++) {
    const c = obfuscated[i];
    compressed += caesarCipherChar(c, day + i, true);
  }
  const scoringTiles = new Set<`${number}-${number}`>();
  const board: Board = [];
  for (let i = 0; i < gridHeight; i++) {
    board.push([]);
  }
  let i = 0;
  let emptySpaces = 0;
  for (let y = 0; y < gridHeight; y++) {
    for (let x = 0; x < gridWidth; x++) {
      const tileStart: string = compressed[i];
      if (emptySpaces > 0) {
        board[y][x] = null;
        emptySpaces--;
        if (emptySpaces == 0) {
          i++;
          continue;
        }
        continue;
      }
      if (tileStart === "_") {
        board[y][x] = "*";
        i++;
      } else if (isNaN(parseInt(tileStart))) {
        if (tileStart === "-") {
          board[y][x] =
            `${compressed[i + 1]}${compressed[i + 2]}`.toLowerCase();
          if (compressed[i + 1] === compressed[i + 1].toLowerCase()) {
            scoringTiles.add(`${y}-${x}`);
          }
          i += 3;
        } else {
          board[y][x] = compressed[i].toLowerCase();
          if (compressed[i] === compressed[i].toLowerCase()) {
            scoringTiles.add(`${y}-${x}`);
          }
          i++;
        }
      } else {
        emptySpaces = parseInt(tileStart);
        board[y][x] = null;
        emptySpaces--;
        if (emptySpaces === 0) {
          i++;
        }
      }
    }
  }
  const score = fromBase62(compressed.substring(i));
  return {
    id,
    day,
    board,
    scoringTiles,
    score: isNaN(score) ? undefined : score,
  };
}

const base10To62 =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function toBase62(n: number) {
  const isNegative = n < 0;
  n = Math.abs(n);
  let str = "";
  while (n > 0) {
    str = base10To62[n % 62] + str;
    n = Math.floor(n / 62);
  }
  return isNegative ? "-" + str : str;
}

function fromBase62(str: string) {
  let isNegative = false;
  let n = 0;
  for (let i = 0; i < str.length; i++) {
    if (str[i] == "-") {
      isNegative = !isNegative;
      continue;
    }
    n += base10To62.indexOf(str[i]) * Math.pow(62, str.length - i - 1);
  }
  return isNegative ? -n : n;
}

export function caesarCipherChar(char: string, shift: number, decrypt = false) {
  const s = decrypt ? (26 - shift) % 26 : shift;
  const n = s > 0 ? s : 26 + (s % 26);
  const c = char.charCodeAt(0);
  if (c >= 65 && c <= 90) {
    return String.fromCharCode(((c - 65 + n) % 26) + 65);
  }
  if (c >= 97 && c <= 122) {
    return String.fromCharCode(((c - 97 + n) % 26) + 97);
  }
  return char;
}
