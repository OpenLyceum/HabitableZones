/**
 * HabitableZonesPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Currently empty: the sim's query parameters (`hzLimits`,
 * `system`) are startup presets read by CircumstellarScreen, because the play
 * area already has live controls for both. Add Properties here when the sim
 * gains real preferences.
 * The constructor keeps an optional tandem so main.ts can pass one without
 * changing call sites when preferences are added later.
 */

import type { Tandem } from "scenerystack/tandem";
import HabitableZonesNamespace from "../HabitableZonesNamespace.js";
import "./habitableZonesQueryParameters.js";

export class HabitableZonesPreferencesModel {
  // biome-ignore lint/complexity/noUselessConstructor: tandem reserved for future preference Properties
  public constructor(_tandem?: Tandem) {
    // No sim-specific preferences yet.
  }

  public reset(): void {
    // No-op until preferences are added.
  }
}

HabitableZonesNamespace.register("HabitableZonesPreferencesModel", HabitableZonesPreferencesModel);
