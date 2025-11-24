import { assertExists } from "./utils/assert";

type PuzzleSpecJSON = {
  day?: number;
  topWord: string[];
  bottomWord: string[];
  startingTiles: string[];
  remainingTiles: string[];
};

export type PuzzleSpec = PuzzleSpecJSON & { id: string };

const {
  __fetchPuzzleWeek: fetchPuzzleWeek,
  __getDayAndWeek: getDayAndWeek,
  __getWeekFromDay: getWeekFromDay,
  __dailyEpoch: dailyEpoch,
  __normalizeDay: normalizeDay,
  __normalizeWeek: normalizeWeek,
  __getPuzzleBank: getPuzzleBank,
} = window as unknown as {
  __fetchPuzzleWeek: (week: number) => Promise<PuzzleSpecJSON[]>;
  __getDayAndWeek: () => { week: number; day: number };
  __getWeekFromDay: (day: number, normalize: boolean) => number;
  __getPuzzleBank: (week: number, isBlitz?: boolean) => number;
  __normalizeDay: (day: number) => number;
  __normalizeWeek: (week: number) => number;
  __dailyEpoch: number;
};

export { getDayAndWeek };

export async function getDailyPuzzle(): Promise<PuzzleSpec> {
  const { day, week } = getDayAndWeek();
  const puzzleWeek = await fetchPuzzleWeek(week);
  return {
    ...assertExists(puzzleWeek.find((p) => p.day === normalizeDay(day))),
    day,
    id: day.toString(),
  };
}

export async function getPuzzle(day: number): Promise<PuzzleSpec> {
  const week = getWeekFromDay(day, false);
  const puzzleWeek = await fetchPuzzleWeek(week);
  return {
    ...assertExists(puzzleWeek.find((p) => p.day === normalizeDay(day))),
    day,
    id: day.toString(),
  };
}

export function getDailyPuzzleDate(day: number) {
  return new Date(
    dailyEpoch +
      (day - 1) * (1000 * 60 * 60 * 24) +
      new Date().getTimezoneOffset() * 60000,
  );
}

const timedEpoch = 1730383200000 + 600 * 60000;

export function getTimedPuzzleDate(day: number) {
  return new Date(
    timedEpoch +
      (day - 1) * (1000 * 60 * 60 * 24) +
      new Date().getTimezoneOffset() * 60000,
  );
}

export function getTimedDay() {
  return (
    Math.max(
      0,
      Math.floor(
        (new Date().getTime() -
          new Date().getTimezoneOffset() * 60000 -
          timedEpoch) /
          1000 /
          60 /
          60 /
          24,
      ),
    ) + 1
  );
}

export async function getTimedPuzzle(day: number): Promise<PuzzleSpec> {
  const rawWeek = getWeekFromDay(day, false);
  const week = normalizeWeek(rawWeek);
  const puzzleWeekTimed = (await (
    await fetch(`/${getPuzzleBank(rawWeek, true)}/${week}.json`)
  ).json()) as PuzzleSpecJSON[];
  return {
    ...assertExists(puzzleWeekTimed.find((p) => p.day === normalizeDay(day))),
    id: day.toString() + "b",
    day,
  };
}

export function getPracticePuzzle(): PuzzleSpec {
  return {
    id: "practice",
    topWord: ["p", "ra", "c", "ti", "c", "e"],
    bottomWord: ["p", "e", "r", "f", "e", "ct"],
    startingTiles: ["c", "m", "i", "e", "et", "k", "d", "r"],
    remainingTiles: [
      "a",
      "u",
      "a",
      "c",
      "ta",
      "t",
      "r",
      "w",
      "a",
      "p",
      "c",
      "e",
      "co",
      "e",
      "or",
      "il",
      "se",
      "si",
      "i",
      "pu",
    ],
  };
}
