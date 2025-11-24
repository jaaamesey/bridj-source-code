import { getAuthHeaders, getUser } from "./auth";
import { GameState } from "./game";
import { Immutable } from "./utils/immutable";

const getPuzzleLocalStorageKey = (id: string) => `puzzle-${id}`;

// NOTE: Future schema versions should have a proper compatibility process
const schemaVersion = 5;
type PersistedState = Immutable<{
  gameState: GameState;
  undoStack: GameState[];
  revealedIndexCap: number;
  startTimestampMs: number | undefined;
  endTimestampMs: number | undefined;
  __version: number;
}>;

export const readPersistentState = (id: string) =>
  readSerializedPersistentState(
    localStorage.getItem(getPuzzleLocalStorageKey(id)),
  );

function readSerializedPersistentState(serialized: string | null) {
  try {
    if (!serialized) {
      return null;
    }
    const persistedState = JSON.parse(serialized, (_, value) => {
      if (typeof value === "object" && value != null) {
        if (value._t === "Map") {
          return new Map(value._v);
        }
        if (value._t === "Set") {
          return new Set(value._v);
        }
      }
      return value;
    });
    if (persistedState.__version !== schemaVersion) {
      console.warn(
        "Schema version mismatch: ",
        persistedState.__version,
        schemaVersion,
      );
      return null;
    }
    return persistedState as PersistedState;
  } catch (e) {
    console.error(e);
    return null;
  }
}

let queuedCloudSave: undefined | (() => void);
setInterval(() => {
  queuedCloudSave?.();
  queuedCloudSave = undefined;
}, 6000);
export function writePersistentState(
  id: string,
  state: Omit<PersistedState, "__version">,
) {
  try {
    const existingState = readPersistentState(id);
    if (existingState?.gameState.derivedState.hasWon) {
      console.warn("Winning solution already stored");
      return;
    }
    const data = JSON.stringify(
      {
        ...state,
        __version: schemaVersion,
      },
      (_, value) => {
        if (value instanceof Map) {
          return {
            _t: "Map",
            _v: Array.from(value.entries()),
          };
        }
        if (value instanceof Set) {
          return {
            _t: "Set",
            _v: Array.from(value.keys()),
          };
        }
        return value;
      },
    );
    localStorage.setItem(getPuzzleLocalStorageKey(id), data);
    if (getUser()) {
      const save = () =>
        fetch("https://bridj.link/api/puzzle_progress", {
          method: "PUT",
          body: JSON.stringify({
            id,
            hasWon: state.gameState.derivedState.hasWon,
            data,
          }),
          headers: getAuthHeaders(),
        });
      if (state.gameState.derivedState.hasWon) {
        save();
      } else {
        queuedCloudSave = save;
      }
    }
  } catch (e) {
    console.error(e);
  }
}

export async function pullPersistentState(id: string) {
  if (!getUser()) {
    return false;
  }
  try {
    const {
      puzzleProgress: { data, hasWon },
    } = await (
      (await (
        window as unknown as {
          __getEarlyCloudPuzzleProgressResponse: (
            n: string,
          ) => ReturnType<typeof fetch>;
        }
      ).__getEarlyCloudPuzzleProgressResponse(id)) ??
      (await fetch(`https://bridj.link/api/puzzle_progress?id=${id}`, {
        method: "GET",
        headers: getAuthHeaders(),
      }))
    ).json();

    if (typeof data !== "string" || typeof hasWon !== "boolean") {
      throw new Error("Unexpected response");
    }

    if (!readSerializedPersistentState(data)) {
      throw new Error("Failed to read");
    }

    const existingData = readPersistentState(id);
    if (existingData?.gameState.derivedState.hasWon && !hasWon) {
      console.info("Won locally but not remotely - will try to update remote.");
      writePersistentState(id, existingData);
      return false;
    }

    localStorage.setItem(getPuzzleLocalStorageKey(id), data);

    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}
