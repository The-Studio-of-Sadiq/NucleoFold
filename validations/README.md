# NucleoFold validation

This folder records the tests that check NucleoFold's DFMSPH22 C engine (`engine/dfmsph22.wasm`) against the authors'
original code and published outputs. All numbers were re-run on 2026-12-08.

| File | What it holds |
| --- | --- |
| [authors-test-runs.csv](authors-test-runs.csv) | The authors' two published test runs: published output vs. the original code rebuilt by us vs. NucleoFold |
| [nn-force-sweep.csv](nn-force-sweep.csv) | All 9 NN forces (M3Y-Reid, M3Y-Paris, Migdal, RMF NL1/NL2/NL3/FSU/TM1/HS) on 12C+120Te, original code vs. NucleoFold |
| [live-api-presets.csv](live-api-presets.csv) | The 6 app presets run through the live API (https://nucleofold.vercel.app), C engine and TypeScript engine |
| [run-engine.mjs](run-engine.mjs) | Node script that runs any DFMSPH22 wasm build on an input folder |

## Reference data

- Source: DFMSPH22 by I. I. Gontchar, M. V. Chushnyakova and N. A. Khmyrova, Mendeley Data,
  doi:[10.17632/n6bsf4zxcz.3](https://doi.org/10.17632/n6bsf4zxcz.3). The archive's SHA-256 matched the published one.
- `Test_run_1`: p+58Ni, RMF NL2, no density dependence, no fits.
- `Test_run_2`: 12C+120Te, M3Y-Paris with finite-range exchange, density dependence set 3 (CDM3Y3), Woods–Saxon and
  Gontchar–Kim fits.

## Method

1. **Original code.** The authors' unmodified sources (`0_DFMSPH22_code`) were compiled to `wasm32-wasi` with zig as one
   unity build (`orig.c` including every `.c` file, run from the source folder; duplicate `dfmsph_def.h` includes and the
   final `getchar()` removed so it runs headless).
2. **Runs.** Each build was run with `run-engine.mjs` on the authors' input files, and the result line of
   `out_dfmsph22.c` was compared column by column.
3. **Force sweep.** `Test_run_2`'s reaction (12C+120Te, E_cm 63 MeV) was run with `key_vNN` = 0, 1, 2, 11, 12, 13, 14,
   21, 23, finite-range exchange, no density dependence, and the authors' `INP_NN_forces.c` table (the same table
   NucleoFold now uses as its defaults).
4. **Live API.** Each preset from `/api/presets` was posted to `/api/calculate` with `engine: "c"` and `engine: "ts"`.

## Results

### 1. The original code reproduces the published outputs exactly

Every column of the rebuilt original matches the published `out_dfmsph22.c` for both test runs. Only the printf style
of the exponent differs (`0.0e+000` on Windows vs. `0.0e+00` in wasm). This shows the wasm toolchain itself does not
change the physics.

### 2. NucleoFold matches the original, apart from two deliberate fixes

| Quantity | Result |
| --- | --- |
| Barrier height U_b, Coulomb barrier B_Z, U_b/B_Z | identical in every run |
| WS fit (V_WS, r_WS, a_WS, number of points) | identical |
| GK fit (A0, A1, A2, r0, a) | identical |
| Minimum χ² of the fits | close: WS 4.5e-4 vs 4.6e-4, GK 5.28e-4 vs 5.6e-4 (same best-fit parameters) |
| Barrier radius R_b | 0.02 fm smaller: **deliberate fix** |
| ħω | larger by about √2: **deliberate fix** |
| C2b, C3b, R_b/(RP0+RT0) | slightly different because they are taken at the corrected R_b |

The two fixes:

- **Barrier radius.** The original reports R_b two grid steps (2 × 0.01 fm) after the maximum. NucleoFold reports the
  grid point of the maximum.
- **ħω.** With U = B + C₂x², the curvature is ħω = ħ·√(2|C₂|/μ). The original leaves out the factor 2. Check on
  Test_run_2: 2.71 × √2 × √(1.97/1.93) = 3.87 MeV, which is NucleoFold's value.

### 3. RMF forces with the authors' table

| Force | U_b (MeV) | Barrier |
| --- | --- | --- |
| NL2 | 39.30 | normal |
| TM1 | 33.68 | normal |
| HS | 40.38 | normal |
| NL1 | 372.68 | repulsive, no physical barrier |
| NL3 | 2975.49 | repulsive, no physical barrier |
| FSUGold | 950.81 | repulsive, no physical barrier |

Without density dependence, NL1, NL3 and FSUGold give a repulsive nuclear potential near the barrier. The authors'
original code gives exactly the same numbers, so this is how these parameter sets behave, not a NucleoFold bug. The
app's RMF note says so.

### 4. Live API (https://nucleofold.vercel.app)

- `/api/engine-status`: `cEngineAvailable: true`, engine `wasm32-wasi`.
- All 6 presets returned `isNativeExecution: true` on the C engine, in about 0.7–1.8 s per request. For example,
  16O+208Pb gives V_b 71.13 MeV, R_b 12.0 fm and ħω 4.76 MeV.
- The TypeScript engine is a faster approximation. Its barrier heights are 3–6 % higher than the C engine's and its
  Woods–Saxon fit is coarser (rms 0.12), so the C engine is the reference.

## App checks (done during the NucleoFold redesign; not re-run here)

- `tsc --noEmit` and `vite build` pass.
- Overview, New Calculation and Results views work in the dark and light themes.
- At 375 px width: no sideways scrolling, and the menu drawer opens and closes.
- The header and sidebar stay in place while the page scrolls.
- A C-engine run in the browser filled the Results Summary (barrier height, barrier radius, χ², runtime).

## Reproduce

```bash
# NucleoFold engine on the authors' test run (input folder from the Mendeley archive)
node validations/run-engine.mjs engine/dfmsph22.wasm <path>/DFMSPH22/Test_run_2 | tail -1
```

For the original code, build `0_DFMSPH22_code` with
`zig cc -target wasm32-wasi -O2 -s -std=c99 orig.c -lm -o orig.wasm` as described in the Method section, then run the same
script with `orig.wasm`.
