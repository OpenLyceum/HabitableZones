import { describe, expect, it } from "vitest";
import { orbitLabelOffset, zoneLabelOffset } from "../../../src/circumstellar/view/diagramLabelLayout.js";

const MAX_DROP = 92;

describe("orbitLabelOffset", () => {
  it("stays on the orbit at every radius", () => {
    for (const radius of [5, 50, 130, 131, 193, 361, 500, 762, 15_000]) {
      const offset = orbitLabelOffset(radius, MAX_DROP);
      expect(offset.magnitude).toBeCloseTo(radius, 6);
      expect(offset.y).toBeLessThanOrEqual(MAX_DROP);
    }
  });
});

describe("zoneLabelOffset", () => {
  it("sits above a band that fits in the box", () => {
    const offset = zoneLabelOffset(45, 85, 14, 90, 700);
    expect(offset?.x).toBe(0);
    expect(offset?.y).toBeLessThan(-85);
  });

  it("sits on the band when it leaves the box", () => {
    const offset = zoneLabelOffset(340, 640, 14, 90, 700);
    expect(offset?.magnitude).toBeCloseTo(490, 6);
  });

  it("stays left of the scale bar while part of the band is there", () => {
    expect(zoneLabelOffset(680, 1300, 14, 90, 700)?.x).toBe(700);
  });

  it("is absent when the band is off screen or too thin", () => {
    expect(zoneLabelOffset(900, 1700, 14, 90, 700)).toBeNull();
    expect(zoneLabelOffset(4, 7, 14, 90, 700)).toBeNull();
  });
});
