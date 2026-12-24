/**
 * CircumstellarControlPanel.ts
 *
 * The "Star and Planet Settings and Properties" box from the original NAAP
 * layout: real-system preset, star selector, planet distance, diagram zoom,
 * habitable-zone mode, a live star-properties readout, and a status readout.
 */
import { DerivedProperty, PatternStringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import { combineOptions } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Node, RichText, Text, VBox } from "scenerystack/scenery";
import { NumberControl, PhetFont } from "scenerystack/scenery-phet";
import type { ComboBoxItem, RectangularRadioButtonGroupItem } from "scenerystack/sun";
import { ComboBox, RectangularPushButton, RectangularRadioButtonGroup } from "scenerystack/sun";
import {
  FLAT_RECTANGULAR_BUTTON_OPTIONS,
  LIGHT_SURFACE_TEXT_FILL,
  SIM_COMBO_BOX_OPTIONS,
  SIM_RADIO_BUTTON_GROUP_OPTIONS,
} from "../../common/HabitableZonesButtonOptions.js";
import { HabitableZonesPanel, type HabitableZonesPanelOptions } from "../../common/HabitableZonesPanel.js";
import HabitableZonesColors from "../../HabitableZonesColors.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { CircumstellarModel, HzMode, RealSystemId } from "../model/CircumstellarModel.js";
import { planetDisplayDistanceEnvelopeAU } from "../model/planetEvolution.js";
import { NONE_REAL_SYSTEM_ID, REAL_SYSTEMS } from "../model/realSystems.js";
import { SHZ_STARS } from "../model/shzStars.js";
import { createLogDistanceProperty } from "./createLogDistanceProperty.js";
import { formatDistanceAU, formatSmallNumber } from "./formatReadouts.js";

const TITLE_FONT = new PhetFont({ size: 14, weight: "bold" });
const LABEL_FONT = new PhetFont(12);
const READOUT_FONT = new PhetFont(12);
const READOUT_LABEL_FONT = new PhetFont({ size: 12, style: "italic" });
const STATUS_FONT = new PhetFont({ size: 14, weight: "bold" });
/** The status wraps, so a longer one does not resize the panel. */
const STATUS_LINE_WRAP = 145;

// Steps of the Orbital Radius control, decades of distance: about 1%, and 0.2% with Shift.
const LOG_DISTANCE_STEP = 0.005;
const LOG_DISTANCE_SHIFT_STEP = 0.001;
const LOG_DISTANCE_PAGE_STEP = 0.1;

/** Catalog stars that Page Up / Page Down moves by. */
const STAR_PAGE_STEP = 4;

export class CircumstellarControlPanel extends HabitableZonesPanel {
  public readonly realSystemComboBox: ComboBox<RealSystemId>;
  public readonly starMassControl: NumberControl;
  public readonly planetDistanceControl: NumberControl;
  /** One row of planet buttons per real system; only the selected system's row is visible. */
  public readonly realSystemPlanetButtons: Node;
  public readonly hzModeRadioButtonGroup: RectangularRadioButtonGroup<HzMode>;
  public readonly zoomInButton: RectangularPushButton;
  public readonly zoomOutButton: RectangularPushButton;

  public constructor(model: CircumstellarModel, listParent: Node, providedOptions?: HabitableZonesPanelOptions) {
    const strings = StringManager.getInstance().getCircumstellarStrings();
    const a11y = StringManager.getInstance().getCircumstellarA11yStrings();

    const labelText = (property: TReadOnlyProperty<string>): Text =>
      new Text(property, { font: LABEL_FONT, fill: HabitableZonesColors.textColorProperty });

    const comboItemText = (property: TReadOnlyProperty<string> | string): Text =>
      new Text(property, { font: LABEL_FONT, fill: LIGHT_SURFACE_TEXT_FILL });

    const realSystemItems: ComboBoxItem<RealSystemId>[] = [
      {
        value: NONE_REAL_SYSTEM_ID,
        createNode: () => comboItemText(strings.realSystemNoneStringProperty),
        accessibleName: strings.realSystemNoneStringProperty,
      },
      ...REAL_SYSTEMS.map((system) => ({
        value: system.id as RealSystemId,
        createNode: () => comboItemText(system.name),
        accessibleName: system.name,
      })),
    ];
    const realSystemComboBox = new ComboBox(model.selectedRealSystemIdProperty, realSystemItems, listParent, {
      ...SIM_COMBO_BOX_OPTIONS,
      accessibleName: a11y.controls.realSystemSelectorStringProperty,
      accessibleHelpText: a11y.controls.realSystemSelectorHelpTextStringProperty,
    });

    // The slider moves through the catalog, so it snaps to the masses that have a track.
    const starIndexRange = new Range(0, SHZ_STARS.length - 1);
    const starMassControl = new NumberControl(
      strings.initialStarMassStringProperty,
      model.selectedStarIndexProperty,
      starIndexRange,
      {
        delta: 1,
        enabledProperty: DerivedProperty.not(model.isStarMassLockedProperty),
        accessibleName: a11y.controls.starSelectorStringProperty,
        accessibleHelpText: a11y.controls.starSelectorHelpTextStringProperty,
        titleNodeOptions: { font: LABEL_FONT, fill: HabitableZonesColors.textColorProperty },
        numberDisplayOptions: {
          numberFormatter: (index) =>
            StringUtils.fillIn(strings.valueUnitsPatternStringProperty.value, {
              value: SHZ_STARS[index]?.mass ?? "",
              units: strings.unitsSolarMassesStringProperty.value,
            }),
          numberFormatterDependencies: [
            strings.valueUnitsPatternStringProperty,
            strings.unitsSolarMassesStringProperty,
          ],
          textOptions: { fill: HabitableZonesColors.controlSurfaceTextColorProperty },
          backgroundFill: HabitableZonesColors.controlSurfaceColorProperty,
        },
        sliderOptions: { keyboardStep: 1, shiftKeyboardStep: 1, pageKeyboardStep: STAR_PAGE_STEP },
        arrowButtonOptions: FLAT_RECTANGULAR_BUTTON_OPTIONS,
      },
    );

    const distanceEnvelope = planetDisplayDistanceEnvelopeAU();
    const logDistanceProperty = createLogDistanceProperty(model.displayPlanetDistanceProperty, distanceEnvelope);
    const planetDistanceControl = new NumberControl(
      strings.orbitalRadiusStringProperty,
      logDistanceProperty,
      new Range(Math.log10(distanceEnvelope.min), Math.log10(distanceEnvelope.max)),
      {
        delta: LOG_DISTANCE_STEP,
        enabledRangeProperty: logDistanceProperty.rangeProperty,
        accessibleName: a11y.controls.planetDistanceControlStringProperty,
        accessibleHelpText: a11y.controls.planetDistanceControlHelpTextStringProperty,
        titleNodeOptions: { font: LABEL_FONT, fill: HabitableZonesColors.textColorProperty },
        numberDisplayOptions: {
          numberFormatter: (logDistance) =>
            StringUtils.fillIn(strings.valueUnitsPatternStringProperty.value, {
              value: formatDistanceAU(10 ** logDistance),
              units: strings.unitsAuStringProperty.value,
            }),
          numberFormatterDependencies: [strings.valueUnitsPatternStringProperty, strings.unitsAuStringProperty],
          textOptions: { fill: HabitableZonesColors.controlSurfaceTextColorProperty },
          backgroundFill: HabitableZonesColors.controlSurfaceColorProperty,
        },
        sliderOptions: {
          keyboardStep: LOG_DISTANCE_STEP,
          shiftKeyboardStep: LOG_DISTANCE_SHIFT_STEP,
          pageKeyboardStep: LOG_DISTANCE_PAGE_STEP,
        },
        arrowButtonOptions: FLAT_RECTANGULAR_BUTTON_OPTIONS,
      },
    );

    const realSystemPlanetButtons = new Node({
      children: REAL_SYSTEMS.map(
        (system) =>
          new VBox({
            align: "left",
            spacing: 3,
            visibleProperty: new DerivedProperty(
              [model.selectedRealSystemIdProperty],
              (systemId) => systemId === system.id,
            ),
            children: [
              labelText(strings.realSystemPlanetsStringProperty),
              new HBox({
                spacing: 6,
                children: system.planets.map(
                  (planet, index) =>
                    new RectangularPushButton({
                      ...FLAT_RECTANGULAR_BUTTON_OPTIONS,
                      content: new Text(planet.label, { font: LABEL_FONT, fill: LIGHT_SURFACE_TEXT_FILL }),
                      listener: () => model.selectRealSystemPlanet(index),
                      accessibleName: new PatternStringProperty(a11y.controls.realSystemPlanetPatternStringProperty, {
                        planet: planet.label,
                      }),
                    }),
                ),
              }),
            ],
          }),
      ),
      visibleProperty: model.isStarMassLockedProperty,
    });

    const zoomOutButton = new RectangularPushButton({
      ...FLAT_RECTANGULAR_BUTTON_OPTIONS,
      content: new Text(strings.zoomOutStringProperty, { font: LABEL_FONT, fill: LIGHT_SURFACE_TEXT_FILL }),
      listener: () => model.zoomDiagramOut(),
      accessibleName: a11y.controls.zoomOutStringProperty,
    });
    const zoomInButton = new RectangularPushButton({
      ...FLAT_RECTANGULAR_BUTTON_OPTIONS,
      content: new Text(strings.zoomInStringProperty, { font: LABEL_FONT, fill: LIGHT_SURFACE_TEXT_FILL }),
      listener: () => model.zoomDiagramIn(),
      accessibleName: a11y.controls.zoomInStringProperty,
    });

    const hzModeItems: RectangularRadioButtonGroupItem<HzMode>[] = [
      { value: "optimistic", createNode: () => comboItemText(strings.hzOptimisticStringProperty) },
      { value: "conservative", createNode: () => comboItemText(strings.hzConservativeStringProperty) },
    ];
    const hzModeRadioButtonGroup = new RectangularRadioButtonGroup(model.hzModeProperty, hzModeItems, {
      ...SIM_RADIO_BUTTON_GROUP_OPTIONS,
      orientation: "horizontal",
      accessibleName: a11y.controls.hzModeSelectorStringProperty,
      accessibleHelpText: a11y.controls.hzModeSelectorHelpTextStringProperty,
    });

    const readout = (
      patternProperty: TReadOnlyProperty<string>,
      valueProperty: TReadOnlyProperty<number>,
      decimals: number,
      visibleProperty: TReadOnlyProperty<boolean> | null = null,
    ): Node => {
      const textProperty = new DerivedProperty([patternProperty, valueProperty], (pattern, value) =>
        StringUtils.fillIn(pattern, { value: formatSmallNumber(value, decimals) }),
      );
      return new RichText(textProperty, {
        font: READOUT_FONT,
        fill: HabitableZonesColors.textColorProperty,
        ...(visibleProperty && { visibleProperty }),
      });
    };
    const isShiningProperty = DerivedProperty.not(model.isBlackHoleProperty);

    const propertiesReadout = new VBox({
      align: "left",
      spacing: 2,
      children: [
        new Text(strings.starPropertiesNowStringProperty, {
          font: READOUT_LABEL_FONT,
          fill: HabitableZonesColors.textColorProperty,
        }),
        readout(strings.massReadoutPatternStringProperty, model.currentStarMassProperty, 2),
        readout(strings.luminosityReadoutPatternStringProperty, model.luminosityProperty, 3, isShiningProperty),
        readout(strings.temperatureReadoutPatternStringProperty, model.temperatureProperty, 0, isShiningProperty),
        readout(strings.radiusReadoutPatternStringProperty, model.radiusSolarProperty, 3),
      ],
    });

    const distanceNowProperty = new DerivedProperty(
      [strings.planetDistanceNowPatternStringProperty, model.effectivePlanetDistanceProperty],
      (pattern, distance) => StringUtils.fillIn(pattern, { value: formatDistanceAU(distance) }),
    );

    const statusTextProperty = new DerivedProperty(
      [
        strings.statusReadoutPatternStringProperty,
        model.planetStatusProperty,
        model.isPlanetDestroyedProperty,
        model.isPlanetTidallyLockedProperty,
        strings.status.tooHotStringProperty,
        strings.status.temperateStringProperty,
        strings.status.tooColdStringProperty,
        strings.status.destroyedStringProperty,
        strings.status.tidallyLockedPatternStringProperty,
      ],
      (pattern, status, destroyed, locked, tooHot, temperate, tooCold, destroyedLabel, lockedPattern) => {
        let statusLabel = status === "tooHot" ? tooHot : status === "tooCold" ? tooCold : temperate;
        if (destroyed) {
          statusLabel = destroyedLabel;
        } else if (locked) {
          statusLabel = StringUtils.fillIn(lockedPattern, { status: statusLabel });
        }
        return StringUtils.fillIn(pattern, { status: statusLabel });
      },
    );

    const controlsColumnA = new VBox({
      align: "left",
      spacing: 8,
      children: [
        new VBox({
          align: "left",
          spacing: 3,
          children: [labelText(strings.realSystemLabelStringProperty), realSystemComboBox],
        }),
        starMassControl,
        planetDistanceControl,
      ],
    });

    const controlsColumnB = new VBox({
      align: "left",
      spacing: 8,
      children: [
        new HBox({
          spacing: 6,
          align: "center",
          children: [labelText(strings.diagramZoomStringProperty), zoomInButton, zoomOutButton],
        }),
        new VBox({
          align: "left",
          spacing: 3,
          children: [labelText(strings.habitableZoneStringProperty), hzModeRadioButtonGroup],
        }),
        realSystemPlanetButtons,
      ],
    });

    const readoutsColumn = new VBox({
      align: "left",
      spacing: 8,
      children: [
        propertiesReadout,
        new Text(distanceNowProperty, { font: READOUT_FONT, fill: HabitableZonesColors.textColorProperty }),
        new RichText(statusTextProperty, {
          font: STATUS_FONT,
          fill: HabitableZonesColors.textColorProperty,
          lineWrap: STATUS_LINE_WRAP,
        }),
      ],
    });

    const content = new VBox({
      align: "left",
      spacing: 8,
      children: [
        new Text(strings.starPlanetSettingsTitleStringProperty, {
          font: TITLE_FONT,
          fill: HabitableZonesColors.textColorProperty,
          maxWidth: 520,
        }),
        new HBox({
          spacing: 18,
          align: "top",
          children: [controlsColumnA, controlsColumnB, readoutsColumn],
        }),
      ],
    });

    super(content, combineOptions<HabitableZonesPanelOptions>({ align: "left" }, providedOptions));

    this.realSystemComboBox = realSystemComboBox;
    this.starMassControl = starMassControl;
    this.realSystemPlanetButtons = realSystemPlanetButtons;
    this.planetDistanceControl = planetDistanceControl;
    this.hzModeRadioButtonGroup = hzModeRadioButtonGroup;
    this.zoomInButton = zoomInButton;
    this.zoomOutButton = zoomOutButton;
  }
}
