import dictUrl from "./serialised_dict.txt?url";
import commonWordsDictUrl from "./serialised_common_words.txt?url";

export const loadDict = memoize(async () => {
  const bin = new Uint8Array(await (await fetch(dictUrl)).arrayBuffer());

  const words = deserializeDict(bin);
  return {
    check: ((word: string) => words.has(word)) satisfies IsWordInDictFn,
    words,
  };
});

export const loadCommonWordsDict = memoize(async () => {
  const bin = new Uint8Array(
    await (await fetch(commonWordsDictUrl)).arrayBuffer(),
  );
  return deserializeDict(bin);
});

export type IsWordInDictFn = (word: string) => boolean;

function deserializeDict(bin: Uint8Array) {
  const words = new Set<string>();
  const prefixStack: string[] = [];
  for (const byte of bin) {
    if (byte > 64) {
      const regression = byte - 64;
      for (let i = 0; i < regression; i++) {
        prefixStack.pop();
      }
    } else if (byte >= 32) {
      const letter = String.fromCharCode(byte - 32 + 97);
      const priorLetters = prefixStack[prefixStack.length - 1] ?? "";
      prefixStack.push(priorLetters + letter);
      words.add(prefixStack[prefixStack.length - 1]);
    } else {
      const letter = String.fromCharCode(byte + 97);
      const priorLetters = prefixStack[prefixStack.length - 1] ?? "";
      prefixStack.push(priorLetters + letter);
    }
  }
  // Word "successful" should appear in both common and full dictionaries
  const sanityCheckWord = "successful";
  if (!words.has(sanityCheckWord)) {
    throw new Error(`Dictionary deserialisation failed: could not find word "${sanityCheckWord}"`);
  }
  return words;
}

function memoize<T>(fn: () => Promise<T>) {
  let cachedPromise: Promise<T> | undefined;
  return () => {
    if (!cachedPromise) {
      cachedPromise = fn().catch((e) => {
        cachedPromise = undefined;
        throw e;
      });
    }
    return cachedPromise;
  };
}
