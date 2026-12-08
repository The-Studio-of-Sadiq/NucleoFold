# NucleoFold

**Nuclear Potential Workbench** — explore the interaction, understand the potential.

NucleoFold is a computational workbench for nucleus–nucleus interaction potentials and Coulomb barriers. It runs the
**DFMSPH22** double-folding C code (I. I. Gontchar, M. V. Chushnyakova, N. A. Khmyrova) compiled to WebAssembly, with a
TypeScript engine as an in-browser fallback. It installs as a Progressive Web App.

Live: https://nucleofold.vercel.app

Validation against the authors' original code and published test runs: [validations/](validations/README.md)

## Features

- Double-folding nuclear + Coulomb potential of two spherical nuclei, barrier height/radius, curvature (ħω)
- Densities: 2pF / 3pF / Gaussian / harmonic-oscillator profiles, tabulated densities, separate proton and neutron profiles
- NN forces: M3Y-Reid, M3Y-Paris, Migdal, RMF (NL1, NL2, NL3, FSU, TM1, HS) with density dependence DDM3Y1, CDM3Y1–6, BDM3Y1
- Direct / exchange split of the nuclear and Coulomb terms
- Editable NN and RMF parameters (`INP_NN_forces.c`); defaults are the authors' published table
- Woods–Saxon and Gontchar–Kim fits near the barrier
- Energy and isotope batch scans with CSV export
- Dark and light themes, mobile layout, offline-capable PWA

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000 (Express API + Vite)
npm run build      # production bundle
```

The C engine ships prebuilt as `engine/dfmsph22.wasm`. To rebuild it you need zig:
`zig cc -target wasm32-wasi -O2 -s -std=c99 dfmsph22.c -lm -o engine/dfmsph22.wasm`.

## Validation

With the authors' test inputs (Mendeley Data, doi:10.17632/n6bsf4zxcz.3) the engine reproduces the published barrier
heights and WS/GK fit coefficients. Two deliberate corrections differ from the original output: the barrier radius is read
at the grid point of the maximum (the original reports it two steps late), and ħω includes the factor 2 from
U = B + C₂x² (ħω = ħ·√(2|C₂|/μ)).

## Credits

- DFMSPH22 C code: I. I. Gontchar, M. V. Chushnyakova, N. A. Khmyrova; Mendeley Data doi:10.17632/n6bsf4zxcz.3
- NucleoFold: The Studio of Sadiq — open scientific software ecosystem
