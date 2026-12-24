/**
 * diagramLabelLayout.ts
 *
 * Where the circumstellar diagram's labels go. Offsets are view pixels from the star, x to the
 * right and y down.
 */
import { Vector2 } from "scenerystack/dot";

/** Bands thinner than this get no label. */
const MIN_LABELED_BAND_PX = 8;

/**
 * The point where an orbit's name goes: 45° down the orbit, or where the orbit crosses the
 * lowest label row (`maxDropPx` below the star) when the 45° point would be lower than that.
 * The point is always on the orbit.
 */
export function orbitLabelOffset(orbitRadiusPx: number, maxDropPx: number): Vector2 {
  const drop = Math.min(orbitRadiusPx * Math.SQRT1_2, maxDropPx);
  return new Vector2(Math.sqrt(orbitRadiusPx ** 2 - drop ** 2), drop);
}

/**
 * Center of the habitable-zone label, or null when there is no room for it: above a band that
 * fits in the box, otherwise on the band where it crosses the top label row (`maxRisePx` above
 * the star), kept left of `maxCenterX`. A band that is only a few pixels wide, or that has left
 * the visible part of that row, gets no label.
 */
export function zoneLabelOffset(
  innerPx: number,
  outerPx: number,
  labelHeight: number,
  maxRisePx: number,
  maxCenterX: number,
): Vector2 | null {
  if (outerPx - innerPx < MIN_LABELED_BAND_PX) {
    return null;
  }
  const riseAboveBand = outerPx + labelHeight / 2 + 2;
  if (riseAboveBand <= maxRisePx) {
    return new Vector2(0, -riseAboveBand);
  }
  const crossing = (radiusPx: number): number => Math.sqrt(Math.max(0, radiusPx ** 2 - maxRisePx ** 2));
  if (crossing(innerPx) >= maxCenterX) {
    return null;
  }
  return new Vector2(Math.min(crossing((innerPx + outerPx) / 2), maxCenterX), -maxRisePx);
}
