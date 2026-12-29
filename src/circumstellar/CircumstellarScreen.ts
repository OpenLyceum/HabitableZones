/**
 * CircumstellarScreen.ts
 *
 * The top-level Screen component. It wires together the model and view
 * factories and passes screen-level options (name, background color, tandem)
 * to the parent Screen class.
 *
 * For multi-screen simulations, duplicate this file (e.g. IntroScreen.ts,
 * LabScreen.ts) and add each screen to the screens array in src/main.ts.
 */
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ScreenOptions } from "scenerystack/sim";
import { Screen } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import { createCircumstellarIcon } from "../common/HabitableZonesScreenIcons.js";
import HabitableZonesColors from "../HabitableZonesColors.js";
import { HZ_MODES, REAL_SYSTEM_PRESET_IDS } from "../HabitableZonesConstants.js";
import type { HabitableZonesPreferencesModel } from "../preferences/HabitableZonesPreferencesModel.js";
import habitableZonesQueryParameters from "../preferences/habitableZonesQueryParameters.js";
import { CircumstellarModel } from "./model/CircumstellarModel.js";
import { CircumstellarKeyboardHelpContent } from "./view/CircumstellarKeyboardHelpContent.js";
import { CircumstellarScreenView } from "./view/CircumstellarScreenView.js";

// Require tandem to be explicit — accidental omission would break PhET-iO.
type CircumstellarScreenOptions = ScreenOptions & { tandem: Tandem };

export class CircumstellarScreen extends Screen<CircumstellarModel, CircumstellarScreenView> {
  public constructor(preferences: HabitableZonesPreferencesModel, options: CircumstellarScreenOptions) {
    super(
      // Model factory — called once when the screen is first shown
      () =>
        new CircumstellarModel({
          initialHzMode: HZ_MODES.find((mode) => mode === habitableZonesQueryParameters.hzLimits),
          initialRealSystemId: REAL_SYSTEM_PRESET_IDS.find((id) => id === habitableZonesQueryParameters.system),
        }),
      // View factory — receives the model instance
      (model) =>
        new CircumstellarScreenView(model, preferences.fullTrackVisibleProperty, {
          tandem: options.tandem.createTandem("view"),
        }),
      optionize<CircumstellarScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          backgroundColorProperty: HabitableZonesColors.backgroundColorProperty,
          createKeyboardHelpNode: () => new CircumstellarKeyboardHelpContent(),
          homeScreenIcon: createCircumstellarIcon(),
          navigationBarIcon: createCircumstellarIcon(),
        },
        options,
      ),
    );
  }
}
