# Habitable Zones — Model

The physics and its limits, for educators. Architecture and design decisions are in
[implementation-notes.md](./implementation-notes.md). HabitabilityLab is the newer, Kopparapu-based
successor; this sim stays a faithful port of the NAAP lab.

## Overview

This sim ports the NAAP *Habitable Zones* lab and has two screens that ask where liquid-water
conditions can persist — around a single star, and across the Milky Way.

- **Circumstellar** follows a star through its evolutionary track. As luminosity changes, the
  circumstellar habitable zone (HZ) moves. Students place a planet at a chosen distance, scrub or play
  the stellar timeline, switch between optimistic and conservative HZ limits, overlay solar-system
  reference orbits, and load six real exoplanet systems. Timeline markers show when the planet
  becomes **tidally locked** and when it would be **destroyed** as the star expands; the status
  readout reports both.
- **Galactic** lets students pick a galactocentric radius and read off normalized metallicity,
  catastrophic-event risk, and a combined habitability score. The galactic habitable zone (GHZ) is the
  annular band where metallicity is high enough and risk low enough. Those radial curves are a
  **parametric reconstruction** of the NAAP pedagogy, not a byte-for-byte port of unpublished Flash
  formulae.

Together the screens connect "is this orbit temperate?" with "is this neighborhood of the Galaxy
favorable for rocky planets and long-term stability?"

## Quantities and units

| Quantity | Symbol | Units | Range / notes |
|---|---|---|---|
| Stellar mass (catalog) | M₀ | M☉ | 0.3–30 (17-star evolution catalog) |
| Stellar age | t | Myr since ZAMS (catalog units) | 0 – star's timespan |
| Luminosity / radius / Teff | L, R, T | L☉, R☉, K | sampled from the track |
| Planet distance (zero-age) | d₀ | AU | 0.01–500 (default 1) |
| Effective planet distance | d_eff | AU | scales as M₀/M(t) |
| HZ inner / outer | d_in, d_out | AU | √(L/L☉) × coefficients |
| Diagram zoom | — | AU scale | 25 discrete levels, 0.005–100 AU |
| Animation rate | — | × | 0.1–2, default 1 (full lifetime = 120 s wall-clock at 1×) |
| Galactocentric radius | R | kiloparsecs (kpc) | 1.2–22 (Sun 8 kpc) |
| Metallicity / risk / habitability | — | normalized 0–1 | Galactic screen |

## Governing equations

### Circumstellar habitable zone

At each age the star's luminosity *L* (in solar units) sets the HZ edges:

```
d_in  = √(L / L☉) · c_in
d_out = √(L / L☉) · c_out
```

Optimistic limits use `c_in = 0.8`, `c_out = 1.5` (AU for a solar twin). Conservative limits use
`0.95` and `1.37`. The planet is classified too hot / temperate / too cold by comparing its
**effective** distance *d_eff* to those edges.

### Orbital distance while the star evolves

As the star loses mass, specific angular momentum conservation in the NAAP model stretches the orbit:

```
d_eff(t) = d₀ · (M₀ / M(t))
```

**Destruction** occurs at the first tabulated age where *d_eff* falls inside a Roche-like limit set
by the star's instantaneous radius R★ and mean density ρ★ (kg m⁻³):

```
d_destroy = R★ · max( 2.44 (ρ★ / 5500)^⅓ , 1.5 )
```

so a planet is destroyed once it is within at least 1.5 stellar radii (Flash `minPlanetDistance`).

**Tidal-locking time** uses the Flash spin-down formula for an Earth-mass, Earth-radius planet
starting with a 24 h day:

```
t_lock = 100 ω M⊕ d₀⁶ / (G M★² R⊕³)        ω = 2π / 24 h
```

It depends strongly on distance (∝ d⁶) and stellar mass (∝ M★⁻²), and is evaluated at the
**zero-age distance d₀**; it does **not** update as the orbit stretches with mass loss. Close-in
planets often lock within the first timeline step.

### Stellar tracks

Seventeen tabulated stars (0.3–30 M☉) store mass, log luminosity, log radius, and log temperature
versus age. Values at intermediate ages are linearly interpolated from a compressed track (every 3rd
point + endpoints). Epoch markers follow Hurley–Pols–Tout stellar-type codes for main-sequence end and
final remnant. Zero-age main-sequence Sun in the catalog is dimmer/cooler than present-day Sun.

### Timeline displays

The circumstellar timeline shows:

- A **position curve**: where *d_eff* lies between the HZ edges of the chosen mode, on a log-distance
  scale, ln(d_out / d_eff) / ln(d_out / d_in). The top line ("too hot") is the inner edge and the
  bottom line ("too cold") the outer edge; the curve shows only while the planet is in the zone.
- A **habitability color strip** comparing *d_eff* with the same edges. Status changes are located
  between the tabulated ages, so the strip, the curve and the status readout agree.
- Tidal-lock and destruction markers, epoch labels, and a scrubbable age cursor; play/pause/step
  advance age (one step is 1/200 of the star's lifetime), and pressing play at the end of the track
  replays from age 0.

### Real exoplanet presets

Six systems: Gliese 581, 55 Cancri A, 51 Pegasi, HD 40307, HD 189733, HD 93083. Selecting a preset
locks star mass to the nearest catalog entry, places the primary draggable planet at the **first**
planet's **pericenter** *a(1−e)*, and draws every preset planet's elliptical orbit (star at a focus,
pericenter toward the draggable planet) with a marker at its pericenter. Buttons move the draggable
planet to any of the system's planets.

The values are NAAP's, with one correction: the Flash source puts HD 40307 b at 0.47 AU, a misplaced
decimal. It orbits in 4.3 days at **0.047 AU** (NASA Exoplanet Archive: 0.0468 AU). Two others are
kept but dated. **Gliese 581 d** is no longer listed in the archive because its signal is disputed;
the student guide asks about it. **55 Cancri e** is at 0.038 AU, from an early 2.8-day period; the
archive gives 0.0154 AU (0.74 days). Both values are far inside the habitable zone.

### Galactic habitability (reconstructed)

Relative to the Sun's radius (~8 kpc), metallicity follows a radial [Fe/H] gradient
(~−0.07 dex/kpc), then is normalized across the plotted range. Catastrophic risk falls off
exponentially with radius (e-folding scale 3.5 kpc from inner edge). Combined habitability is:

```
H(R) = Z(R) · (1 − Risk(R))
```

The GHZ is the contiguous annulus where normalized metallicity ≥ **0.2146** and risk ≤ **0.19** — about
**7.0–10.0 kpc** in this reconstruction, close to the commonly cited 7–9 kpc (Lineweaver et al. 2004).
The default Sun location at **8 kpc** is **inside** it (Z ≈ 0.31, risk ≈ 0.14, H ≈ 0.27). The combined
score *H* peaks further in (~4.6 kpc, H ≈ 0.35) because the GHZ edges are separate pass/fail criteria, not a
cut on *H*. Habitability is shown as a numeric readout; plots show metallicity and risk only.

## Initial conditions (Circumstellar reset)

Sun (1 M☉), age 0, planet at 1 AU, optimistic HZ, reference orbits on, grid off, no real system,
animation rate 1×. The Galactic screen starts at the Sun's 8 kpc.

## Simplifications and assumptions

- Circumstellar HZ uses **insolation-only** scaling with luminosity; no climate, atmosphere, or
  greenhouse modeling beyond the optimistic/conservative coefficient pairs.
- Planet is a test particle: no feedback on the star; tidal lock and destruction are diagnostic
  markers, not full dynamical integrations.
- Reference solar-system orbits are **circular** fixed semi-major axes (Mercury through Neptune; eight
  orbits).
- The orbit keeps stretching as M₀/M through a supernova, up to about 9 times wider for 15 M☉. A sudden
  loss of more than half the star's mass would normally unbind the planet instead.
- Choosing another star sets the age to 0, since lifetimes run from 7 My to 490 Gy.
- The catalog's black-hole luminosity and temperature are placeholders, so the readouts hide them.
- Destruction is checked only at the tabulated track ages, and tidal drag is ignored.
- Constants follow the Flash source (1 R☉ = 0.00465 AU on the diagram, M☉ = 1.99 × 10³⁰ kg in the
  destruction test, 2 × 10³⁰ kg in the tidal-lock formula) rather than current nominal values.
- Tidal-lock timeline marker is not drawn if it would sit within 4 px of the start of the 900 px
  timeline (as in Flash); the planet still reports as tidally locked once that time has passed.
- Galactic curves are **pedagogical reconstructions**, not the original Flash plot data or a full
  chemical-evolution model.

## References

- NAAP *Habitable Zones* lab: circumstellar and galactic simulators / student guide under
  `../Baseline/Astronomy/astroUNL/naap/` (Flash sources under `../Baseline/Astronomy/flash-animations/`).
- Hurley, Pols & Tout 2000, MNRAS 315, 543 (single-star evolution behind the tracks).
- Lineweaver, Fenner & Gibson 2004, Science 303, 59 (galactic habitable zone, 7–9 kpc).
- Circumstellar evolution catalog transcribed from the NAAP circumstellar habitable-zone simulator
  (`shzStars` data; Hurley, Pols & Tout 2000 stellar-type codes).
- Galactic metallicity gradient scale consistent with published Milky Way [Fe/H] gradients (e.g. Lin
  et al. 2017); risk/habitability thresholds chosen for classroom GHZ geometry.
- Real-system presets transcribed from the NAAP simulator, not from a current catalog, except HD 40307 b (NASA Exoplanet
  Archive, checked 2026-12-24).
