import { useChartColors } from '../hooks/useTheme';
import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { CalculationOutput } from '../types/dfmsph';
import { Sparkles, ShieldCheck, Activity, Award, Cpu, Download } from 'lucide-react';

interface BarrierAnalysisProps {
  output: CalculationOutput | null;
}

function formatChi2(val: number): string {
  if (!Number.isFinite(val)) return '—';
  if (val === 0) return '0';
  if (Math.abs(val) < 0.001 || Math.abs(val) >= 1e4) return val.toExponential(3);
  return val.toFixed(4);
}

export const BarrierAnalysis: React.FC<BarrierAnalysisProps> = ({ output }) => {
  const cc = useChartColors();
  if (!output) {
    return (
      <div className="nf-card p-8 text-center text-gray-500 text-xs font-mono uppercase tracking-widest">
        Awaiting calculation to run Coulomb barrier analysis...
      </div>
    );
  }

  const { barrier, fusionData, native } = output;

  /* best available fit quality: GK if fitted, otherwise WS (C engine only) */
  const bestChi2: number | null = native?.gk ? native.gk.chi2 : native?.ws ? native.ws.chi2 : null;
  const bestChi2Label = native?.gk ? 'GK fit' : native?.ws ? 'WS fit' : '';

  const downloadResults = () => {
    const cols: { key: keyof typeof output.radialData[number]; head: string }[] = [
      { key: 'R', head: 'R_fm' }, { key: 'V_df', head: 'V_N_MeV' }, { key: 'V_c', head: 'V_C_MeV' },
      { key: 'V_cent', head: 'V_cent_MeV' }, { key: 'V_tot', head: 'V_tot_MeV' }, { key: 'V_ws', head: 'V_WS_MeV' },
      { key: 'V_ndir', head: 'V_N_dir_MeV' }, { key: 'V_nex', head: 'V_N_ex_MeV' },
      { key: 'V_cdir', head: 'V_C_dir_MeV' }, { key: 'V_cex', head: 'V_C_ex_MeV' }, { key: 'V_gk', head: 'V_GK_MeV' }
    ];
    const used = cols.filter(c => output.radialData.some(p => typeof p[c.key] === 'number'));
    const lines = [
      `# NucleoFold results: ${output.systemName}, Ecm=${output.E_cm} MeV, V_B=${barrier.V_b} MeV, R_B=${barrier.R_b} fm`,
      used.map(c => c.head).join(','),
      ...output.radialData.map(p => used.map(c => { const v = p[c.key]; return typeof v === 'number' ? String(v) : ''; }).join(','))
    ];
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nucleofold-${output.systemName.replace(/[^A-Za-z0-9+]+/g, '_')}-results.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-6">
      
      {/* Results Summary */}
      <div className="nf-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-nf-text">Results Summary</h3>
            <p className="text-xs text-nf-muted mt-0.5">{output.systemName} at E<sub>cm</sub> = {output.E_cm} MeV</p>
          </div>
          <span className={`nf-badge ${output.isNativeExecution ? 'nf-badge-success' : 'nf-badge-warning'}`}>
            {output.isNativeExecution ? 'DFMSPH22 C engine' : 'TypeScript engine'}
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Barrier Height', value: Number(barrier.V_b).toFixed(2), unit: 'MeV' },
            { label: 'Barrier Radius', value: Number(barrier.R_b).toFixed(2), unit: 'fm' },
            { label: 'χ²', value: bestChi2 === null ? '—' : formatChi2(bestChi2), unit: bestChi2Label },
            { label: 'Runtime', value: output.runtimeMs === undefined ? '—' : (output.runtimeMs / 1000).toFixed(2), unit: output.runtimeMs === undefined ? '' : 's' }
          ].map(m => (
            <div key={m.label} className="rounded-nf-md bg-nf-elevated/50 border border-nf-border p-3 min-w-0">
              <div className="nf-label">{m.label}</div>
              <div className="mt-1 flex items-baseline gap-1 min-w-0">
                <span className="text-xl font-semibold font-mono text-nf-text truncate">{m.value}</span>
                <span className="text-xs text-nf-muted font-mono">{m.unit}</span>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={downloadResults} className="nf-btn nf-btn-primary mt-4 w-full sm:w-auto">
          <Download className="w-4 h-4" />
          <span>Download Results</span>
        </button>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Barrier Height V_b */}
        <div className="nf-card p-4 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Sparkles className="w-16 h-16 text-cyan-400" />
          </div>
          <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest block mb-1">
            Coulomb Barrier Height (V_b)
          </span>
          <div className="flex items-baseline space-x-1">
            <span className="text-3xl font-extrabold text-cyan-400 font-mono">{barrier.V_b}</span>
            <span className="text-xs font-mono text-gray-400">MeV</span>
          </div>
          <p className="text-[10px] font-mono text-gray-500 mt-2">
            Potential peak at R_b = {barrier.R_b} fm
          </p>
        </div>

        {/* Barrier Radius R_b */}
        <div className="nf-card p-4 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Activity className="w-16 h-16 text-cyan-400" />
          </div>
          <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest block mb-1">
            Barrier Radius (R_b)
          </span>
          <div className="flex items-baseline space-x-1">
            <span className="text-3xl font-extrabold text-cyan-400 font-mono">{barrier.R_b}</span>
            <span className="text-xs font-mono text-gray-400">fm</span>
          </div>
          <p className="text-[10px] font-mono text-gray-500 mt-2">
            Radial separation at barrier maximum
          </p>
        </div>

        {/* Curvature hbar_omega */}
        <div className="nf-card p-4 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <ShieldCheck className="w-16 h-16 text-purple-400" />
          </div>
          <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest block mb-1">
            Barrier Curvature (ℏω)
          </span>
          <div className="flex items-baseline space-x-1">
            <span className="text-3xl font-extrabold text-purple-400 font-mono">{barrier.hbar_omega}</span>
            <span className="text-xs font-mono text-gray-400">MeV</span>
          </div>
          <p className="text-[10px] font-mono text-gray-500 mt-2">
            Inverted parabolic oscillator frequency
          </p>
        </div>

        {/* Woods-Saxon Fit */}
        <div className="nf-card p-4 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Award className="w-16 h-16 text-amber-400" />
          </div>
          <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest block mb-1">
            Woods-Saxon Parameterization
          </span>
          <div className="text-xs font-mono text-amber-400 font-bold space-y-0.5">
            <div>V₀ = {barrier.V0_ws} MeV</div>
            <div>R₀ = {barrier.R0_ws} fm</div>
            <div>a  = {barrier.a_ws} fm</div>
          </div>
          <p className="text-[10px] font-mono text-gray-500 mt-1">
            Fitted analytical potential depth
          </p>
        </div>

      </div>

      {/* Native DFMSPH22 Barrier & Fit Coefficients Card */}
      {native && (
        <div className="nf-card p-4 sm:p-5 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
            <div>
              <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest flex items-center space-x-2">
                <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>DFMSPH22 barrier &amp; fit coefficients</span>
              </h3>
              <p className="text-[10px] font-mono text-gray-500 mt-0.5">
                Native C summary (Run #{native.runNumber} • keys: ex={native.key_ex}, vN={native.key_vN}, D={native.key_D}, C={native.key_C})
              </p>
            </div>
            <div className="flex items-center space-x-2 font-mono text-xs">
              <span className="text-[10px] text-gray-500 uppercase">Force Label:</span>
              <span className="px-2 py-0.5 rounded bg-cyan-950/70 text-cyan-300 border border-cyan-800/80 font-bold">
                {native.label || '—'}
              </span>
            </div>
          </div>

          {/* Barrier & Taylor Coefficients Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono text-xs">
            <div className="bg-black p-2.5 rounded-lg border border-gray-800/80">
              <span className="text-[9px] text-gray-500 uppercase block">r_bar</span>
              <span className="text-cyan-400 font-bold">{native.r_bar.toFixed(3)} fm</span>
            </div>
            <div className="bg-black p-2.5 rounded-lg border border-gray-800/80">
              <span className="text-[9px] text-gray-500 uppercase block">B_fus</span>
              <span className="text-cyan-400 font-bold">{native.B_fus.toFixed(3)} MeV</span>
            </div>
            <div className="bg-black p-2.5 rounded-lg border border-gray-800/80">
              <span className="text-[9px] text-gray-500 uppercase block">ℏω</span>
              <span className="text-purple-400 font-bold">{native.hbar_omega.toFixed(3)} MeV</span>
            </div>
            <div className="bg-black p-2.5 rounded-lg border border-gray-800/80">
              <span className="text-[9px] text-gray-500 uppercase block" title="Z_P Z_T / (A_P^(1/3) + A_T^(1/3))">
                BZ = Z_P Z_T/(A_P^⅓+A_T^⅓)
              </span>
              <span className="text-gray-200 font-bold">{native.BZ.toFixed(3)} MeV</span>
            </div>
            <div className="bg-black p-2.5 rounded-lg border border-gray-800/80">
              <span className="text-[9px] text-gray-500 uppercase block" title="r_bar / (R_P0 + R_T0)">
                rat_r = r_bar/(R_P0+R_T0)
              </span>
              <span className="text-gray-200 font-bold">{native.rat_r.toFixed(4)}</span>
            </div>
            <div className="bg-black p-2.5 rounded-lg border border-gray-800/80">
              <span className="text-[9px] text-gray-500 uppercase block" title="B_fus / BZ">
                rat_B = B_fus/BZ
              </span>
              <span className="text-gray-200 font-bold">{native.rat_B.toFixed(4)}</span>
            </div>
          </div>

          {/* Barrier Expansion, Radii & Adel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 font-mono text-xs">
            <div className="bg-black p-3 rounded-lg border border-gray-800/80 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-gray-500 uppercase mr-2">C2b:</span>
                  <span className="text-amber-300 font-bold">{native.C2b.toFixed(3)} MeV/fm²</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 uppercase mr-2">C3b:</span>
                  <span className="text-amber-300 font-bold">{native.C3b.toFixed(3)} MeV/fm³</span>
                </div>
              </div>
              <p className="text-[10px] text-gray-400">
                U(R) ~ B + C2b x² + C3b x³ near the barrier (x = R − r_bar)
              </p>
            </div>

            <div className="bg-black p-3 rounded-lg border border-gray-800/80 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[9px] text-gray-500 uppercase block">Matter / Nuclear Radii</span>
                <span className="text-gray-200 font-bold">
                  R_P0 = {native.RP0.toFixed(3)} fm, R_T0 = {native.RT0.toFixed(3)} fm
                </span>
              </div>
              <div>
                <span className="text-[9px] text-gray-500 uppercase block">Adel (+AdelCorr)</span>
                <span className="text-emerald-400 font-bold">
                  {native.Adel.toFixed(2)} ({native.AdelCorr >= 0 ? '+' : ''}{native.AdelCorr.toFixed(2)}) MeV·fm³
                </span>
              </div>
            </div>
          </div>

          {/* WS & GK Fit Blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 font-mono text-xs">
            {/* WS Fit Block */}
            <div className="bg-black p-3.5 rounded-lg border border-gray-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
                  Woods-Saxon (WS) Fit
                </span>
                {native.ws && (
                  <span className="text-[10px] text-gray-400">{native.ws.points} pts</span>
                )}
              </div>
              {native.ws ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <span className="text-[9px] text-gray-500 block">V0</span>
                    <span className="text-gray-200 font-bold">{native.ws.V0.toFixed(2)} MeV</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 block">r0</span>
                    <span className="text-gray-200 font-bold">{native.ws.r0.toFixed(3)} fm</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 block">a</span>
                    <span className="text-gray-200 font-bold">{native.ws.a.toFixed(3)} fm</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 block">χ²</span>
                    <span className="text-rose-300 font-bold">{formatChi2(native.ws.chi2)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-gray-500 italic">WS fit off</p>
              )}
            </div>

            {/* GK Fit Block */}
            <div className="bg-black p-3.5 rounded-lg border border-gray-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-lime-400">
                  Gontchar-Kim (GK) Fit
                </span>
              </div>
              {native.gk ? (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
                    <div>
                      <span className="text-[9px] text-gray-500 block">A0</span>
                      <span className="text-gray-200 font-bold">{native.gk.A0.toFixed(3)} MeV</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block">A1</span>
                      <span className="text-gray-200 font-bold">{native.gk.A1.toFixed(3)} MeV/fm</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block">A2</span>
                      <span className="text-gray-200 font-bold">{native.gk.A2.toFixed(3)} MeV/fm²</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block">r0</span>
                      <span className="text-gray-200 font-bold">{native.gk.r0.toFixed(3)} fm</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block">a</span>
                      <span className="text-gray-200 font-bold">{native.gk.a.toFixed(3)} fm</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block">χ²</span>
                      <span className="text-lime-300 font-bold">{formatChi2(native.gk.chi2)}</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-400">
                    U(R) = −(A0 + A1·x + A2·x²) ln(1 + exp(−x/a)), x = R − r0·(A_P^(1/3) + A_T^(1/3))
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-gray-500 italic">
                  GK fit off (enable it under C engine settings)
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Wong Formula Fusion Cross-Section Plot */}
      <div className="nf-card p-3 sm:p-5 shadow-2xl space-y-4 w-full max-w-full min-w-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Fusion Penetrability & Cross Section <span className="text-cyan-400 font-mono">σ_f(E)</span></span>
            </h3>
            <p className="text-[10px] text-gray-500 font-mono uppercase mt-0.5">
              Evaluated via Wong formula using barrier metrics (V_b, R_b, ℏω)
            </p>
          </div>
        </div>

        <div className="h-[280px] sm:h-[360px] w-full min-w-0 max-w-full overflow-hidden pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={fusionData} margin={{ top: 20, right: 30, left: 10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={cc.border} opacity={0.8} />
              <XAxis
                dataKey="E_cm"
                type="number"
                domain={['dataMin', 'dataMax']}
                tick={{ fill: cc.muted, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }}
                label={{ value: 'E_cm (MeV)', position: 'insideBottom', offset: -15, fill: cc.muted, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: cc.muted, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }}
                label={{ value: 'σ_f (mb)', angle: -90, position: 'insideLeft', offset: 0, fill: cc.muted, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 1]}
                tick={{ fill: cc.primary, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }}
                label={{ value: 'P(E)', angle: 90, position: 'insideRight', offset: 0, fill: cc.primary, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
              />
              <Tooltip
                contentStyle={{ backgroundColor: cc.surface, borderColor: cc.border, borderRadius: '10px', color: cc.text, fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }}
                labelFormatter={(value) => `E_cm = ${value} MeV`}
              />
              <Legend verticalAlign="top" wrapperStyle={{ fontSize: '11px', fontFamily: 'IBM Plex Mono, monospace' }} />

              {/* Barrier Energy vertical marker */}
              <ReferenceLine yAxisId="left" x={barrier.V_b} stroke={cc.danger} strokeDasharray="4 4" label={{ value: `Vb=${barrier.V_b}MeV`, fill: cc.danger, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }} />

              <Line
                yAxisId="left"
                type="monotone"
                dataKey="crossSectionMb"
                name="Fusion Cross Section σ_f (mb)"
                stroke={cc.secondary}
                strokeWidth={3}
                dot={false}
              />

              <Line
                yAxisId="right"
                type="monotone"
                dataKey="penetrability"
                name="Barrier Penetrability P(E)"
                stroke={cc.primary}
                strokeWidth={2}
                strokeDasharray="4 2"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};
