/**
 * habitableZonesQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in HabitableZonesPreferencesModel (initialize that Property from this query parameter).
 *
 * Usage: append e.g. `?system=gliese581&hzLimits=conservative` to the sim URL.
 */

import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import { HZ_MODES, REAL_SYSTEM_PRESET_IDS } from "../HabitableZonesConstants.js";
import HabitableZonesNamespace from "../HabitableZonesNamespace.js";

const habitableZonesQueryParameters = QueryStringMachine.getAll({
  /**
   * Which habitable-zone limits the Circumstellar screen starts on (and returns
   * to on Reset All): `optimistic` (0.8–1.5 AU for a solar twin, the NAAP lab's
   * default) or `conservative` (0.95–1.37 AU). A teacher comparing definitions,
   * or following a textbook that uses the narrower zone, can open the sim on
   * the conservative limits; the play-area toggle still switches between them.
   */
  hzLimits: {
    type: "string",
    defaultValue: "optimistic",
    validValues: [...HZ_MODES],
    public: true,
  },

  /**
   * Real exoplanet system the Circumstellar screen starts on (and returns to on
   * Reset All): `none` for the free Sun-like star, or one of `gliese581`,
   * `55cancriA`, `51pegasi`, `hd40307`, `hd189733`, `hd93083`. Lets a worksheet
   * link straight to the system it asks about, with the star mass locked and the
   * planet placed at its observed pericenter.
   */
  system: {
    type: "string",
    defaultValue: "none",
    validValues: [...REAL_SYSTEM_PRESET_IDS],
    public: true,
  },
  /**
   * Whether the H-R diagram also shows, faintly, the whole path the star follows
   * during its life. Off by default: the diagram then draws only the path up to
   * the current age, so students can predict where the star goes next. Turn it on
   * to compare stars of different mass at a glance. Also in Preferences →
   * Simulation, since the play area has no control for it.
   */
  fullTrack: {
    type: "boolean",
    defaultValue: false,
    public: true,
  },
});

HabitableZonesNamespace.register("habitableZonesQueryParameters", habitableZonesQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

export default habitableZonesQueryParameters;
