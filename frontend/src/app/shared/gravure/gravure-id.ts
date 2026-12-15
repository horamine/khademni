let next = 0;

/** A unique id for a filter of a gravure: two scenes on one page must not share their grain. */
export function gravureId(prefix: string): string {
  next += 1;
  return `${prefix}-${next}`;
}
