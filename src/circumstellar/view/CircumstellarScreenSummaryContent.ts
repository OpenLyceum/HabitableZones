/**
 * CircumstellarScreenSummaryContent.ts
 *
 * The accessible screen summary read by screen readers (SceneryStack's
 * Interactive Description). currentDetailsContent is a live DerivedProperty
 * built from CircumstellarModel state via StringUtils.fillIn, so it always
 * describes the star, its habitable zone, and the planet's current status.
 */
import { DerivedProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import type { CircumstellarModel } from "../model/CircumstellarModel.js";
import { formatAgeMyr } from "../model/formatAge.js";
import { SHZ_STARS } from "../model/shzStars.js";
import { formatDistanceAU } from "./formatReadouts.js";

export class CircumstellarScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: CircumstellarModel) {
    const a11y = StringManager.getInstance().getCircumstellarA11yStrings();

    // Model ages are in Myr (SHZ catalog units).
    const ageLabelProperty = new DerivedProperty(
      [a11y.ageBillionYearsPatternStringProperty, a11y.ageMillionYearsPatternStringProperty, model.ageProperty],
      (billionYearsPattern, millionYearsPattern, age) => formatAgeMyr(age, billionYearsPattern, millionYearsPattern),
    );

    const statusLabelProperty = new DerivedProperty(
      [
        model.planetStatusProperty,
        model.isPlanetDestroyedProperty,
        model.isPlanetTidallyLockedProperty,
        a11y.status.tooHotStringProperty,
        a11y.status.temperateStringProperty,
        a11y.status.tooColdStringProperty,
        a11y.status.destroyedStringProperty,
        a11y.status.tidallyLockedPatternStringProperty,
      ],
      (status, destroyed, locked, tooHot, temperate, tooCold, destroyedLabel, lockedPattern) => {
        if (destroyed) {
          return destroyedLabel;
        }
        const statusLabel = status === "tooHot" ? tooHot : status === "tooCold" ? tooCold : temperate;
        return locked ? StringUtils.fillIn(lockedPattern, { status: statusLabel }) : statusLabel;
      },
    );

    const currentDetailsProperty = new DerivedProperty(
      [
        a11y.currentDetailsPatternStringProperty,
        a11y.currentDetailsBlackHolePatternStringProperty,
        model.isBlackHoleProperty,
        model.selectedStarIndexProperty,
        ageLabelProperty,
        model.temperatureProperty,
        model.hzInnerProperty,
        model.hzOuterProperty,
        model.effectivePlanetDistanceProperty,
        statusLabelProperty,
      ],
      (
        starPattern,
        blackHolePattern,
        isBlackHole,
        starIndex,
        ageLabel,
        temperature,
        hzInner,
        hzOuter,
        distance,
        statusLabel,
      ) => {
        const star = SHZ_STARS[starIndex];
        const mass = star === undefined ? 0 : star.mass;
        return StringUtils.fillIn(isBlackHole ? blackHolePattern : starPattern, {
          mass: toFixed(mass, 1),
          age: ageLabel,
          temperature: toFixed(temperature, 0),
          hzInner: formatDistanceAU(hzInner),
          hzOuter: formatDistanceAU(hzOuter),
          distance: formatDistanceAU(distance),
          status: statusLabel,
        });
      },
    );

    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
