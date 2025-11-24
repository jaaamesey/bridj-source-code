export function assertExists<T>(v: T) {
  if (v == null) {
    throw new Error("Expected value to not be null");
  }
  return v;
}
