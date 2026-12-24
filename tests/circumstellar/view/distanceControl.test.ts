/**
 * The log₁₀ distance behind the Orbital Radius control, and the readout formats.
 */
import { enableAssert } from "scenerystack/assert";
import { describe, expect, it } from "vitest";
import { CircumstellarModel } from "../../../src/circumstellar/model/CircumstellarModel.js";
import { planetDisplayDistanceEnvelopeAU } from "../../../src/circumstellar/model/planetEvolution.js";
import { createLogDistanceProperty } from "../../../src/circumstellar/view/createLogDistanceProperty.js";
import { formatDistanceAU, formatSmallNumber } from "../../../src/circumstellar/view/formatReadouts.js";

enableAssert();

function createControl() {
  const model = new CircumstellarModel();
  return {
    model,
    logDistanceProperty: createLogDistanceProperty(
      model.displayPlanetDistanceProperty,
      planetDisplayDistanceEnvelopeAU(),
    ),
  };
}

describe("createLogDistanceProperty", () => {
  it("reaches distances inside a faint star's zone in 1% steps", () => {
    const { model, logDistanceProperty } = createControl();
    model.selectedStarIndexProperty.value = 0;
    logDistanceProperty.value = Math.log10(0.15);
    expect(model.planetDistanceProperty.value).toBeCloseTo(0.15, 6);
    expect(model.planetStatusProperty.value).toBe("temperate");
    logDistanceProperty.value += 0.005;
    expect(model.planetDistanceProperty.value / 0.15).toBeCloseTo(1.0116, 3);
  });

  it("follows the distance and its range through mass loss, star changes and reset", () => {
    const { model, logDistanceProperty } = createControl();
    const expectInStep = () => {
      expect(10 ** logDistanceProperty.value).toBeCloseTo(model.effectivePlanetDistanceProperty.value, 6);
      expect(logDistanceProperty.range.contains(logDistanceProperty.value)).toBe(true);
    };
    for (let index = 0; index < 17; index++) {
      model.selectedStarIndexProperty.value = index;
      for (let step = 0; step <= 50; step++) {
        model.ageProperty.value = (step / 50) * model.starTimespanProperty.value;
        expectInStep();
      }
    }
    model.reset();
    expect(logDistanceProperty.value).toBe(0);
    expectInStep();
  });
});

describe("readout formats", () => {
  it("keeps three figures of small distances", () => {
    expect(formatDistanceAU(1)).toBe("1.000");
    expect(formatDistanceAU(0.047)).toBe("0.0470");
    expect(formatDistanceAU(0.00766)).toBe("0.00766");
    expect(formatDistanceAU(474.34)).toBe("474.3");
  });

  it("switches to scientific notation instead of showing zero", () => {
    expect(formatSmallNumber(0.74, 3)).toBe("0.740");
    expect(formatSmallNumber(0.000063, 3)).toBe("6.3 × 10<sup>−5</sup>");
    expect(formatSmallNumber(0.0000999, 3)).toBe("1.0 × 10<sup>−4</sup>");
    expect(formatSmallNumber(5702, 0)).toBe("5702");
  });
});
