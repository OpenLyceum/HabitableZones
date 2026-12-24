/**
 * formatReadouts.ts
 *
 * Number formatting for quantities that span many orders of magnitude, so that small values
 * never read as zero.
 */
import { toFixed } from "scenerystack/dot";

const DISTANCE_DECIMALS = 3;
const FAR_DISTANCE_AU = 100;
/** Significant figures kept for distances below 0.1 AU. */
const SMALL_DISTANCE_FIGURES = 3;

/** An orbital distance in AU: three decimals, more below 0.1 AU, one from 100 AU up. */
export function formatDistanceAU(distanceAU: number): string {
  if (distanceAU >= FAR_DISTANCE_AU) {
    return toFixed(distanceAU, 1);
  }
  if (distanceAU > 0 && distanceAU < 0.1) {
    return toFixed(distanceAU, SMALL_DISTANCE_FIGURES - 1 - Math.floor(Math.log10(distanceAU)));
  }
  return toFixed(distanceAU, DISTANCE_DECIMALS);
}

/**
 * A fixed-decimal value, or RichText scientific notation (e.g. "6.3 × 10<sup>−5</sup>") when a
 * positive value is too small for those decimals.
 */
export function formatSmallNumber(value: number, decimals: number): string {
  if (value <= 0 || value >= 10 ** -decimals) {
    return toFixed(value, decimals);
  }
  let exponent = Math.floor(Math.log10(value));
  let mantissa = toFixed(value / 10 ** exponent, 1);
  if (mantissa === "10.0") {
    mantissa = "1.0";
    exponent += 1;
  }
  return `${mantissa} × 10<sup>−${Math.abs(exponent)}</sup>`;
}
