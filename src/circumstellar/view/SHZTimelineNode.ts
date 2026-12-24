/**
 * SHZTimelineNode.ts
 *
 * Full-width "Timeline and Simulation Controls" region matching the original
 * NAAP / React layout: a time-since-formation readout, an animation-speed
 * slider and play/step controls, a curve of the planet's position between the
 * habitable zone's inner ("too hot", top) and outer ("too cold", bottom) edges,
 * a habitability strip, a My/Gy time axis, epoch markers, and a draggable age cursor.
 *
 * Model ref: SHZTimeline.as, SHZTimelineCursor.as, SHZHabitabilityPlot.as,
 * timeline.jsx.
 */
import { DerivedProperty, Multilink } from "scenerystack/axon";
import { Dimension2 } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Line, Node, Path, Rectangle, RichDragListener, Text, VBox } from "scenerystack/scenery";
import { PhetFont, TimeControlNode } from "scenerystack/scenery-phet";
import { HSlider } from "scenerystack/sun";
import HabitableZonesColors from "../../HabitableZonesColors.js";
import { SHZ_TIMELINE_WIDTH_PX } from "../../HabitableZonesConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import { type CircumstellarModel, HZ_COEFFICIENTS, type PlanetStatus } from "../model/CircumstellarModel.js";
import { formatAgeMyr } from "../model/formatAge.js";
import { computeStatusIntervals, zonePosition } from "../model/habitabilityTimeline.js";
import { isTidalLockMarkerVisible } from "../model/planetEvolution.js";
import { BLACK_HOLE_TYPE, sampleStar } from "../model/StarEvolution.js";
import { SHZ_STARS } from "../model/shzStars.js";

const TIMELINE_WIDTH = SHZ_TIMELINE_WIDTH_PX;

/** One arrow-key press scrubs this fraction of the selected star's total lifetime. */
const AGE_STEP_FRACTION = 0.01;
/** Keyboard drag deltas in whole AGE_STEP_FRACTION units; Shift gives a quarter step. */
const AGE_KEY_STEP = 1;
const AGE_KEY_SHIFT_STEP = 0.25;
const HEADER_HEIGHT = 34;
const ZONE_CHART_TOP = HEADER_HEIGHT + 8;
const ZONE_CHART_HEIGHT = 60;
const STRIP_TOP = ZONE_CHART_TOP + ZONE_CHART_HEIGHT + 8;
const STRIP_HEIGHT = 14;
const AXIS_LABEL_Y = STRIP_TOP + STRIP_HEIGHT + 4;

const TITLE_FONT = new PhetFont({ size: 14, weight: "bold" });
const READOUT_FONT = new PhetFont(12);
const LABEL_FONT = new PhetFont(12);
const TICK_FONT = new PhetFont(9);
const EPOCH_LABEL_ROW_HEIGHT = 11;

const STATUS_COLORS: Record<PlanetStatus, typeof HabitableZonesColors.tooHotColorProperty> = {
  tooHot: HabitableZonesColors.tooHotColorProperty,
  temperate: HabitableZonesColors.temperateColorProperty,
  tooCold: HabitableZonesColors.tooColdColorProperty,
};

export class SHZTimelineNode extends Node {
  public readonly timelineCursor: Node;
  public readonly rateSlider: HSlider;
  public readonly timeControl: TimeControlNode;

  public constructor(model: CircumstellarModel) {
    super();

    const strings = StringManager.getInstance().getCircumstellarStrings();

    // End-state label by Hurley stellar type (kw codes in shzStars.ts).
    const finalEpochLabel = (type: number): string => {
      if (type >= 10 && type <= 12) {
        return strings.epochWhiteDwarfStringProperty.value;
      }
      if (type === 13) {
        return strings.epochNeutronStarStringProperty.value;
      }
      if (type === BLACK_HOLE_TYPE) {
        return strings.epochBlackHoleStringProperty.value;
      }
      return strings.epochDisruptedStringProperty.value;
    };
    const a11y = StringManager.getInstance().getCircumstellarA11yStrings();

    const timeToX = (timeYears: number, timespan: number): number =>
      timespan === 0 ? 0 : (timeYears / timespan) * TIMELINE_WIDTH;
    const xToTime = (x: number, timespan: number): number => (x / TIMELINE_WIDTH) * timespan;

    // ── Header: title, readout, animation-speed slider, play/step ──────────────
    const title = new Text(strings.timelineControlsTitleStringProperty, {
      font: TITLE_FONT,
      fill: HabitableZonesColors.textColorProperty,
      left: 0,
      top: 0,
    });

    const readoutProperty = new DerivedProperty(
      [
        strings.timeSinceFormationPatternStringProperty,
        strings.ageGigayearsPatternStringProperty,
        strings.ageMegayearsPatternStringProperty,
        model.ageProperty,
      ],
      (pattern, gigayearsPattern, megayearsPattern, age) =>
        StringUtils.fillIn(pattern, { value: formatAgeMyr(age, gigayearsPattern, megayearsPattern) }),
    );
    const readout = new Text(readoutProperty, {
      font: READOUT_FONT,
      fill: HabitableZonesColors.textColorProperty,
    });

    this.rateSlider = new HSlider(model.animationRateProperty, model.animationRateProperty.range, {
      trackSize: new Dimension2(90, 3),
      accessibleName: strings.rateStringProperty,
      accessibleHelpText: a11y.controls.rateSliderHelpTextStringProperty,
    });
    const rateControl = new HBox({
      spacing: 6,
      align: "center",
      children: [
        new Text(strings.rateStringProperty, { font: LABEL_FONT, fill: HabitableZonesColors.textColorProperty }),
        this.rateSlider,
      ],
    });

    this.timeControl = new TimeControlNode(model.timer.isPlayingProperty, {
      playPauseStepButtonOptions: {
        stepForwardButtonOptions: {
          listener: () => model.stepTimeline(),
        },
      },
    });

    const header = new HBox({
      spacing: 24,
      align: "center",
      children: [new VBox({ align: "left", spacing: 3, children: [title, readout] }), rateControl, this.timeControl],
    });
    header.left = 0;
    header.top = 0;

    // ── Position in the habitable zone (too hot / too cold) ────────────────────
    const zoneChartRect = new Rectangle(0, ZONE_CHART_TOP, TIMELINE_WIDTH, ZONE_CHART_HEIGHT, {
      fill: HabitableZonesColors.panelBackgroundColorProperty,
    });
    const tooHotLine = new Line(0, ZONE_CHART_TOP, TIMELINE_WIDTH, ZONE_CHART_TOP, {
      stroke: HabitableZonesColors.tooHotColorProperty,
      lineWidth: 1.5,
    });
    const tooColdLine = new Line(
      0,
      ZONE_CHART_TOP + ZONE_CHART_HEIGHT,
      TIMELINE_WIDTH,
      ZONE_CHART_TOP + ZONE_CHART_HEIGHT,
      {
        stroke: HabitableZonesColors.tooColdColorProperty,
        lineWidth: 1.5,
      },
    );
    const tooHotLabel = new Text(strings.tooHotStripStringProperty, {
      font: TICK_FONT,
      fill: HabitableZonesColors.tooHotColorProperty,
      right: TIMELINE_WIDTH,
      bottom: ZONE_CHART_TOP - 1,
    });
    const tooColdLabel = new Text(strings.tooColdStripStringProperty, {
      font: TICK_FONT,
      fill: HabitableZonesColors.tooColdColorProperty,
      right: TIMELINE_WIDTH,
      bottom: ZONE_CHART_TOP + ZONE_CHART_HEIGHT - 1,
    });
    const zoneCurve = new Path(null, {
      stroke: HabitableZonesColors.textColorProperty,
      lineWidth: 1.5,
    });
    const zoneCurveClip = new Node({
      clipArea: Shape.rectangle(0, ZONE_CHART_TOP, TIMELINE_WIDTH, ZONE_CHART_HEIGHT),
      children: [zoneCurve],
    });

    // ── Habitability strip ──────────────────────────────────────────────────────
    const stripBands = new Node();
    const stripClip = new Node({
      clipArea: Shape.rectangle(0, STRIP_TOP, TIMELINE_WIDTH, STRIP_HEIGHT),
      children: [stripBands],
    });

    // ── Axis, ticks, epoch markers ─────────────────────────────────────────────
    const axisTicksLayer = new Node();
    const epochTicksLayer = new Node();
    const eventMarkersLayer = new Node();

    const rebuild = (): void => {
      const star = SHZ_STARS[model.selectedStarIndexProperty.value];
      if (star === undefined) {
        return;
      }
      const timespan = star.timespan;
      const initialDistance = model.planetDistanceProperty.value;

      const destroyTime = model.timePlanetDestroyedProperty.value;
      const limits = HZ_COEFFICIENTS[model.hzModeProperty.value];

      // Position curve. The clip area cuts it off at the zone's edges, so it only shows while the
      // planet is in the zone, as in Flash.
      const curveEnd = Math.min(destroyTime, timespan);
      const curvePoints = star.dataTable.filter((point) => point.time < curveEnd);
      curvePoints.push(sampleStar(star, curveEnd));
      const curveShape = new Shape();
      for (const [index, point] of curvePoints.entries()) {
        const x = timeToX(point.time, timespan);
        const y = ZONE_CHART_TOP + ZONE_CHART_HEIGHT * (1 - zonePosition(point, star, initialDistance, limits));
        if (index === 0) {
          curveShape.moveTo(x, y);
        } else {
          curveShape.lineTo(x, y);
        }
      }
      zoneCurve.shape = curveShape;

      // Habitability strip: one rectangle per continuous status.
      stripBands.children = computeStatusIntervals(star, initialDistance, limits, destroyTime).map(
        ({ start, end, status }) => {
          const x = timeToX(start, timespan);
          return new Rectangle(x, STRIP_TOP, timeToX(end, timespan) - x, STRIP_HEIGHT, {
            fill: STATUS_COLORS[status],
          });
        },
      );

      // Axis tick labels (My / Gy).
      axisTicksLayer.removeAllChildren();
      const tickCount = 8;
      for (let i = 0; i <= tickCount; i++) {
        const timeMyr = (i / tickCount) * timespan;
        const x = timeToX(timeMyr, timespan);
        axisTicksLayer.addChild(
          new Line(x, STRIP_TOP + STRIP_HEIGHT, x, STRIP_TOP + STRIP_HEIGHT + 4, {
            stroke: HabitableZonesColors.textColorProperty,
            lineWidth: 1,
          }),
        );
        axisTicksLayer.addChild(
          new Text(
            formatAgeMyr(
              timeMyr,
              strings.ageGigayearsPatternStringProperty.value,
              strings.ageMegayearsPatternStringProperty.value,
            ),
            {
              font: TICK_FONT,
              fill: HabitableZonesColors.textColorProperty,
              centerX: x,
              top: AXIS_LABEL_Y,
              maxWidth: 90,
            },
          ),
        );
      }

      // Epoch markers: a grid line at every catalog transition, but — like the
      // Flash original — labels only at the start, the end of the main sequence,
      // and the star's final state, so they never pile up near the end of life.
      epochTicksLayer.removeAllChildren();
      for (const epoch of star.epochsList) {
        const x = timeToX(epoch.time, timespan);
        epochTicksLayer.addChild(
          new Line(x, ZONE_CHART_TOP, x, STRIP_TOP + STRIP_HEIGHT, {
            stroke: HabitableZonesColors.gridColorProperty,
            lineWidth: 1,
          }),
        );
      }
      const epochs = star.epochsList;
      const endOfMainSequence = epochs[1];
      const finalEpoch = epochs.length > 2 ? epochs[epochs.length - 1] : undefined;
      // The start label sits inside the chart's top-left corner, clear of the header readout.
      epochTicksLayer.addChild(
        new Text(strings.epochMainSequenceStringProperty.value, {
          font: TICK_FONT,
          fill: HabitableZonesColors.textColorProperty,
          maxWidth: 160,
          left: 3,
          top: ZONE_CHART_TOP + 3,
        }),
      );
      const epochLabels: { time: number; label: string; row: number }[] = [];
      if (endOfMainSequence !== undefined) {
        epochLabels.push({ time: endOfMainSequence.time, label: strings.epochStopFusingStringProperty.value, row: 0 });
      }
      if (finalEpoch !== undefined) {
        epochLabels.push({ time: finalEpoch.time, label: finalEpochLabel(finalEpoch.type), row: 1 });
      }
      for (const { time, label, row } of epochLabels) {
        const text = new Text(label, {
          font: TICK_FONT,
          fill: HabitableZonesColors.textColorProperty,
          maxWidth: 160,
          centerX: timeToX(time, timespan),
          bottom: ZONE_CHART_TOP - 2 - row * EPOCH_LABEL_ROW_HEIGHT,
        });
        text.left = Math.max(0, Math.min(text.left, TIMELINE_WIDTH - text.width));
        epochTicksLayer.addChild(text);
      }

      // Event markers: tidal lock (only when wide enough to see, as in Flash) and destruction.
      eventMarkersLayer.removeAllChildren();
      const addMarker = (timeMyr: number, color: typeof HabitableZonesColors.tooHotColorProperty): void => {
        if (!Number.isFinite(timeMyr) || timeMyr > timespan) {
          return;
        }
        const x = timeToX(timeMyr, timespan);
        eventMarkersLayer.addChild(
          new Line(x, ZONE_CHART_TOP, x, STRIP_TOP + STRIP_HEIGHT, {
            stroke: color,
            lineWidth: 2,
            lineDash: [3, 3],
          }),
        );
      };
      const lockTime = model.timePlanetTidallyLockedProperty.value;
      if (isTidalLockMarkerVisible(lockTime, timespan, TIMELINE_WIDTH) && lockTime < destroyTime) {
        addMarker(lockTime, HabitableZonesColors.orbitStrokeColorProperty);
      }
      addMarker(destroyTime, HabitableZonesColors.tooHotColorProperty);
    };

    // ── Draggable cursor ───────────────────────────────────────────────────────
    const cursorLine = new Line(0, ZONE_CHART_TOP, 0, STRIP_TOP + STRIP_HEIGHT, {
      stroke: HabitableZonesColors.accentColorProperty,
      lineWidth: 2,
      cursor: "ew-resize",
      tagName: "div",
      focusable: true,
      focusHighlight: Shape.rectangle(-6, ZONE_CHART_TOP - 4, 12, STRIP_TOP + STRIP_HEIGHT - ZONE_CHART_TOP + 8),
      accessibleName: a11y.controls.timelineCursorStringProperty,
      accessibleHelpText: a11y.controls.timelineCursorHelpTextStringProperty,
    });
    const updateCursor = (): void => {
      const star = SHZ_STARS[model.selectedStarIndexProperty.value];
      if (star === undefined) {
        return;
      }
      cursorLine.x = timeToX(model.ageProperty.value, star.timespan);
    };
    cursorLine.addInputListener(
      new RichDragListener({
        dragListenerOptions: {
          drag: (event) => {
            const star = SHZ_STARS[model.selectedStarIndexProperty.value];
            if (star === undefined) {
              return;
            }
            const localPoint = cursorLine.globalToParentPoint(event.pointer.point);
            const x = Math.max(0, Math.min(TIMELINE_WIDTH, localPoint.x));
            model.ageProperty.value = xToTime(x, star.timespan);
          },
        },
        keyboardDragListenerOptions: {
          keyboardDragDirection: "leftRight",
          // The age step is a fraction of the selected star's lifetime, which differs per star, so
          // the drag deltas are expressed in whole AGE_STEP units and scaled below. Without an
          // explicit dragDelta this would fall back to continuous drag and step once per animation
          // frame; taking modelDelta's magnitude (rather than just its sign) is also what makes
          // shiftDragDelta produce the finer step it advertises.
          dragDelta: AGE_KEY_STEP,
          shiftDragDelta: AGE_KEY_SHIFT_STEP,
          drag: (_event, listener) => {
            const star = SHZ_STARS[model.selectedStarIndexProperty.value];
            if (star === undefined || star.timespan === 0) {
              return;
            }
            const delta = listener.modelDelta.x * (star.timespan * AGE_STEP_FRACTION);
            model.ageProperty.value = Math.max(0, Math.min(star.timespan, model.ageProperty.value + delta));
          },
        },
      }),
    );

    // One rebuild per input change. The destruction and tidal-lock times derive from the star and
    // distance, and the model registered those DerivedProperties first, so they are already current.
    Multilink.multilink([model.selectedStarIndexProperty, model.planetDistanceProperty, model.hzModeProperty], rebuild);
    // Tick and epoch labels read localized strings by value; rebuild on locale change.
    Multilink.lazyMultilinkAny(
      [
        strings.ageGigayearsPatternStringProperty,
        strings.ageMegayearsPatternStringProperty,
        strings.epochMainSequenceStringProperty,
        strings.epochStopFusingStringProperty,
        strings.epochWhiteDwarfStringProperty,
        strings.epochNeutronStarStringProperty,
        strings.epochBlackHoleStringProperty,
        strings.epochDisruptedStringProperty,
      ],
      rebuild,
    );
    model.ageProperty.link(updateCursor);
    model.selectedStarIndexProperty.link(updateCursor);

    this.children = [
      header,
      zoneChartRect,
      stripClip,
      zoneCurveClip,
      tooHotLine,
      tooColdLine,
      tooHotLabel,
      tooColdLabel,
      axisTicksLayer,
      epochTicksLayer,
      eventMarkersLayer,
      cursorLine,
    ];
    this.timelineCursor = cursorLine;
  }
}
