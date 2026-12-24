/**
 * Checks the preset distances against published semi-major axes, to catch misplaced decimals.
 */
import { describe, expect, it } from "vitest";
import { REAL_SYSTEMS } from "../../../src/circumstellar/model/realSystems.js";

/** NASA Exoplanet Archive composite parameters (pl_orbsmax, AU), retrieved 2026-12-24. */
const PUBLISHED_AU: Record<string, Record<string, number>> = {
  gliese581: { e: 0.02799, b: 0.0399, c: 0.0718 },
  "55cancriA": { e: 0.01544, b: 0.118, c: 0.247, f: 0.802, d: 5.6 },
  "51pegasi": { b: 0.052 },
  hd40307: { b: 0.0468, c: 0.0799, d: 0.1321 },
  hd189733: { b: 0.03126 },
  hd93083: { b: 0.508 },
};

/** Kept at NAAP's value although it is no longer current; see doc/model.md. */
const DATED_PLANETS = ["gliese581 d", "55cancriA e"];

describe("real exoplanet systems", () => {
  it("places every planet within 10% of its published distance, apart from the documented ones", () => {
    for (const system of REAL_SYSTEMS) {
      for (const planet of system.planets) {
        const name = `${system.id} ${planet.label}`;
        if (DATED_PLANETS.includes(name)) {
          continue;
        }
        const published = PUBLISHED_AU[system.id]?.[planet.label];
        expect(published, name).toBeDefined();
        expect(planet.semiMajorAxisAU / (published ?? Number.NaN), name).toBeGreaterThan(0.9);
        expect(planet.semiMajorAxisAU / (published ?? Number.NaN), name).toBeLessThan(1.1);
      }
    }
  });

  it("lists each system's planets from the inside out", () => {
    for (const system of REAL_SYSTEMS) {
      const distances = system.planets.map((planet) => planet.semiMajorAxisAU);
      expect(distances).toEqual([...distances].sort((a, b) => a - b));
    }
  });
});
