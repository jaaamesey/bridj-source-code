import { PuzzleSpec, getDayAndWeek, getTimedDay } from "./puzzle";
import styles from "./puzzle_modes.module.css";
import { readPersistentState } from "./puzzle_persistence";

export type PuzzleConfig = {
  canShare?: boolean;
  canRetry?: boolean;
  revealAllTiles?: boolean;
  allowUnlimitedUndos?: boolean;
  useTimer?: boolean;
  showFireEffect?: boolean;
  // TODO: Do we really need this?
  shareLinkPathname?: string;
  singleAttempt?: boolean;
  isMainDailyPuzzle?: boolean;
  rootOverrideClass?: string;
  containerClass?: string;
  getBelowLogoText: ((puzzle: PuzzleSpec) => string) | null;
  getRetryUrl?: (puzzle: PuzzleSpec) => string;
  getOriginalSolutionUrl?: (puzzle: PuzzleSpec) => string;
  handleRedirectToPathname?: (id: string) => string | undefined;
};

// TODO: Consider moving to index.tsx (or moving more of index.tsx into here)
const _configs = {
  daily: {
    canShare: true,
    getBelowLogoText: null,
    getRetryUrl: ({ day }) => `/retry/${day}`,
    singleAttempt: true,
    isMainDailyPuzzle: true,
  },
  archive: {
    canShare: true,
    getBelowLogoText: ({ day }) => `Archive: Day #${day}`,
    getRetryUrl: ({ day }) => `/retry/${day}`,
    singleAttempt: true,
    rootOverrideClass: styles.rootOverrideArchive,
    containerClass: styles.archive,
  },
  retry: {
    canRetry: true,
    getBelowLogoText: ({ day }) => `Retrying Day #${day}`,
    getRetryUrl: ({ day }) => `/retry/${day}`,
    getOriginalSolutionUrl: ({ day, id }) =>
      day === getDayAndWeek().day &&
      readPersistentState(id)?.gameState.derivedState.hasWon
        ? "/today"
        : `/archive/${day}`,
    rootOverrideClass: styles.rootOverrideRetry,
    containerClass: styles.retry,
  },
  practice: {
    canRetry: true,
    getBelowLogoText: () => "Practice Mode",
    rootOverrideClass: styles.rootOverridePractice,
    containerClass: styles.practice,
  },
  custom: {
    canShare: true,
    canRetry: true,
    getBelowLogoText: () => "Custom Puzzle",
    shareLinkPathname: "custom",
    rootOverrideClass: styles.rootOverrideCustom,
    containerClass: styles.custom,
  },
  infinite: {
    canRetry: true,
    getBelowLogoText: () => "Infinite Mode",
    rootOverrideClass: styles.rootOverrideInfinite,
    containerClass: styles.infinite,
  },
  timeTrial: {
    canShare: true,
    singleAttempt: true,
    revealAllTiles: true,
    allowUnlimitedUndos: true,
    useTimer: true,
    showFireEffect: true,
    getBelowLogoText: ({ day, id }) =>
      "Blitz Mode" + (getTimedDay() === day ? "" : `: Puzzle #${id}`),
    handleRedirectToPathname: (id) =>
      !isNaN(parseInt(id)) && id.endsWith("b")
        ? "/blitz" + (getTimedDay() == parseInt(id) ? "" : `/${id}`)
        : undefined,
    rootOverrideClass: styles.rootOverrideTimeTrial,
    containerClass: styles.timeTrial,
  },
} as const satisfies Record<string, PuzzleConfig>;

export const puzzleConfigs: Readonly<
  Record<keyof typeof _configs, PuzzleConfig>
> = _configs;

export type PuzzleMode = keyof typeof puzzleConfigs;
