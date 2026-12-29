# AGENTS.md — Habitable Zones

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).

## Project

SceneryStack port of the NAAP **Habitable Zones** lab. Two screens explore where liquid-water conditions can persist — around an evolving star, and across the Milky Way. Architecture and formulas: [doc/model.md](doc/model.md), [doc/implementation-notes.md](doc/implementation-notes.md).

- **Circumstellar** (`src/circumstellar/`) — star evolution track, moving circumstellar HZ, orbiting planet, six real exoplanet presets.
- **Galactic** (`src/galactic/`) — galactocentric radius vs metallicity, catastrophic-event risk, and combined habitability.

Shared code uses the `HabitableZones` prefix; per-screen code uses `Circumstellar` / `Galactic`. Concept-named folders, no `-screen` suffix.

## Key files

| Area | Location |
|---|---|
| Screens | `src/circumstellar/CircumstellarScreen.ts`, `src/galactic/GalacticScreen.ts` |
| Circumstellar model | `circumstellar/model/CircumstellarModel.ts`, `StarEvolution.ts`, `shzStars.ts`, `planetEvolution.ts`, `habitabilityTimeline.ts`, `realSystems.ts` |
| Galactic model | `galactic/model/GalacticModel.ts`, `galacticHabitability.ts` |
| Shared UI | `src/common/HabitableZonesPanel.ts`, `HabitableZonesButtonOptions.ts`, `HabitableZonesHotkeyData.ts` |
| Animation | `src/common/TimeModel.ts` (partial use on Circumstellar) |
| Colors / constants | `src/HabitableZonesColors.ts`, `src/HabitableZonesConstants.ts` |
| Strings | `src/i18n/StringManager.ts` |
| Preferences | `src/preferences/`: query params `hzLimits`, `system` (startup presets for Circumstellar; see `doc/implementation-notes.md`); preferences model empty; `createSimulationPreferences` returns `[]`, which hides the empty Simulation tab on purpose |
| Entry | `src/main.ts` |

## Model

Two **independent** screen models — no shared root state.

| Screen | Model | Notes |
|---|---|---|
| **Circumstellar** | `CircumstellarModel` | 17-star evolution catalog (0.3–30 M☉); HZ edges `d = √(L/L☉) × c`; optimistic vs conservative limits; planet at zero-age distance *d₀* with effective distance *d_eff = d₀·(M₀/M(t))*; destruction marker when engulfed; six real-system presets |
| **Galactic** | `GalacticModel` | Parametric metallicity, risk, and habitability vs galactocentric radius; GHZ annulus from combined score |

**Shared gotchas**

- HZ scaling uses **`√(L/L☉)`** with optimistic coefficients (0.8 / 1.5 AU for a solar twin) or conservative (0.95 / 1.37).
- **Tidal-locking time** is evaluated at the **zero-age distance *d₀*** — it does not update as the orbit stretches with stellar mass loss.
- Never hide `planetNode` when the planet is destroyed; fade its artwork. Hiding it mid-drag breaks all input.
- The 4 px **tidal-lock marker** rule is view-only (`SHZTimelineNode`); never apply it to `timePlanetTidallyLockedProperty`, or close-in planets stop reporting as locked.
- Galactic radial curves are a **parametric reconstruction** of NAAP pedagogy, not a byte-for-byte port of unpublished Flash formulae.
- Full stellar lifetime ≈ **120 s wall-clock** at 1× animation on Circumstellar.

## Accessibility

Follows the shared [OpenLyceum accessibility convention](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).
Each screen registers `*ScreenSummaryContent` and explicit `pdomOrder` on its `*ScreenView`. A11y strings live under `a11y.circumstellar` and `a11y.galactic` in each locale JSON, via `StringManager.getCircumstellarA11yStrings()` / `getGalacticA11yStrings()`. Keep `currentDetailsContent` live over model state; every interactive node needs an `accessibleName`.

## Compliance carve-outs

- `biome.json`: excludes `src/circumstellar/model/shzStars.ts`, a 480 KB typed transcription of the NAAP stellar-evolution catalog (vendored data).

## Testing

| Path | Purpose |
|---|---|
| `vitest.config.ts` | Test environment + `setupFiles`; `execArgv: ["--expose-gc"]` with memory-leak suite |
| `tests/setup.ts` | Canvas / AudioContext mocks + `init({ name: "…" })` before SceneryStack imports |
| `tests/**/*.test.ts` | Model/physics unit tests |
| `tests/memory-leak.test.ts` | WeakRef + `forceGC` dispose regression (fleet pattern) |

| File | Covers |
|---|---|
| `StarEvolution.test.ts` | Catalog sampling, luminosity/temperature/radius |
| `planetEvolution.test.ts` | *d_eff*, Roche limit, destruction scan, tidal lock |
| `galacticHabitability.test.ts` | Metallicity, risk, habitability, GHZ bounds (Sun inside ~7–10 kpc) |
| `TimeModel.test.ts` | Play/pause elapsed time |
| `formatAge.test.ts` | Age readout in My / Gy |
| `circumstellar/model/CircumstellarModel.test.ts` | Planet-distance and age-range clamping across star switches, scrubbing and reset; tidal-lock state; replay at end of track; `?hzLimits` / `?system` startup presets and their reset |
| `circumstellar/model/habitabilityTimeline.test.ts` | Timeline curve and strip agree with `planetStatusProperty` |
| `circumstellar/model/realSystems.test.ts` | Preset distances against published values |
| `circumstellar/view/*.test.ts` | Diagram label positions, log distance control, readout formats |
| `galactic/model/GalacticModel.test.ts` | Zone edges and reset |
| `browser/circumstellar.spec.ts` | Planet destruction by keyboard and mouse, star and distance sliders (`npm run test:browser`) |
| `memory-leak.test.ts` | Dispose regression (`TimeModel`; the screen models live for the whole sim) |

  Duration is 30s by default; override with `npm run test:fuzz -- 90` or `FUZZ_DURATION=90`.

## Development notes

- **`npm run decompile`** extracts NAAP Flash ActionScript via JPEXS FFDec from `../Baseline/Astronomy/flash-animations` into gitignored `NAAP/decompiled/`.
- Screens are independent; see [SceneryStackTemplate `doc/multi-screen.md`](https://github.com/OpenLyceum/SceneryStackTemplate/blob/main/doc/multi-screen.md) for the fleet multi-screen pattern.
- After `npm run build`, the sim is installable offline via Workbox (`dist/manifest.webmanifest`).
