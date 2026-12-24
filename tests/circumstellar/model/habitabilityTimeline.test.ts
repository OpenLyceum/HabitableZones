/**
 * The timeline's curve and color strip must tell the same story as the live planet status.
 */
import { describe, expect, it } from "vitest";
import {
  CircumstellarModel,
  HZ_COEFFICIENTS,
  type HzMode,
} from "../../../src/circumstellar/model/CircumstellarModel.js";
import { computeStatusIntervals, zonePosition } from "../../../src/circumstellar/model/habitabilityTimeline.js";
import { sampleStar } from "../../../src/circumstellar/model/StarEvolution.js";
import { SHZ_STARS } from "../../../src/circumstellar/model/shzStars.js";

const SAMPLES = 400;
const MODES: readonly HzMode[] = ["optimistic", "conservative"];

function requireStar(index: number) {
  const star = SHZ_STARS[index];
  if (star === undefined) {
    throw new Error(`no star at index ${index}`);
  }
  return star;
}

describe("habitabilityTimeline", () => {
  it("matches planetStatusProperty over every star's life", () => {
    const model = new CircumstellarModel();
    for (let index = 0; index < SHZ_STARS.length; index++) {
      const star = requireStar(index);
      model.selectedStarIndexProperty.value = index;
      for (const mode of MODES) {
        model.hzModeProperty.value = mode;
        // Near the middle of this star's zone at age 0.
        const distance = Math.sqrt(model.hzInnerProperty.value * model.hzOuterProperty.value);
        model.planetDistanceProperty.value = distance;
        const intervals = computeStatusIntervals(star, distance, HZ_COEFFICIENTS[mode], Number.POSITIVE_INFINITY);
        expect(intervals[0]?.start).toBe(0);
        expect(intervals.at(-1)?.end).toBe(star.timespan);

        for (let i = 0; i <= SAMPLES; i++) {
          const age = (i / SAMPLES) * star.timespan;
          model.ageProperty.value = age;
          const interval = intervals.find(({ start, end }) => age >= start && age <= end);
          const status = model.planetStatusProperty.value;
          expect(interval?.status, `${star.mass} solar masses, ${mode}, ${age} Myr`).toBe(status);
          const position = zonePosition(sampleStar(star, age), star, distance, HZ_COEFFICIENTS[mode]);
          expect(position > 1 ? "tooHot" : position < 0 ? "tooCold" : "temperate").toBe(status);
        }
        model.ageProperty.value = 0;
      }
    }
  });

  it("has contiguous intervals whose status changes each time", () => {
    const sun = requireStar(SHZ_STARS.findIndex((star) => star.mass === 1));
    const intervals = computeStatusIntervals(sun, 1, HZ_COEFFICIENTS.optimistic, Number.POSITIVE_INFINITY);
    for (let i = 1; i < intervals.length; i++) {
      expect(intervals[i]?.start).toBe(intervals[i - 1]?.end);
      expect(intervals[i]?.status).not.toBe(intervals[i - 1]?.status);
    }
    // Earth leaves the zone at 8.43 Gyr, between two catalog rows.
    expect(intervals[0]?.status).toBe("temperate");
    expect(intervals[0]?.end).toBeCloseTo(8430, -1);
  });

  it("stops at the planet's destruction", () => {
    const sun = requireStar(SHZ_STARS.findIndex((star) => star.mass === 1));
    const intervals = computeStatusIntervals(sun, 1, HZ_COEFFICIENTS.optimistic, 5000);
    expect(intervals).toEqual([{ start: 0, end: 5000, status: "temperate" }]);
    expect(computeStatusIntervals(sun, 1, HZ_COEFFICIENTS.optimistic, 0)).toEqual([]);
  });
});
