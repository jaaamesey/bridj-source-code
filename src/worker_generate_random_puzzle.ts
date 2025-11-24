import { GeneratePuzzleFn, createGenerator } from "./generate_random_puzzle";

const generatePuzzle: (
  ...params: Parameters<GeneratePuzzleFn>
) => Promise<ReturnType<GeneratePuzzleFn>> = async (...params) => {
  const { generateRandomPuzzle } = await createGenerator();
  return generateRandomPuzzle(...params);
};

onmessage = function (e) {
  const params = e.data as GeneratePuzzleParams;
  generatePuzzle(...params)
    .then((res) => postMessage(res))
    .catch((e) => postMessage(e));
};

export type GeneratePuzzleParams = Parameters<GeneratePuzzleFn>;
export type GeneratePuzzleReturn = Error | ReturnType<GeneratePuzzleFn>;
