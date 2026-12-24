import { describe, expect, it } from "vitest";
import { GalacticModel } from "../../../src/galactic/model/GalacticModel.js";

describe("GalacticModel", () => {
  it("includes the documented 7.0 and 10.0 kpc edges in the zone", () => {
    const model = new GalacticModel();
    for (const [radius, inside] of [
      [6.9, false],
      [7, true],
      [8, true],
      [10, true],
      [10.1, false],
    ] as const) {
      model.selectedRadiusProperty.value = radius;
      expect(model.isInsideGhzProperty.value, `${radius} kpc`).toBe(inside);
    }
  });

  it("returns to the Sun's radius on reset", () => {
    const model = new GalacticModel();
    model.selectedRadiusProperty.value = 15;
    model.reset();
    expect(model.selectedRadiusProperty.value).toBe(8);
    expect(model.isInsideGhzProperty.value).toBe(true);
  });
});
