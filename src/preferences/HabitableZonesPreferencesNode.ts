/**
 * HabitableZonesPreferencesNode.ts
 *
 * Custom preferences UI shown in Preferences → Simulation. Controls are bound to
 * HabitableZonesPreferencesModel Properties (initial values from query parameters).
 */

import { RichText, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import HabitableZonesColors from "../HabitableZonesColors.js";
import { HABITABLE_ZONES_PREFERENCES_NODE_SETTINGS } from "../HabitableZonesConstants.js";
import HabitableZonesNamespace from "../HabitableZonesNamespace.js";
import { StringManager } from "../i18n/StringManager.js";
import type { HabitableZonesPreferencesModel } from "./HabitableZonesPreferencesModel.js";

const SETTINGS = HABITABLE_ZONES_PREFERENCES_NODE_SETTINGS;

/** Preferences dialog content sits on a light background regardless of color profile. */
const PREFERENCES_TEXT_FILL = HabitableZonesColors.controlSurfaceTextColorProperty;

export class HabitableZonesPreferencesNode extends VBox {
  public constructor(preferencesModel: HabitableZonesPreferencesModel, tandem?: Tandem) {
    const prefStrings = StringManager.getInstance().getPreferences();

    const header = new Text(prefStrings.titleStringProperty, {
      font: new PhetFont({ size: SETTINGS.HEADER_FONT_SIZE, weight: "bold" }),
      fill: PREFERENCES_TEXT_FILL,
    });

    const checkbox = new Checkbox(
      preferencesModel.fullTrackVisibleProperty,
      new Text(prefStrings.fullTrackStringProperty, {
        font: new PhetFont(SETTINGS.LABEL_FONT_SIZE),
        fill: PREFERENCES_TEXT_FILL,
        maxWidth: SETTINGS.DESCRIPTION_LINE_WRAP,
      }),
      {
        checkboxColor: PREFERENCES_TEXT_FILL,
        checkboxColorBackground: HabitableZonesColors.controlSurfaceColorProperty,
        accessibleName: prefStrings.fullTrackStringProperty,
        accessibleHelpText: prefStrings.fullTrackDescriptionStringProperty,
        ...(tandem && { tandem: tandem.createTandem("fullTrackCheckbox") }),
      },
    );

    const description = new RichText(prefStrings.fullTrackDescriptionStringProperty, {
      font: new PhetFont(SETTINGS.DESCRIPTION_FONT_SIZE),
      fill: PREFERENCES_TEXT_FILL,
      lineWrap: SETTINGS.DESCRIPTION_LINE_WRAP,
    });

    super({
      align: "left",
      spacing: SETTINGS.SPACING,
      children: [header, checkbox, description],
    });
  }
}

HabitableZonesNamespace.register("HabitableZonesPreferencesNode", HabitableZonesPreferencesNode);
