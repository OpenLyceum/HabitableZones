/**
 * habitabilityTimeline.ts
 *
 * Where a planet sits relative to the habitable zone over its star's whole life. The timeline's
 * position curve and color strip both come from these functions, so they agree with each other
 * and with CircumstellarModel.planetStatusProperty.
 */
import { classifyPlanetDistance, type PlanetStatus } from "./CircumstellarModel.js";
import { effectivePlanetDistanceAU } from "./planetEvolution.js";
import { interpolateDataPoints, luminosity } from "./StarEvolution.js";
import type { StarDataPoint, StarRecord } from "./shzStars.js";

/** Habitable-zone edges for a star of 1 L☉, AU. */
type HzLimits = { readonly inner: number; readonly outer: number };

export type StatusInterval = { readonly start: number; readonly end: number; readonly status: PlanetStatus };

/** Halvings used to locate a status change inside one catalog interval. */
const BISECTION_STEPS = 40;

function statusAt(point: StarDataPoint, star: StarRecord, initialDistanceAU: number, limits: HzLimits): PlanetStatus {
  const rootLuminosity = Math.sqrt(luminosity(point));
  return classifyPlanetDistance(
    effectivePlanetDistanceAU(initialDistanceAU, star.mass, point.mass),
    rootLuminosity * limits.inner,
    rootLuminosity * limits.outer,
  );
}

/**
 * The planet's position between the zone edges on a log-distance scale: 0 at the outer (cold)
 * edge, 1 at the inner (hot) edge, outside 0–1 when the planet is out of the zone.
 */
export function zonePosition(
  point: StarDataPoint,
  star: StarRecord,
  initialDistanceAU: number,
  limits: HzLimits,
): number {
  const outerAU = Math.sqrt(luminosity(point)) * limits.outer;
  const distanceAU = effectivePlanetDistanceAU(initialDistanceAU, star.mass, point.mass);
  return Math.log(outerAU / distanceAU) / Math.log(limits.outer / limits.inner);
}

/** Continuous stretches of one status, from age 0 to `endTimeMyr` (or the end of the track). */
export function computeStatusIntervals(
  star: StarRecord,
  initialDistanceAU: number,
  limits: HzLimits,
  endTimeMyr: number,
): StatusInterval[] {
  const first = star.dataTable[0];
  const lastTime = Math.min(endTimeMyr, star.timespan);
  if (first === undefined || lastTime <= first.time) {
    return [];
  }

  const intervals: StatusInterval[] = [];
  let status = statusAt(first, star, initialDistanceAU, limits);
  let start = first.time;
  const changeStatus = (time: number, nextStatus: PlanetStatus): void => {
    if (time > start) {
      intervals.push({ start, end: time, status });
    }
    start = time;
    status = nextStatus;
  };

  for (let i = 1; i < star.dataTable.length; i++) {
    const a = star.dataTable[i - 1];
    const b = star.dataTable[i];
    if (a === undefined || b === undefined || a.time >= lastTime) {
      break;
    }
    const endStatus = statusAt(b, star, initialDistanceAU, limits);
    // A steep segment can pass right through the zone, so keep going until its end status is reached.
    let low = a.time;
    while (status !== endStatus) {
      let high = b.time;
      let highStatus = endStatus;
      for (let step = 0; step < BISECTION_STEPS; step++) {
        const middle = (low + high) / 2;
        const middleStatus = statusAt(interpolateDataPoints(a, b, middle), star, initialDistanceAU, limits);
        if (middleStatus === status) {
          low = middle;
        } else {
          high = middle;
          highStatus = middleStatus;
        }
      }
      if (high >= lastTime) {
        break;
      }
      changeStatus(high, highStatus);
      low = high;
    }
  }
  intervals.push({ start, end: lastTime, status });
  return intervals;
}
