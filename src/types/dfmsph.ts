export type DensityType = '2pf' | '3pf' | 'ho' | 'gauss' | 'custom' | 'table';

/*
 * Tabulated density (densityType 'table'), e.g. from Hartree-Fock or electron scattering.
 * Absolute densities in fm^-3 on a UNIFORM grid r[i] = i*dr starting at r = 0 (the C code indexes by r/dr).
 * Written verbatim to inp_rhoP.c / inp_rhoT.c, the format read by FUN_Read_rho() in dfmsph_inp.c:
 * charge, point-proton, point-neutron and matter (= p + n) densities.
 */
export interface DensityTable {
  source?: string;     /* file name or note shown in the UI */
  dr: number;          /* grid step in fm */
  rho_c: number[];     /* charge density */
  rho_p: number[];     /* proton density */
  rho_n: number[];     /* neutron density */
  rho_m: number[];     /* matter density, normally rho_p + rho_n */
}

/* Separate neutron distribution for 2pF/3pF: protons then use the nucleus's c/a/w (normalised to Z), neutrons these (normalised to N) */
export interface NeutronDensityParams {
  c: number;
  a: number;
  w?: number;
}

/*
 * Contents of INP_NN_forces.c (read by FUN_INP()).
 * Exchange blocks: Aex1 Aex2 Aex3 (MeV) aex1 aex2 aex3 (fm^-1).
 * Direct blocks: A40 A25 (MeV) Adel (MeV fm^3, zero-range exchange) CEl (energy slope, 1 - CEl*E/A) a40 a25 (fm^-1).
 * migdal: Mig_fex Mig_fexprime Mig_fin Mig_finprime Mig_C_MF.
 * rmf: 6 rows NL1, NL2, NL3, FSU, TM1, HS (key_vN 11, 12, 13, 14, 21, 23), each
 *      m_om m_ro m_si (MeV) g_om g_ro g_si g_2 (fm^-1) g_3 ksi Adel.
 */
export interface NNForceParams {
  reidExchange: number[];
  reidDirect: number[];
  parisExchange: number[];
  parisDirect: number[];
  migdal: number[];
  rmf: number[][];
}

/* Grid-search ranges for the C fits. Each loop in the C code runs for (x = min; x < max; x += step). */
export interface FitRange {
  min: number;
  max: number;
  step: number;
}

export interface FitSettings {
  fRBstart: number;    /* fit window upper edge, in units of r_bar (default 1.25) */
  fRBfin: number;      /* fit window lower edge, in units of r_bar (default 0.75) */
  deliR: number;       /* use every deliR-th grid point (default 1) */
  wsEnabled: boolean;  /* FUN_WS_DFP: U = V/(1+exp((R - r0*(AP^1/3+AT^1/3))/a)) */
  wsR0: FitRange;
  wsV: FitRange;
  wsA: FitRange;
  gkEnabled: boolean;  /* FUN_GK_DFP: U = -(A0 + A1*x + A2*x^2) ln(1 + exp(-x/a)), x = R - r0*(AP^1/3+AT^1/3) */
  gkR0: FitRange;
  gkA: FitRange;
  gkA0: FitRange;
  gkA1: FitRange;
  gkA2: FitRange;
  gkRefinePasses: number; /* extra C runs, each on a grid 4x finer centred on the previous best (default 2) */
}

export type NNInteractionType = 
  | 'm3y_paris'
  | 'm3y_reid'
  | 'cdm3y6'
  | 'ddm3y1'
  | 'migdal'
  | 'rmf_nl1'
  | 'rmf_nl2'
  | 'rmf_nl3'
  | 'rmf_tm1';

export interface NucleusConfig {
  name: string;
  Z: number;
  A: number;
  massMeV?: number;
  densityType: DensityType;
  c: number;        /* Half-density radius in fm */
  a: number;        /* Diffuseness parameter in fm */
  w: number;        /* 3pF parameter */
  b_ho?: number;    /* HO oscillator parameter in fm */
  alpha_ho?: number;/* HO alpha parameter */
  table?: DensityTable;              /* required when densityType === 'table' */
  neutron?: NeutronDensityParams;    /* optional separate neutron 2pF/3pF parameters */
}

export interface CalculationInput {
  proj: NucleusConfig;
  targ: NucleusConfig;
  nnType: NNInteractionType;
  energyLab: number;   /* Lab beam energy in MeV */
  Lwave: number;       /* Angular momentum quantum number L */
  Rmin: number;        /* Minimum R in fm */
  Rmax: number;        /* Maximum R in fm */
  Rstep: number;       /* Radial step dR in fm */

  /* Advanced DFMSPH Tuning Parameters */
  k_up?: number;         /* Momentum-space integration cutoff k_up (default 3.0 fm^-1) */
  Crup?: number;         /* Real-space density integration cutoff multiplier Crup (default 1.5) */
  eps_iter?: number;     /* Iteration convergence tolerance (default 0.0001) */
  iter_up?: number;     /* Max exchange iteration count (default 30) */
  r00?: number;          /* Nuclear radius parameter r00 (default 1.20 fm) */
  dr_density?: number;   /* Density table radial step dr in fm (default 0.10 fm) */
  rMax_density?: number; /* Density table max radius rMax in fm (default 15.0 fm; the C engine never uses less than max(15, Crup*r00*A^(1/3)+4)) */
  key_ex?: number;       /* Knock-on exchange switch: 1 = finite-range, 0 = zero-range (delta) */
  key_C?: number;        /* Coulomb potential switch: Coulomb exchange: 1 = direct + exchange, 0 = direct only */
  vNN_scale?: number;    /* Re-normalization / strength scale factor for V_df (default 1.0) */

  /* Native C engine only (DFMSPH22 inputs that the TS engine does not model) */
  key_vN?: number;       /* NN force: 0 M3Y-Reid, 1 M3Y-Paris, 2 Migdal, 11 NL1, 12 NL2, 13 NL3, 14 FSU, 21 TM1, 23 HS; default from nnType */
  key_D?: number;        /* density dependence 0-8 (CDD table in dfmsph_inp.c); default from nnType */
  AdelCorr?: number;     /* correction added to the zero-range exchange strength Adel, MeV fm^3 (default 0) */
  nnParams?: NNForceParams; /* INP_NN_forces.c contents; default DEFAULT_NN_PARAMS */
  fit?: FitSettings;     /* WS / GK fit settings; default DEFAULT_FIT_SETTINGS */
  runNumber?: number;    /* NUM written to number.c, so batch runs are numbered like the C code's own sequence */
}

export interface RadialPoint {
  R: number;           /* Inter-nuclear distance in fm */
  V_df: number;        /* Double folding nuclear potential in MeV */
  V_c: number;         /* Coulomb potential in MeV */
  V_cent: number;      /* Centrifugal potential in MeV */
  V_tot: number;       /* Total potential V_df + V_c + V_cent in MeV */
  V_ws: number;        /* Woods-Saxon fit potential in MeV */
  /* Native C engine only (OUT_U_R.c columns 7-10 and 6) */
  V_ndir?: number;     /* direct nuclear UND */
  V_nex?: number;      /* exchange nuclear Uex (UN - UND) */
  V_cdir?: number;     /* direct Coulomb UCD */
  V_cex?: number;      /* exchange Coulomb UCex (UC - UCD) */
  V_gk?: number;       /* GK-fit nuclear potential + Coulomb, comparable to V_ws */
}

export interface DensityPoint {
  r: number;           /* Radius in fm */
  rho_proj: number;    /* Projectile density in fm^-3 */
  rho_targ: number;    /* Target density in fm^-3 */
}

export interface BarrierResult {
  V_b: number;         /* Coulomb barrier height in MeV */
  R_b: number;         /* Barrier radius in fm */
  hbar_omega: number;  /* Barrier curvature hbar*omega in MeV */
  V0_ws: number;       /* Fitted Woods-Saxon depth V0 in MeV */
  R0_ws: number;       /* Fitted Woods-Saxon radius R0 in fm */
  a_ws: number;        /* Fitted Woods-Saxon diffuseness a in fm */
  rms_fit: number;     /* RMS fit error in MeV */
}

export interface FusionCrossSectionPoint {
  E_cm: number;        /* Center-of-mass energy in MeV */
  crossSectionMb: number; /* Cross section in millibarns (mb) */
  penetrability: number;  /* Penetrability P(E) [0..1] */
}

/* The summary line FUN_DFPOUT() appends to out_dfmsph22.c, parsed */
export interface NativeSummary {
  runNumber: number;
  label: string;       /* force label written by FUN_key_vNN, e.g. PfinDD7 */
  r_bar: number;       /* barrier radius, fm */
  B_fus: number;       /* barrier height, MeV */
  hbar_omega: number;  /* barrier curvature, MeV */
  BZ: number;          /* ZP*ZT/(AP^1/3+AT^1/3), MeV */
  rat_r: number;       /* r_bar/(RP0+RT0) */
  rat_B: number;       /* B_fus/BZ */
  C2b: number;         /* U ~ B + C2b x^2 + C3b x^3 near the barrier, MeV/fm^2 */
  C3b: number;         /* MeV/fm^3 */
  RP0: number;
  RT0: number;
  ws: { points: number; V0: number; r0: number; a: number; chi2: number } | null;
  gk: { A0: number; A1: number; A2: number; r0: number; a: number; chi2: number } | null;
  ECM: number;
  key_ex: number;
  key_vN: number;
  key_D: number;
  key_C: number;
  Adel: number;
  AdelCorr: number;
  line: string;        /* the raw out_dfmsph22.c line */
}

export interface CalculationOutput {
  systemName: string;
  E_cm: number;
  reducedMassAmu: number;
  barrier: BarrierResult;
  radialData: RadialPoint[];
  densityData: DensityPoint[];
  fusionData: FusionCrossSectionPoint[];
  cInputText: string;
  cOutputText: string;
  cLogText?: string;
  isNativeExecution?: boolean;
  native?: NativeSummary;   /* present only when the C engine ran */
  runtimeMs?: number;       /* wall-clock time of the run, measured in the browser */
}

export interface PresetReaction {
  id: string;
  label: string;
  description: string;
  input: CalculationInput;
}
