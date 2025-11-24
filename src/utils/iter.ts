export function count(iter: Iterable<unknown>) {
  let i = 0;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  for (const _ of iter) {
    i++;
  }
  return i;
}
