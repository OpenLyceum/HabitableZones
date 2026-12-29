/**
 * HabitableZonesPreferencesNode.ts
 *
 * Controls for Preferences → Simulation. There are none, and joist shows the tab only when
 * this list has an entry: an empty tab is a dead end. The two startup settings (`hzLimits`,
 * `system`) already have live controls in the play area.
 */
import type { Node } from "scenerystack/scenery";
import type { Tandem } from "scenerystack/tandem";
import type { HabitableZonesPreferencesModel } from "./HabitableZonesPreferencesModel.js";

type CustomPreference = { createContent: (tandem: Tandem) => Node };

/** @returns one entry per block of controls; see the scenerystack-preferences skill for the pattern */
export const createSimulationPreferences = (
  _preferencesModel: HabitableZonesPreferencesModel,
): CustomPreference[] => [];
