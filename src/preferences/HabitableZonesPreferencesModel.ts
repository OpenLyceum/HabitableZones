/**
 * HabitableZonesPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in habitableZonesQueryParameters. Reset All leaves
 * preferences alone. The other query parameters only preset play-area controls.
 */

import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import HabitableZonesNamespace from "../HabitableZonesNamespace.js";
import habitableZonesQueryParameters from "./habitableZonesQueryParameters.js";

export class HabitableZonesPreferencesModel {
  /** Whether the H-R diagram also shows the star's whole life path. */
  public readonly fullTrackVisibleProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.fullTrackVisibleProperty = new BooleanProperty(habitableZonesQueryParameters.fullTrack, {
      ...(tandem && { tandem: tandem.createTandem("fullTrackVisibleProperty") }),
    });
  }

  public reset(): void {
    this.fullTrackVisibleProperty.reset();
  }
}

HabitableZonesNamespace.register("HabitableZonesPreferencesModel", HabitableZonesPreferencesModel);
