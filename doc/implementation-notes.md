# Habitable Zones — Implementation Notes

Developer-facing notes on the architecture. Educator-facing physics are in [model.md](./model.md).

## Architecture

Two independent screens, each `Screen<Model, ScreenView>`. No shared root model.

```
src/main.ts
  ├─ CircumstellarScreen   (Screen<CircumstellarModel, CircumstellarScreenView>)
  └─ GalacticScreen        (Screen<GalacticModel, GalacticScreenView>)

src/circumstellar/
  CircumstellarScreen.ts
  model/
    CircumstellarModel.ts       coordinator + classifyPlanetDistance()
    StarEvolution.ts            sampleStar, luminosity, temperatureK, radiusSolar
    shzStars.ts                 SHZ_STARS catalog (17 masses; compressed tables)
    habitabilityTimeline.ts     position curve + status intervals over the star's life
    planetEvolution.ts          d_eff, Roche, tidal lock, destruction scan
    realSystems.ts              6 presets + NONE
    findStarIndexByMass.ts      nearest catalog mass for real-system lock
  view/
    SHZDiagramNode, SHZTimelineNode, HRDiagramNode, CircumstellarControlPanel, GeneralSettingsPanel

src/galactic/
  GalacticScreen.ts
  model/
    GalacticModel.ts
    galacticHabitability.ts       parametric Z, risk, H; findGhzBounds()
  view/
    MilkyWayDiscNode, GalacticRadiusPlotNode, GalacticControlPanel

src/common/
  TimeModel.ts                    play/pause only — partial use on Circumstellar
  HabitableZonesPanel.ts, HabitableZonesButtonOptions.ts, HabitableZonesHotkeyData.ts

src/HabitableZonesConstants.ts    HZ coeffs, ranges, diagram/timeline layout, playback duration
src/preferences/                  query parameters (hzLimits, system) and the fullTrack preference
```

Data flows Model → View through AXON `Property` / `DerivedProperty` / `Multilink`.

## CircumstellarModel

| Property | Role |
|---|---|
| `selectedStarIndexProperty`, `ageProperty` | Catalog star + timeline position |
| `planetDistanceProperty` (d₀), `displayPlanetDistanceProperty` (d_eff UI) | Dual distance with sync guards |
| `hzModeProperty` | Optimistic vs conservative |
| `selectedRealSystemIdProperty`, `isStarMassLockedProperty` | Preset systems |
| `diagramZoomLevelProperty`, `showReferenceOrbitsProperty`, `showGridProperty` | Diagram |
| `animationRateProperty`, `timer.isPlayingProperty` | Playback |
| Derived | `luminosityProperty`, `hzInnerProperty`, `hzOuterProperty`, `planetStatusProperty`, `timePlanetDestroyedProperty`, `timePlanetTidallyLockedProperty`, `isPlanetTidallyLockedProperty`, … |

**Stepping:** `step(dt)` advances `ageProperty` directly from `FULL_STAR_EVOLUTION_PLAYBACK_SECONDS`, star `timespan`, and `animationRateProperty` when playing. **`timer.step(dt)` is never called**; `TimeModel.timeProperty` is unused (`TimeModel` uses the template options API, `new TimeModel()`). Playback pauses at the end of the track; pressing play there resets age to 0.

**Tidal lock:** `timePlanetTidallyLockedProperty` is the raw lock time. The 4 px visibility rule (`isTidalLockMarkerVisible`) is applied only by `SHZTimelineNode` when drawing the marker — never to model state, or fast-locking close-in planets would read as unlocked.

**API highlights:** `setEffectivePlanetDistanceAU()`, `getEffectivePlanetDistanceRange()` (Flash drag limits ∝ M₀/M); `stepTimeline()` — 1/200 of timespan per step button; `zoomDiagramIn()` / `zoomDiagramOut()`.

## Query parameters

Declared and documented in `src/preferences/habitableZonesQueryParameters.ts`; all are `public`. `hzLimits` and `system` are startup presets, not live preferences: the play area already has a live control for each (HZ-limits toggle, real-system combo box), so `CircumstellarScreen` passes them to `new CircumstellarModel({ initialHzMode, initialRealSystemId })` and Reset All returns to them. `fullTrack` is different: it is a preference (Preferences → Simulation), because the play area has no control for it. It applies at once, Reset All leaves it alone, and it is off by default so that the H-R diagram does not give away the star's future.

| Parameter | Valid values | Default | Effect |
|---|---|---|---|
| `hzLimits` | `HZ_MODES` (`optimistic`, `conservative`) | `optimistic` | Initial `hzModeProperty` |
| `system` | `REAL_SYSTEM_PRESET_IDS` (`none` + the six `REAL_SYSTEMS` ids) | `none` | Initial `selectedRealSystemIdProperty`; locks the star mass and places the planet at its first pericenter |
| `fullTrack` | boolean | `false` | `fullTrackVisibleProperty` → the whole life path in `HRDiagramNode` |

`REAL_SYSTEM_PRESET_IDS` lives in `HabitableZonesConstants.ts` because `preferences/` may not import screen code; a test in `CircumstellarModel.test.ts` keeps it in sync with `REAL_SYSTEMS`. `reset()` passes the real-system Property through `none` so a startup preset re-applies its star and planet even when the selection never changed.

Example: `?system=gliese581&hzLimits=conservative`.

## GalacticModel

`selectedRadiusProperty` drives derived `metallicityAtSelectedProperty`, `riskAtSelectedProperty`,
`habitabilityAtSelectedProperty`,
`isInsideGhzProperty`. GHZ bounds (`ghzInnerProperty`, `ghzOuterProperty`) computed **once at module
load** via `findGhzBounds()` (0.05 kpc scan, then bisection); throws if no band found.

`step()` is a no-op.

## View ↔ model contracts (physics-relevant)

- **`SHZTimelineNode`**: position curve and habitability strip both come from `habitabilityTimeline.ts`. One `Multilink`
  over star, d₀ and HZ mode rebuilds the curve, strip, ticks and event markers (tidal lock +
  destruction); it reads the model's derived event times, which are already current because the model
  registered them first.
- **Orbital Radius control**: moves `createLogDistanceProperty()`, a log₁₀ copy of
  `displayPlanetDistanceProperty` (steps of 0.005 decades, 0.001 with Shift).
- **Star-mass control**: a slider over the catalog index, so it snaps to masses that have a track.
- **`planetNode` stays visible when destroyed**: only its artwork fades. Hiding the node would drop
  keyboard focus and interrupt the drag that destroyed the planet.
- **`SHZDiagramNode`**: status colors, elliptical real-system orbit overlays (pericenter on +x),
  blackbody star color.

## Key design decisions

- **Dual distance Properties** with guards — UI shows stretched orbit while preserving zero-age *d₀* for
  some formulas.
- **Compressed `shzStars` catalog** — regenerate via header instructions; do not hand-edit tables.
- **Parametric galactic curves** — thresholds `METALLICITY_THRESHOLD = 0.2146`, `RISK_THRESHOLD = 0.19`
  (GHZ ≈ 7.0–10.0 kpc, Sun inside).
- **Partial `TimeModel` integration** — only `isPlayingProperty`; age math lives in `CircumstellarModel.step`,
  so `TimeModel.timeProperty` stays at 0.
- **Flash constants kept.** Physics constants in `planetEvolution.ts` and `HabitableZonesConstants.ts`
  cite their `MainTimeline.as` / `SHZDiagramStar.as` lines; check them against the decompiled source
  (`npm run decompile`, from `../Baseline/Astronomy/flash-animations/`) before "modernizing" them.
- **Nothing is disposed.** `CircumstellarModel`, `GalacticModel` and both screen views live for the
  sim, so they have no `dispose()`. `SHZTimelineNode` rebuilds its strip and tick nodes whenever the planet
  distance, star or habitable-zone mode changes; the dropped nodes use shared `ProfileColorProperty`
  fills, whose observers are released when the nodes leave the display.

## Testing

| File / command | Covers |
|---|---|
| `tests/StarEvolution.test.ts`, `tests/planetEvolution.test.ts`, `tests/galacticHabitability.test.ts` | Core physics |
| `tests/circumstellar/model/CircumstellarModel.test.ts` | Distance clamping, tidal-lock state, star changes, preset planets, replay at end of track |
| `tests/circumstellar/model/habitabilityTimeline.test.ts`, `realSystems.test.ts` | Curve and strip against `planetStatusProperty`; presets against published distances |
| `tests/circumstellar/view/` | Label positions, log distance control, readout formats |
| `tests/galactic/model/GalacticModel.test.ts` | Zone edges and reset |
| `npm run test:browser` | Destroying the planet by keyboard and mouse, star slider, Orbital Radius steps |
| `tests/formatAge.test.ts` | Age readout |
| `tests/TimeModel.test.ts` | Clock |
| `tests/memory-leak.test.ts` | `TimeModel` disposal (`idempotentDispose: true`) + create/drop GC of both screen models |

