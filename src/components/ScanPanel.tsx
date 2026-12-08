import { useChartColors } from '../hooks/useTheme';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  Play,
  Square,
  Download,
  AlertTriangle,
  ListOrdered,
  FileCode2,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { CalculationInput, CalculationOutput, NucleusConfig } from '../types/dfmsph';
import { PRESET_REACTIONS } from '../physics/dfmsphEngine';
import { KEY_D_OPTIONS, KEY_VN_OPTIONS, nnKeys } from '../physics/dfmsphDefaults';

interface ScanPanelProps {
  input: CalculationInput;
  cEngineAvailable: boolean;
}

type ScanMode = 'energy' | 'isotope';
type IsotopeTarget = 'proj' | 'targ';
type ChartMetric = 'V_B' | 'R_B' | 'hbar_omega' | 'B/BZ' | 'C2b';

interface ScanPointSpec {
  runNumber: number;
  xValue: number;
  xLabel: string;
  modifiedInput: CalculationInput;
}

interface ScanRow {
  runNumber: number;
  mode: ScanMode;
  xValue: number;
  xLabel: string;
  energyLab: number;
  E_cm_est: number;
  projA: number;
  targA: number;
  nucName?: string;
  output?: CalculationOutput;
  error?: string;
}

const CHART_METRIC_OPTIONS: { value: ChartMetric; label: string; unit: string }[] = [
  { value: 'V_B', label: 'Barrier Height V_B', unit: 'MeV' },
  { value: 'R_B', label: 'Barrier Radius R_B', unit: 'fm' },
  { value: 'hbar_omega', label: 'Curvature ℏω', unit: 'MeV' },
  { value: 'B/BZ', label: 'Ratio B_fus / BZ', unit: '' },
  { value: 'C2b', label: 'Quadratic Coeff C2b', unit: 'MeV/fm²' }
];

const OUT_DFMSPH22_HEADER =
  '/* NUM label ZP AP RP0 ZT AT RT0 r_bar B_fus hbar_omega BZ rat_r rat_B C2b C3b i1chi2 VWS rWS aWS chi2WS A0 A1 A2 r0GK aGK chi2GK ECM key_exc key_vNN key_DD key_UC Adel AdelCorr RCCstart RCCfin */';

function defaultEnergyRange(energyLab: number): { from: number; to: number; step: number } {
  const base = Number.isFinite(energyLab) && energyLab > 0 ? energyLab : 90;
  const halfSpan = Math.max(5, Math.round(base * 0.25));
  const from = Math.max(0.5, Number((base - halfSpan).toFixed(2)));
  const to = Number((base + halfSpan).toFixed(2));
  const rawStep = (to - from) / 10;
  const step = rawStep >= 5 ? Math.round(rawStep) : rawStep >= 1 ? Number(rawStep.toFixed(1)) : Number(rawStep.toFixed(2));
  return { from, to, step: Math.max(0.1, step) };
}

function findPresetNucleus(Z: number, A: number): NucleusConfig | undefined {
  for (const preset of PRESET_REACTIONS) {
    for (const nuc of [preset.input.proj, preset.input.targ]) {
      if (nuc.Z === Z && nuc.A === A) {
        return {
          ...nuc,
          neutron: nuc.neutron ? { ...nuc.neutron } : undefined,
          table: nuc.table
            ? {
                ...nuc.table,
                rho_c: [...nuc.table.rho_c],
                rho_p: [...nuc.table.rho_p],
                rho_n: [...nuc.table.rho_n],
                rho_m: [...nuc.table.rho_m]
              }
            : undefined
        };
      }
    }
  }
  return undefined;
}

function buildIsotopeNucleus(base: NucleusConfig, A: number): NucleusConfig {
  const presetMatch = findPresetNucleus(base.Z, A);
  if (presetMatch) return presetMatch;

  const symbol = base.name.replace(/\d+/g, '').trim() || 'X';
  const name = `${A}${symbol}`;
  const cEst = Number((1.07 * Math.pow(A, 1 / 3)).toFixed(3));

  if (base.densityType === '2pf' || base.densityType === '3pf') {
    return {
      name,
      Z: base.Z,
      A,
      densityType: base.densityType,
      c: cEst,
      a: 0.54,
      w: base.densityType === '3pf' ? base.w : 0
    };
  }

  if (base.densityType === 'ho') {
    if (A <= 16) {
      return {
        name,
        Z: base.Z,
        A,
        densityType: 'ho',
        c: cEst,
        a: 0.54,
        w: 0
      };
    }
    return {
      name,
      Z: base.Z,
      A,
      densityType: '2pf',
      c: cEst,
      a: 0.54,
      w: 0
    };
  }

  return {
    name,
    Z: base.Z,
    A,
    densityType: base.densityType === 'gauss' ? 'gauss' : '2pf',
    c: cEst,
    a: base.densityType === 'gauss' ? base.a : 0.54,
    w: 0
  };
}

function formatChi2(val: number): string {
  if (!Number.isFinite(val)) return '—';
  if (val === 0) return '0';
  if (Math.abs(val) < 0.001 || Math.abs(val) >= 1e4) return val.toExponential(2);
  return val.toFixed(4);
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ScanPanel: React.FC<ScanPanelProps> = ({ input, cEngineAvailable }) => {
  const cc = useChartColors();
  const initialEnergy = useMemo(() => defaultEnergyRange(input.energyLab), []);
  const [mode, setMode] = useState<ScanMode>('energy');

  /* Energy scan controls */
  const [eFrom, setEFrom] = useState<number>(initialEnergy.from);
  const [eTo, setETo] = useState<number>(initialEnergy.to);
  const [eStep, setEStep] = useState<number>(initialEnergy.step);

  /* Isotope scan controls */
  const [isoTarget, setIsoTarget] = useState<IsotopeTarget>('proj');
  const [aFrom, setAFrom] = useState<number>(Math.max(input.proj.Z, input.proj.A - 4));
  const [aTo, setATo] = useState<number>(input.proj.A + 4);

  /* Execution state */
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [wasStopped, setWasStopped] = useState<boolean>(false);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [totalPlanned, setTotalPlanned] = useState<number>(0);
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [chartMetric, setChartMetric] = useState<ChartMetric>('V_B');

  const abortRef = useRef<AbortController | null>(null);

  /* Sync defaults when active reaction changes and no scan is running */
  useEffect(() => {
    if (isRunning) return;
    const range = defaultEnergyRange(input.energyLab);
    setEFrom(range.from);
    setETo(range.to);
    setEStep(range.step);
  }, [input.energyLab]);

  useEffect(() => {
    if (isRunning) return;
    const nuc = isoTarget === 'proj' ? input.proj : input.targ;
    setAFrom(Math.max(nuc.Z, nuc.A - 4));
    setATo(nuc.A + 4);
  }, [isoTarget, input.proj.Z, input.proj.A, input.targ.Z, input.targ.A]);

  /* Abort any in-flight scan on unmount */
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectedNuc = isoTarget === 'proj' ? input.proj : input.targ;
  const isTableDensity = mode === 'isotope' && selectedNuc.densityType === 'table';

  const scanPlan = useMemo<{ specs: ScanPointSpec[]; error: string | null }>(() => {
    if (mode === 'energy') {
      if (!Number.isFinite(eFrom) || !Number.isFinite(eTo) || !Number.isFinite(eStep)) {
        return { specs: [], error: 'Enter valid numeric E_lab bounds and step.' };
      }
      if (eStep <= 0) {
        return { specs: [], error: 'Energy step must be greater than 0.' };
      }
      if (eFrom < 0 || eTo < eFrom) {
        return { specs: [], error: 'Require 0 ≤ E_lab (from) ≤ E_lab (to).' };
      }

      const specs: ScanPointSpec[] = [];
      for (let k = 0; k <= 60; k++) {
        const val = Number((eFrom + k * eStep).toFixed(4));
        if (val > eTo + eStep * 1e-6) break;
        if (specs.length >= 60) {
          return { specs: [], error: 'Maximum 60 runs allowed. Increase step or narrow the energy range.' };
        }
        specs.push({
          runNumber: specs.length + 1,
          xValue: val,
          xLabel: `${val}`,
          modifiedInput: {
            ...input,
            energyLab: val,
            runNumber: specs.length + 1
          }
        });
      }
      if (specs.length === 0) {
        return { specs: [], error: 'Energy range produces 0 runs.' };
      }
      return { specs, error: null };
    }

    if (selectedNuc.densityType === 'table') {
      return {
        specs: [],
        error: `Tabulated ('table') density on ${selectedNuc.name} cannot be scanned over isotopes. Switch to an analytic density (2pF, 3pF, HO).`
      };
    }

    if (!Number.isInteger(aFrom) || !Number.isInteger(aTo)) {
      return { specs: [], error: 'Mass numbers A must be integers.' };
    }
    if (aFrom < 1 || aTo < aFrom) {
      return { specs: [], error: 'Require 1 ≤ A (from) ≤ A (to).' };
    }
    if (aFrom < selectedNuc.Z) {
      return { specs: [], error: `Mass number A must be at least Z (${selectedNuc.Z}).` };
    }
    const count = aTo - aFrom + 1;
    if (count > 60) {
      return { specs: [], error: `Maximum 60 runs allowed (currently ${count}). Narrow the A range.` };
    }

    const specs: ScanPointSpec[] = [];
    for (let A = aFrom; A <= aTo; A++) {
      const updatedNuc = buildIsotopeNucleus(selectedNuc, A);
      const modifiedInput: CalculationInput = {
        ...input,
        proj: isoTarget === 'proj' ? updatedNuc : input.proj,
        targ: isoTarget === 'targ' ? updatedNuc : input.targ,
        runNumber: specs.length + 1
      };
      specs.push({
        runNumber: specs.length + 1,
        xValue: A,
        xLabel: updatedNuc.name,
        modifiedInput
      });
    }
    return { specs, error: null };
  }, [mode, eFrom, eTo, eStep, aFrom, aTo, isoTarget, selectedNuc, input]);

  const canRun = cEngineAvailable && !isRunning && !isTableDensity && scanPlan.error === null && scanPlan.specs.length > 0;

  const handleRunScan = async () => {
    if (!canRun) return;
    const specs = scanPlan.specs;
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunning(true);
    setWasStopped(false);
    setRows([]);
    setCompletedCount(0);
    setTotalPlanned(specs.length);

    for (let i = 0; i < specs.length; i++) {
      if (controller.signal.aborted) break;

      const spec = specs[i];
      const mod = spec.modifiedInput;
      const eCmEst = (mod.energyLab * mod.targ.A) / (mod.proj.A + mod.targ.A);

      try {
        const res = await fetch('/api/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input: { ...mod, runNumber: i + 1 }, engine: 'c' }),
          signal: controller.signal
        });

        if (!res.ok) {
          let errMsg = `HTTP ${res.status}`;
          try {
            const text = await res.text();
            if (text) {
              try {
                const parsed = JSON.parse(text);
                errMsg = parsed.error || parsed.message || text;
              } catch {
                errMsg = text.slice(0, 140);
              }
            }
          } catch {
            /* ignore body parse error */
          }

          setRows(prev => [
            ...prev,
            {
              runNumber: spec.runNumber,
              mode,
              xValue: spec.xValue,
              xLabel: spec.xLabel,
              energyLab: mod.energyLab,
              E_cm_est: eCmEst,
              projA: mod.proj.A,
              targA: mod.targ.A,
              nucName: mode === 'isotope' ? spec.xLabel : undefined,
              error: errMsg
            }
          ]);
        } else {
          const data: CalculationOutput = await res.json();
          setRows(prev => [
            ...prev,
            {
              runNumber: spec.runNumber,
              mode,
              xValue: spec.xValue,
              xLabel: spec.xLabel,
              energyLab: mod.energyLab,
              E_cm_est: data.E_cm ?? eCmEst,
              projA: mod.proj.A,
              targA: mod.targ.A,
              nucName: mode === 'isotope' ? spec.xLabel : undefined,
              output: data
            }
          ]);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          setWasStopped(true);
          break;
        }
        setRows(prev => [
          ...prev,
          {
            runNumber: spec.runNumber,
            mode,
            xValue: spec.xValue,
            xLabel: spec.xLabel,
            energyLab: mod.energyLab,
            E_cm_est: eCmEst,
            projA: mod.proj.A,
            targA: mod.targ.A,
            nucName: mode === 'isotope' ? spec.xLabel : undefined,
            error: err?.message || 'Network error'
          }
        ]);
      }

      setCompletedCount(i + 1);
    }

    abortRef.current = null;
    setIsRunning(false);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setWasStopped(true);
  };

  /* Build chart points */
  const chartData = useMemo(() => {
    return rows
      .filter(r => r.output && !r.error)
      .map(r => {
        const out = r.output!;
        const nat = out.native;
        let y: number | null = null;
        switch (chartMetric) {
          case 'V_B':
            y = nat ? nat.B_fus : out.barrier.V_b;
            break;
          case 'R_B':
            y = nat ? nat.r_bar : out.barrier.R_b;
            break;
          case 'hbar_omega':
            y = nat ? nat.hbar_omega : out.barrier.hbar_omega;
            break;
          case 'B/BZ':
            y = nat ? nat.rat_B : null;
            break;
          case 'C2b':
            y = nat ? nat.C2b : null;
            break;
        }
        return {
          x: r.xValue,
          y
        };
      })
      .filter(pt => pt.y !== null && Number.isFinite(pt.y));
  }, [rows, chartMetric]);

  const activeMetricMeta = CHART_METRIC_OPTIONS.find(m => m.value === chartMetric)!;

  const nativeLines = useMemo(
    () => rows.map(r => r.output?.native?.line).filter((l): l is string => Boolean(l && l.trim())),
    [rows]
  );

  const handleDownloadCsv = () => {
    const header = [
      'run',
      'mode',
      'x',
      'E_lab_MeV',
      'E_cm_MeV',
      'A_proj',
      'A_targ',
      'native',
      'V_B_MeV',
      'R_B_fm',
      'hbar_omega_MeV',
      'C2b_MeV_fm2',
      'C3b_MeV_fm3',
      'BZ_MeV',
      'B_over_BZ',
      'WS_V0_MeV',
      'WS_r0_fm',
      'WS_a_fm',
      'WS_chi2',
      'GK_chi2',
      'error'
    ].join(',');

    const lines = rows.map(r => {
      if (!r.output || r.error) {
        const errEsc = `"${(r.error || 'Error').replace(/"/g, '""')}"`;
        return [r.runNumber, r.mode, r.xValue, r.energyLab, r.E_cm_est.toFixed(3), r.projA, r.targA, 'no', '', '', '', '', '', '', '', '', '', '', '', '', errEsc].join(',');
      }
      const out = r.output;
      const nat = out.native;
      const b = out.barrier;
      const vB = nat ? nat.B_fus : b.V_b;
      const rB = nat ? nat.r_bar : b.R_b;
      const hw = nat ? nat.hbar_omega : b.hbar_omega;
      const rSum = Math.pow(r.projA, 1 / 3) + Math.pow(r.targA, 1 / 3);
      const wsV0 = nat ? (nat.ws ? nat.ws.V0 : '') : b.V0_ws;
      const wsr0 = nat ? (nat.ws ? nat.ws.r0 : '') : (rSum > 0 ? (b.R0_ws / rSum).toFixed(4) : '');
      const wsA = nat ? (nat.ws ? nat.ws.a : '') : b.a_ws;
      const wsChi2 = nat ? (nat.ws ? nat.ws.chi2 : '') : b.rms_fit;
      const gkChi2 = nat?.gk ? nat.gk.chi2 : '';

      return [
        r.runNumber,
        r.mode,
        r.xValue,
        r.energyLab,
        (nat ? nat.ECM : out.E_cm).toFixed(3),
        r.projA,
        r.targA,
        nat ? 'yes' : 'no',
        vB,
        rB,
        hw,
        nat ? nat.C2b : '',
        nat ? nat.C3b : '',
        nat ? nat.BZ : '',
        nat ? nat.rat_B : '',
        wsV0,
        wsr0,
        wsA,
        wsChi2,
        gkChi2,
        ''
      ].join(',');
    });

    triggerDownload(`dfmsph22_scan_${mode}.csv`, [header, ...lines].join('\n'), 'text/csv');
  };

  const handleDownloadOutDfmsph22 = () => {
    if (nativeLines.length === 0) return;
    const content = `${OUT_DFMSPH22_HEADER}\n${nativeLines.join('\n')}\n`;
    triggerDownload('out_dfmsph22.c', content, 'text/plain');
  };

  const progressPct = totalPlanned > 0 ? Math.round((completedCount / totalPlanned) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Configuration Card */}
      <div className="nf-card p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
          <div>
            <h2 className="text-xs font-bold text-gray-300 uppercase tracking-widest flex items-center space-x-2">
              <ListOrdered className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Batch Scans (DFMSPH22 C Engine)</span>
            </h2>
            <p className="text-[10px] font-mono text-gray-500 mt-0.5">
              Base reaction: {input.proj.name} + {input.targ.name} • {(() => { const k = nnKeys(input.nnType); const vN = input.key_vN ?? k.key_vN; const D = input.key_D ?? k.key_D; return `${KEY_VN_OPTIONS.find(o => o.value === vN)?.label ?? vN}${D ? ' + ' + (KEY_D_OPTIONS.find(o => o.value === D)?.label ?? D) : ''} (key_vN=${vN}, key_D=${D})`; })()} • L={input.Lwave}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center bg-nf-bg p-1 rounded-lg border border-gray-800 font-mono text-xs self-start">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => setMode('energy')}
              className={`px-3 py-1 rounded transition-colors ${
                mode === 'energy'
                  ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/40 font-bold'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Energy Scan
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={() => setMode('isotope')}
              className={`px-3 py-1 rounded transition-colors ${
                mode === 'isotope'
                  ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/40 font-bold'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Isotope Scan
            </button>
          </div>
        </div>

        {/* C Engine Notice */}
        {!cEngineAvailable && (
          <div className="flex items-start space-x-2.5 bg-amber-950/30 border border-amber-700/60 text-amber-300 rounded-lg p-3 text-xs font-mono">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              Batch scans require the Native C DFMSPH22 engine on the server, which is currently unavailable. Run is disabled.
            </span>
          </div>
        )}

        {/* Controls Grid */}
        {mode === 'energy' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
            <div>
              <label className="block text-[10px] text-gray-500 uppercase mb-1">E_lab From (MeV)</label>
              <input
                type="number"
                step="any"
                min={0}
                disabled={isRunning}
                value={eFrom}
                onChange={e => setEFrom(parseFloat(e.target.value))}
                className="w-full bg-black border border-gray-800 rounded px-3 py-2 text-gray-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-500 uppercase mb-1">E_lab To (MeV)</label>
              <input
                type="number"
                step="any"
                min={0}
                disabled={isRunning}
                value={eTo}
                onChange={e => setETo(parseFloat(e.target.value))}
                className="w-full bg-black border border-gray-800 rounded px-3 py-2 text-gray-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-500 uppercase mb-1">Step ΔE_lab (MeV)</label>
              <input
                type="number"
                step="any"
                min={0.01}
                disabled={isRunning}
                value={eStep}
                onChange={e => setEStep(parseFloat(e.target.value))}
                className="w-full bg-black border border-gray-800 rounded px-3 py-2 text-gray-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 font-mono text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase mb-1">Nucleus to Scan</label>
                <select
                  disabled={isRunning}
                  value={isoTarget}
                  onChange={e => setIsoTarget(e.target.value as IsotopeTarget)}
                  className="w-full bg-black border border-gray-800 rounded px-3 py-2 text-cyan-400 focus:outline-none focus:border-cyan-500"
                >
                  <option value="proj">Projectile ({input.proj.name}, Z={input.proj.Z})</option>
                  <option value="targ">Target ({input.targ.name}, Z={input.targ.Z})</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase mb-1">A From (Z={selectedNuc.Z} fixed)</label>
                <input
                  type="number"
                  step={1}
                  min={selectedNuc.Z}
                  disabled={isRunning}
                  value={aFrom}
                  onChange={e => setAFrom(parseInt(e.target.value, 10))}
                  className="w-full bg-black border border-gray-800 rounded px-3 py-2 text-gray-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase mb-1">A To</label>
                <input
                  type="number"
                  step={1}
                  min={selectedNuc.Z}
                  disabled={isRunning}
                  value={aTo}
                  onChange={e => setATo(parseInt(e.target.value, 10))}
                  className="w-full bg-black border border-gray-800 rounded px-3 py-2 text-gray-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-500 uppercase mb-1">Step ΔA</label>
                <input
                  type="number"
                  value={1}
                  readOnly
                  disabled
                  className="w-full bg-black/50 border border-gray-800/70 rounded px-3 py-2 text-gray-500 cursor-not-allowed"
                />
              </div>
            </div>
            <p className="text-[10px] text-gray-500">
              Density rule: preset (Z, A) nuclei are copied verbatim; 2pF/3pF use c = 1.07·A^(1/3), a = 0.54 (single-matter); HO keeps HO for A ≤ 16 and switches to 2pF estimate for A &gt; 16.
            </p>
          </div>
        )}

        {/* Validation / Table Density Warning */}
        {scanPlan.error && (
          <div className="flex items-start space-x-2 bg-rose-950/30 border border-rose-800/60 text-rose-300 rounded-lg p-3 text-xs font-mono">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{scanPlan.error}</span>
          </div>
        )}

        {/* Run Count & Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center space-x-3 font-mono text-xs">
            <span className="px-2.5 py-1 rounded bg-black border border-gray-800 text-gray-300">
              Planned runs: <span className="text-cyan-400 font-bold">{scanPlan.specs.length}</span> / 60 max
            </span>
            {wasStopped && !isRunning && (
              <span className="text-amber-400 text-[11px]">Stopped after {completedCount} runs.</span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {isRunning && (
              <button
                type="button"
                onClick={handleStop}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </button>
            )}
            <button
              type="button"
              disabled={!canRun}
              onClick={handleRunScan}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                canRun
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-nf-bg '
                  : 'bg-gray-800 text-gray-500 cursor-not-allowed'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isRunning ? `Running (${completedCount}/${totalPlanned})` : 'Run Scan'}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {(isRunning || totalPlanned > 0) && (
          <div className="space-y-1 font-mono text-[11px]">
            <div className="flex justify-between text-gray-400">
              <span>{isRunning ? 'Executing sequential C runs...' : 'Scan progress'}</span>
              <span>
                {completedCount} / {totalPlanned} ({progressPct}%)
              </span>
            </div>
            <div className="w-full h-2 bg-black rounded-full overflow-hidden border border-gray-800">
              <div
                className="h-full bg-cyan-500 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Results Chart & Table */}
      {rows.length > 0 && (
        <>
          {/* Line Chart */}
          <div className="nf-card p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
              <div>
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest">
                  Scan Trend: {activeMetricMeta.label} vs {mode === 'energy' ? 'E_lab' : 'A'}
                </h3>
                <p className="text-[10px] font-mono text-gray-500 mt-0.5">
                  Showing {chartData.length} valid data points
                </p>
              </div>
              <div className="flex items-center space-x-2 font-mono text-xs">
                <label className="text-[10px] text-gray-500 uppercase">Quantity:</label>
                <select
                  value={chartMetric}
                  onChange={e => setChartMetric(e.target.value as ChartMetric)}
                  className="bg-black border border-gray-800 rounded px-2.5 py-1.5 text-cyan-400 focus:outline-none focus:border-cyan-500"
                >
                  {CHART_METRIC_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}{opt.unit ? ` (${opt.unit})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="h-[260px] sm:h-[340px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsLineChart data={chartData} margin={{ top: 15, right: 25, left: 10, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={cc.border} opacity={0.8} />
                  <XAxis
                    dataKey="x"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tick={{ fill: cc.muted, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }}
                    label={{
                      value: mode === 'energy' ? 'E_lab (MeV)' : 'Mass Number A',
                      position: 'insideBottom',
                      offset: -15,
                      fill: cc.muted,
                      fontSize: 11,
                      fontFamily: 'IBM Plex Mono, monospace'
                    }}
                  />
                  <YAxis
                    tick={{ fill: cc.muted, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }}
                    label={{
                      value: activeMetricMeta.unit ? `${activeMetricMeta.value} (${activeMetricMeta.unit})` : activeMetricMeta.value,
                      angle: -90,
                      position: 'insideLeft',
                      offset: 0,
                      fill: cc.muted,
                      fontSize: 11,
                      fontFamily: 'IBM Plex Mono, monospace'
                    }}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: cc.surface, borderColor: cc.border, borderRadius: '10px', color: cc.text, fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }}
                    labelFormatter={val => (mode === 'energy' ? `E_lab = ${val} MeV` : `A = ${val}`)}
                    formatter={(val: any) => [
                      `${Number(val).toFixed(4)}${activeMetricMeta.unit ? ` ${activeMetricMeta.unit}` : ''}`,
                      activeMetricMeta.label
                    ]}
                  />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }} />
                  <Line
                    type="monotone"
                    dataKey="y"
                    name={activeMetricMeta.label}
                    stroke={cc.primary}
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: cc.primary, stroke: cc.surface, strokeWidth: 1.5 }}
                    activeDot={{ r: 5 }}
                  />
                </RechartsLineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Results Table & Export Buttons */}
          <div className="nf-card p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
              <div>
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest">
                  Scan Results Table ({rows.length} rows)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-gray-900 hover:bg-gray-800 text-cyan-400 border border-gray-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV</span>
                </button>
                <button
                  type="button"
                  disabled={nativeLines.length === 0}
                  onClick={handleDownloadOutDfmsph22}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded border transition-colors ${
                    nativeLines.length > 0
                      ? 'bg-gray-900 hover:bg-gray-800 text-emerald-400 border-gray-700'
                      : 'bg-gray-900/40 text-gray-600 border-gray-800 cursor-not-allowed'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Download out_dfmsph22.c</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-[11px] whitespace-nowrap">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-500 uppercase text-[10px]">
                    <th className="py-2 px-2">#</th>
                    {mode === 'energy' ? (
                      <>
                        <th className="py-2 px-2">E_lab (MeV)</th>
                        <th className="py-2 px-2">E_cm (MeV)</th>
                      </>
                    ) : (
                      <th className="py-2 px-2">A (Nucleus)</th>
                    )}
                    <th className="py-2 px-2">V_B (MeV)</th>
                    <th className="py-2 px-2">R_B (fm)</th>
                    <th className="py-2 px-2">ℏω (MeV)</th>
                    <th className="py-2 px-2">C2b</th>
                    <th className="py-2 px-2">C3b</th>
                    <th className="py-2 px-2">BZ</th>
                    <th className="py-2 px-2">B/BZ</th>
                    <th className="py-2 px-2">WS V0</th>
                    <th className="py-2 px-2">WS r0</th>
                    <th className="py-2 px-2">WS a</th>
                    <th className="py-2 px-2">WS χ²</th>
                    <th className="py-2 px-2">GK χ²</th>
                    <th className="py-2 px-2">Native</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {rows.map(row => {
                    if (row.error || !row.output) {
                      return (
                        <tr key={row.runNumber} className="bg-rose-950/15 text-rose-300">
                          <td className="py-2 px-2 text-gray-400">{row.runNumber}</td>
                          {mode === 'energy' ? (
                            <>
                              <td className="py-2 px-2 font-bold">{row.xValue}</td>
                              <td className="py-2 px-2 text-gray-400">{row.E_cm_est.toFixed(2)}</td>
                            </>
                          ) : (
                            <td className="py-2 px-2 font-bold">{row.xValue} ({row.xLabel})</td>
                          )}
                          <td colSpan={13} className="py-2 px-2">
                            <span className="inline-flex items-center space-x-1 text-rose-400">
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Error: {row.error || 'Calculation failed'}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    }

                    const out = row.output;
                    const nat = out.native;
                    const b = out.barrier;
                    const vB = nat ? nat.B_fus : b.V_b;
                    const rB = nat ? nat.r_bar : b.R_b;
                    const hw = nat ? nat.hbar_omega : b.hbar_omega;
                    const rSum = Math.pow(row.projA, 1 / 3) + Math.pow(row.targA, 1 / 3);

                    const wsV0 = nat ? (nat.ws ? nat.ws.V0.toFixed(2) : 'off') : b.V0_ws.toFixed(2);
                    const wsR0 = nat ? (nat.ws ? nat.ws.r0.toFixed(3) : '—') : (rSum > 0 ? (b.R0_ws / rSum).toFixed(3) : '—');
                    const wsA = nat ? (nat.ws ? nat.ws.a.toFixed(3) : '—') : b.a_ws.toFixed(3);
                    const wsChi2 = nat ? (nat.ws ? formatChi2(nat.ws.chi2) : '—') : formatChi2(b.rms_fit);
                    const gkChi2 = nat ? (nat.gk ? formatChi2(nat.gk.chi2) : 'off') : '—';

                    return (
                      <tr key={row.runNumber} className="hover:bg-gray-900/50 text-gray-200">
                        <td className="py-2 px-2 text-gray-500">{row.runNumber}</td>
                        {mode === 'energy' ? (
                          <>
                            <td className="py-2 px-2 font-bold text-cyan-400">{row.xValue}</td>
                            <td className="py-2 px-2 text-gray-300">{(nat ? nat.ECM : out.E_cm).toFixed(2)}</td>
                          </>
                        ) : (
                          <td className="py-2 px-2 font-bold text-cyan-400">{row.xValue} ({row.xLabel})</td>
                        )}
                        <td className="py-2 px-2 font-bold">{vB.toFixed(3)}</td>
                        <td className="py-2 px-2">{rB.toFixed(3)}</td>
                        <td className="py-2 px-2 text-purple-300">{hw.toFixed(3)}</td>
                        <td className="py-2 px-2">{nat ? nat.C2b.toFixed(3) : '—'}</td>
                        <td className="py-2 px-2">{nat ? nat.C3b.toFixed(3) : '—'}</td>
                        <td className="py-2 px-2">{nat ? nat.BZ.toFixed(3) : '—'}</td>
                        <td className="py-2 px-2">{nat ? nat.rat_B.toFixed(4) : '—'}</td>
                        <td className="py-2 px-2">{wsV0}</td>
                        <td className="py-2 px-2">{wsR0}</td>
                        <td className="py-2 px-2">{wsA}</td>
                        <td className="py-2 px-2">{wsChi2}</td>
                        <td className="py-2 px-2">{gkChi2}</td>
                        <td className="py-2 px-2">
                          {nat ? (
                            <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/70 text-[10px]">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>yes</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/70 text-[10px]">
                              no (TS fallback)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
