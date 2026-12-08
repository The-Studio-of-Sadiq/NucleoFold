/*
 * Defaults and option tables for the DFMSPH22 C engine inputs.
 * Shared by the native runner (server) and the UI, so both agree on what the C code receives.
 */
import type { CalculationInput, FitSettings, NNForceParams } from '../types/dfmsph.js';

/* INP_NN_forces.c exactly as shipped with DFMSPH22 (Mendeley Data 10.17632/n6bsf4zxcz.3, Test_run_1).
 * RMF rows: m_om m_ro m_si g_om g_ro g_si g_2 g_3 ksi J00(Adel). The C code squares each coupling (R3Y form).
 * Checked 2026-12-08: the authors' unmodified code and this engine give identical barriers with this table;
 * without density dependence NL1, NL3 and FSU are repulsive at the barrier in both, NL2, TM1 and HS are not. */
export const DEFAULT_NN_PARAMS: NNForceParams = {
  reidExchange: [4631.38, -1787.13, -7.8474, 4.0, 2.5, 0.7072],
  reidDirect: [7999.0, -2134.0, -276.0, 0.002, 4.0, 2.5],
  parisExchange: [-1524.25, -518.75, -7.8474, 4.0, 2.5, 0.7072],
  parisDirect: [11061.625, -2537.5, -592.0, 0.002, 4.0, 2.5],
  migdal: [-2.59, 0.54, 0.09, 0.42, 300.0],
  rmf: [
    [795.359, 763.0, 492.25, 13.285, 4.975, 10.138, -12.172, -36.265, 0.0, -592.0],
    [780.0, 763.0, 504.89, 11.493, 5.507, 9.111, -2.304, 13.783, 0.0, -592.0],
    [782.501, 763.0, 508.194, 12.868, 4.474, 10.271, -10.431, -28.885, 0.0, -592.0],
    [782.5, 763.0, 491.5, 14.298, 11.767, 10.592, -4.238, -49.805, 2.046, 0.0],
    [783.0, 770.0, 511.198, 12.614, 4.632, 10.029, -7.233, 0.618, 71.307, 0.0],
    [783.0, 770.0, 520.0, 13.8, 8.08, 10.47, 0.0, 0.0, 0.0, -276.0]
  ]
};

export const NN_EXCHANGE_LABELS = ['Aex1 (MeV)', 'Aex2 (MeV)', 'Aex3 (MeV)', 'aex1 (fm⁻¹)', 'aex2 (fm⁻¹)', 'aex3 (fm⁻¹)'];
export const NN_DIRECT_LABELS = ['A40 (MeV)', 'A25 (MeV)', 'Adel (MeV fm³)', 'CEl', 'a40 (fm⁻¹)', 'a25 (fm⁻¹)'];
export const MIGDAL_LABELS = ['f_ex', "f'_ex", 'f_in', "f'_in", 'C (MeV fm³)'];
export const RMF_LABELS = ['m_ω (MeV)', 'm_ρ (MeV)', 'm_σ (MeV)', 'g_ω', 'g_ρ', 'g_σ', 'g₂ (fm⁻¹)', 'g₃', 'ξ', 'Adel (MeV fm³)'];
export const RMF_ROW_NAMES = ['NL1', 'NL2', 'NL3', 'FSU', 'TM1', 'HS'];

/* key_vN values accepted by FUN_INP(); rmfRow indexes DEFAULT_NN_PARAMS.rmf */
export const KEY_VN_OPTIONS: { value: number; label: string; rmfRow?: number }[] = [
  { value: 0, label: 'M3Y-Reid' },
  { value: 1, label: 'M3Y-Paris' },
  { value: 2, label: 'Migdal' },
  { value: 11, label: 'RMF NL1', rmfRow: 0 },
  { value: 12, label: 'RMF NL2', rmfRow: 1 },
  { value: 13, label: 'RMF NL3', rmfRow: 2 },
  { value: 14, label: 'RMF FSU', rmfRow: 3 },
  { value: 21, label: 'RMF TM1', rmfRow: 4 },
  { value: 23, label: 'RMF HS', rmfRow: 5 }
];

/* CDD alDD beDD gDD from FUN_INP() in dfmsph_inp.c: F(rho) = C (1 + alpha exp(-beta rho) - gamma rho) */
export const KEY_D_OPTIONS: { value: number; label: string; C: number; alpha: number; beta: number; gamma: number }[] = [
  { value: 0, label: 'None', C: 1.0, alpha: 0, beta: 0, gamma: 0 },
  { value: 1, label: 'DDM3Y1', C: 0.2963, alpha: 3.7231, beta: 3.7384, gamma: 0 },
  { value: 2, label: 'CDM3Y1', C: 0.3429, alpha: 3.0232, beta: 3.5512, gamma: 0.5 },
  { value: 3, label: 'CDM3Y2', C: 0.3346, alpha: 3.0357, beta: 3.0685, gamma: 1.0 },
  { value: 4, label: 'CDM3Y3', C: 0.2985, alpha: 3.4528, beta: 2.6388, gamma: 1.5 },
  { value: 5, label: 'CDM3Y4', C: 0.3052, alpha: 3.2998, beta: 2.3180, gamma: 2.0 },
  { value: 6, label: 'CDM3Y5', C: 0.2728, alpha: 3.7367, beta: 1.8294, gamma: 3.0 },
  { value: 7, label: 'CDM3Y6', C: 0.2658, alpha: 3.8033, beta: 1.4099, gamma: 4.0 },
  { value: 8, label: 'BDM3Y1', C: 1.2521, alpha: 0, beta: 0, gamma: 1.7452 }
];

/* Fit grids. WS: as validated earlier. GK: ranges chosen from least-squares GK fits of the C potentials for the presets
 * (16O+208Pb, 40Ca+40Ca, 48Ca+208Pb, 4He+208Pb, 12C+12C gave A0 0-46, A1 -17..2, A2 0-2.3, r0 1.23-1.70, a 0.25-0.97). */
export const DEFAULT_FIT_SETTINGS: FitSettings = {
  fRBstart: 1.25,
  fRBfin: 0.75,
  deliR: 1,
  wsEnabled: true,
  wsR0: { min: 0.90, max: 1.45, step: 0.01 },
  wsV: { min: -400, max: -10, step: 2 },
  wsA: { min: 0.40, max: 0.90, step: 0.01 },
  gkEnabled: false,
  gkR0: { min: 1.0, max: 1.8, step: 0.05 },
  gkA: { min: 0.25, max: 1.05, step: 0.05 },
  gkA0: { min: 0, max: 60, step: 4 },
  gkA1: { min: -20, max: 6, step: 2 },
  gkA2: { min: 0, max: 3, step: 0.5 },
  gkRefinePasses: 2
};

/* key_vN / key_D implied by the TS engine's nnType, used when the input gives no explicit keys */
export function nnKeys(nnType: CalculationInput['nnType']): { key_vN: number; key_D: number } {
  switch (nnType) {
    case 'm3y_reid': return { key_vN: 0, key_D: 0 };
    case 'm3y_paris': return { key_vN: 1, key_D: 0 };
    case 'migdal': return { key_vN: 2, key_D: 0 };
    case 'ddm3y1': return { key_vN: 1, key_D: 1 };
    case 'cdm3y6': return { key_vN: 1, key_D: 7 };
    case 'rmf_nl1': return { key_vN: 11, key_D: 0 };
    case 'rmf_nl2': return { key_vN: 12, key_D: 0 };
    case 'rmf_nl3': return { key_vN: 13, key_D: 0 };
    case 'rmf_tm1': return { key_vN: 21, key_D: 0 };
    default: return { key_vN: 1, key_D: 0 };
  }
}
