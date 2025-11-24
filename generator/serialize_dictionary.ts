import fs from "fs";
import { Trie, TrieNode } from "trie-typed";

const dictFileToWordArr = (path: string) =>
  fs
    .readFileSync("./generator/dictionaries/" + path)
    .toString()
    .split("\n")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 3);

const wordsList = (() => {
  const words = new Set<string>();
  for (const path of [/* REDACTED */]) {
    for (const word of dictFileToWordArr(path)) {
      words.add(word);
    }
  }
  for (const slur of dictFileToWordArr("slurs.txt")) {
    words.delete(slur);
  }
  return Array.from(words);
})();

// const wordsList = `test
// and
// tea
// teas
// tests
// tester`;

const trie = new Trie();

for (const word of wordsList) {
  trie.add(word);
}

// 00000001 == 1
// push above to the left 5 times:
// 00100000 == 32
// 01000000 == 64
// 10000000 == 128
const wordEndBit = 1 << 5;
const trieEndBit = 1 << 6;

function byteSerializeNode(node: TrieNode, arr: number[] = []) {
  for (const [k, v] of node.children) {
    arr.push(
      v.children.size === 0
        ? (k.charCodeAt(0) - 97) | wordEndBit
        : v.isEnd
          ? (k.charCodeAt(0) - 97) | wordEndBit
          : k.charCodeAt(0) - 97,
    );
    byteSerializeNode(v, arr);
    arr.push(trieEndBit);
  }
  return arr;
}

function compressByteSerializeNode(list: number[]) {
  const newArray: number[] = [];
  let sixtyFours = 0;
  for (const value of list) {
    if (value & trieEndBit) {
      sixtyFours += 1;
    } else {
      if (sixtyFours != 0) {
        newArray.push(trieEndBit | sixtyFours);
        sixtyFours = 0;
      }
      newArray.push(value);
    }
  }
  return newArray.map((n) => String.fromCharCode(n)).join("");
}

const serialized = compressByteSerializeNode(byteSerializeNode(trie.root));

// This is written as a plaintext file to increase likelihood of gzip/brotli compression being applied (as this benefits from it)
fs.writeFileSync("./src/serialised_dict.txt", serialized);
fs.writeFileSync(
  "./generator/dictionaries/_derived_words_list.txt",
  wordsList.join("\n"),
);

// Also serialize common words (for infinite mode)
const commonWords = new Trie();
const generatorProhibitedWords = new Set(
  dictFileToWordArr("generator_prohibited_words.txt"),
);
for (const word of dictFileToWordArr("tenKWords.txt")) {
  // Only allow words that are in full dictionary
  if (trie.has(word) && !generatorProhibitedWords.has(word)) {
    commonWords.add(word);
  }
}
fs.writeFileSync(
  "./src/serialised_common_words.txt",
  compressByteSerializeNode(byteSerializeNode(commonWords.root)),
);
fs.writeFileSync(
  "./generator/dictionaries/_derived_common_words.txt",
  commonWords.getWords(undefined, undefined, true).join("\n"),
);
