/**
 * createLogDistanceProperty.ts
 *
 * A log₁₀ copy of the displayed planet distance for the Orbital Radius control. The allowed
 * distances span more than five orders of magnitude, so a linear slider cannot reach the
 * habitable zone of a faint star. The copy follows the distance and its age-dependent range,
 * and writes the distance back when the slider moves it.
 */
import { NumberProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";

export function createLogDistanceProperty(distanceProperty: NumberProperty, envelopeAU: Range): NumberProperty {
  const envelope = new Range(Math.log10(envelopeAU.min), Math.log10(envelopeAU.max));
  const logRange = (): Range =>
    new Range(
      envelope.constrainValue(Math.log10(distanceProperty.range.min)),
      envelope.constrainValue(Math.log10(distanceProperty.range.max)),
    );
  const initialRange = logRange();
  const logDistanceProperty = new NumberProperty(initialRange.constrainValue(Math.log10(distanceProperty.value)), {
    range: initialRange,
  });

  let syncing = false;
  const followDistance = (): void => {
    if (syncing) {
      return;
    }
    syncing = true;
    const range = logRange();
    logDistanceProperty.setValueAndRange(range.constrainValue(Math.log10(distanceProperty.value)), range);
    syncing = false;
  };
  distanceProperty.lazyLink(followDistance);
  distanceProperty.rangeProperty.lazyLink(followDistance);
  logDistanceProperty.lazyLink((logDistance) => {
    if (syncing) {
      return;
    }
    syncing = true;
    distanceProperty.value = distanceProperty.range.constrainValue(10 ** logDistance);
    syncing = false;
  });
  return logDistanceProperty;
}
