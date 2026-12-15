/**
 * Small maths of the home-made SVG charts of the live dashboard (no chart library):
 * a round top for the axis, its ticks, the points of a line and the percentages of the funnel.
 */

/** A round top for an axis holding max: 1, 2, 5 or 10 times a power of ten (at least 4). */
export function niceMax(max: number): number {
  if (max <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  for (const step of [1, 2, 5, 10]) {
    if (step * power >= max) return step * power;
  }
  return 10 * power;
}

/** Values of the horizontal grid lines: 0 … top in 4 equal parts. */
export function ticks(top: number, parts = 4): number[] {
  return Array.from({ length: parts + 1 }, (_, i) => Math.round((top * i) / parts * 100) / 100);
}

export interface Point {
  x: number;
  y: number;
}

/** Points of a series in a box (left, top, width, height), the first value on the left. */
export function linePoints(values: number[], top: number, box: { x: number; y: number; w: number; h: number }): Point[] {
  const n = values.length;
  return values.map((v, i) => ({
    x: round(box.x + (n <= 1 ? box.w : (box.w * i) / (n - 1))),
    y: round(box.y + box.h - (top === 0 ? 0 : (box.h * v) / top))
  }));
}

/** The "d" of an SVG path through the points. */
export function pathOf(points: Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
}

/** Share of the step before, in whole percent (null for the first step or after an empty step). */
export function stepPercent(value: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null;
  return Math.round((value / previous) * 100);
}

/** Indexes of the dates written under the axis: the first, the last and a few between. */
export function labelIndexes(count: number, wanted = 4): number[] {
  if (count <= 0) return [];
  if (count <= wanted) return Array.from({ length: count }, (_, i) => i);
  const out = new Set<number>();
  for (let i = 0; i < wanted; i++) out.add(Math.round((i * (count - 1)) / (wanted - 1)));
  return [...out];
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
