import { create } from "mutative";

export type Immutable<T> =
  T extends ReadonlySet<infer I>
    ? ReadonlySet<I>
    : T extends Map<infer I, infer J>
      ? ReadonlyMap<I, J>
      : {
          readonly [P in keyof T]: Immutable<T[P]>;
        };

export type Writeable<T> =
  T extends ReadonlySet<infer I>
    ? Set<I>
    : T extends ReadonlyMap<infer I, infer J>
      ? Map<I, J>
      : { -readonly [P in keyof T]: Writeable<T[P]> };

function writeableClone<T>(v: T): Writeable<T> {
  return structuredClone(v) as Writeable<T>;
}

export function mutatedCopy<T>(
  original: T,
  mutator: (
    copy: Writeable<T> /** Helper for creating a mutable copy of another object, as fully mutable objects can't be connected to fully immutable objects */,
    cloneFn: typeof writeableClone,
  ) => unknown,
): T {
  return create(original, (d) => {
    mutator(d as Writeable<T>, writeableClone);
  });
}
