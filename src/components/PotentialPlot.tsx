import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ReferenceDot
} from 'recharts';
import { CalculationOutput } from '../types/dfmsph';
import { useChartColors } from '../hooks/useTheme';
import { LineChart, ZoomIn, Download, Maximize2 } from 'lucide-react';

interface PotentialPlotProps {
  output: CalculationOutput | null;
}

export const PotentialPlot: React.FC<PotentialPlotProps> = ({ output }) => {
  const colors = useChartColors();
  const [showVdf, setShowVdf] = useState(true);
  const [showVc, setShowVc] = useState(true);
  const [showVcent, setShowVcent] = useState(true);
  const [showVtot, setShowVtot] = useState(true);
  const [showVws, setShowVws] = useState(true);
  const [showVndir, setShowVndir] = useState(false);
  const [showVnex, setShowVnex] = useState(false);
  const [showVcdir, setShowVcdir] = useState(false);
  const [showVcex, setShowVcex] = useState(false);
  const [showVgk, setShowVgk] = useState(true);

  if (!output) {
    return (
      <div className="nf-card p-8 text-center text-nf-muted text-xs font-mono uppercase tracking-widest">
        Awaiting parameter execution to plot interaction potential V(R)...
      </div>
    );
  }

  const { barrier, radialData, systemName, E_cm } = output;

  const hasVndir = radialData.some(p => typeof p.V_ndir === 'number');
  const hasVnex = radialData.some(p => typeof p.V_nex === 'number');
  const hasVcdir = radialData.some(p => typeof p.V_cdir === 'number');
  const hasVcex = radialData.some(p => typeof p.V_cex === 'number');
  const hasVgk = radialData.some(p => typeof p.V_gk === 'number');
  const hasExtraSeries = hasVndir || hasVnex || hasVcdir || hasVcex || hasVgk;

  const primaryChips = [
    { key: 'vtot', active: showVtot, toggle: () => setShowVtot(v => !v), label: 'V_tot', title: 'Total Potential V_tot(R)', color: colors.primary, dashed: false },
    { key: 'vdf', active: showVdf, toggle: () => setShowVdf(v => !v), label: 'V_DF', title: 'Nuclear Folding Potential V_DF(R)', color: colors.secondary, dashed: true },
    { key: 'vc', active: showVc, toggle: () => setShowVc(v => !v), label: 'V_C', title: 'Coulomb Potential V_C(R)', color: colors.warning, dashed: false },
    { key: 'vcent', active: showVcent, toggle: () => setShowVcent(v => !v), label: 'V_cent', title: 'Centrifugal Potential V_cent(R)', color: colors.series[5], dashed: true },
    { key: 'vws', active: showVws, toggle: () => setShowVws(v => !v), label: 'V_WS (Fit)', title: 'Woods-Saxon Fit V_WS(R)', color: colors.success, dashed: true }
  ];

  const extraChips = [
    { key: 'ndir', present: hasVndir, active: showVndir, toggle: () => setShowVndir(v => !v), label: 'V_N,dir', title: 'Nuclear direct (V_ndir)', color: colors.series[0], dashed: false },
    { key: 'nex', present: hasVnex, active: showVnex, toggle: () => setShowVnex(v => !v), label: 'V_N,ex', title: 'Nuclear exchange (V_nex)', color: colors.secondary, dashed: true },
    { key: 'cdir', present: hasVcdir, active: showVcdir, toggle: () => setShowVcdir(v => !v), label: 'V_C,dir', title: 'Coulomb direct (V_cdir)', color: colors.series[7], dashed: false },
    { key: 'cex', present: hasVcex, active: showVcex, toggle: () => setShowVcex(v => !v), label: 'V_C,ex', title: 'Coulomb exchange (V_cex)', color: colors.warning, dashed: true },
    { key: 'gk', present: hasVgk, active: showVgk, toggle: () => setShowVgk(v => !v), label: 'V_GK (Fit)', title: 'Gontchar-Kim fit (V_gk)', color: colors.series[6], dashed: true }
  ].filter(c => c.present);

  return (
    <div className="nf-card p-3 sm:p-5 space-y-4 w-full max-w-full min-w-0 overflow-hidden">

      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-nf-border pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-nf-text flex items-center gap-2">
            <LineChart className="w-4 h-4 text-nf-primary shrink-0" />
            <span>Potential vs Radius</span>
          </h3>
          <div className="text-xs text-nf-muted font-mono mt-1 flex flex-wrap items-center gap-2">
            <span>System: {systemName} | E_c.m. = {E_cm} MeV</span>
            <span className={output.isNativeExecution ? 'nf-badge nf-badge-secondary' : 'nf-badge nf-badge-success'}>
              {output.isNativeExecution ? 'Native C Binary' : 'TS Math Engine'}
            </span>
          </div>
        </div>

        {/* Chart Tool Icon Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            className="nf-icon-btn w-8 h-8"
            aria-label="Zoom in potential chart"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="nf-icon-btn w-8 h-8"
            aria-label="Download potential chart"
            title="Download"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="nf-icon-btn w-8 h-8"
            aria-label="Maximize potential chart"
            title="Maximize"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Series Pill Toggles */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
        {primaryChips.map(chip => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.toggle}
            title={chip.title}
            aria-pressed={chip.active}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
              chip.active
                ? 'bg-nf-elevated text-nf-text shadow-sm'
                : 'bg-nf-bg border-nf-border text-nf-muted hover:text-nf-text'
            }`}
            style={{
              borderColor: chip.active ? chip.color : undefined
            }}
          >
            <span
              className="w-3 h-0 inline-block border-t-2"
              style={{
                borderColor: chip.color,
                borderStyle: chip.dashed ? 'dashed' : 'solid',
                opacity: chip.active ? 1 : 0.45
              }}
            />
            <span style={{ color: chip.active ? chip.color : undefined }}>{chip.label}</span>
          </button>
        ))}
      </div>

      {/* Extra Component & GK Toggle Chips (when present in output) */}
      {hasExtraSeries && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="nf-label uppercase tracking-wider mr-1">Components / Fits:</span>
          {extraChips.map(chip => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.toggle}
              title={chip.title}
              aria-pressed={chip.active}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                chip.active
                  ? 'bg-nf-elevated text-nf-text shadow-sm'
                  : 'bg-nf-bg border-nf-border text-nf-muted hover:text-nf-text'
              }`}
              style={{
                borderColor: chip.active ? chip.color : undefined
              }}
            >
              <span
                className="w-3 h-0 inline-block border-t-2"
                style={{
                  borderColor: chip.color,
                  borderStyle: chip.dashed ? 'dashed' : 'solid',
                  opacity: chip.active ? 1 : 0.45
                }}
              />
              <span style={{ color: chip.active ? chip.color : undefined }}>{chip.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Chart */}
      <div className="h-[280px] sm:h-[400px] w-full min-w-0 max-w-full overflow-hidden pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={radialData} margin={{ top: 15, right: 24, left: 8, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={colors.border} opacity={0.8} />
            <XAxis
              dataKey="R"
              type="number"
              domain={['dataMin', 'dataMax']}
              tick={{ fill: colors.muted, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
              stroke={colors.border}
              label={{ value: 'R (fm)', position: 'insideBottom', offset: -15, fill: colors.muted, fontSize: 11, fontFamily: 'IBM Plex Mono' }}
            />
            <YAxis
              tick={{ fill: colors.muted, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
              stroke={colors.border}
              label={{ value: 'V(R) (MeV)', angle: -90, position: 'insideLeft', offset: 0, fill: colors.muted, fontSize: 11, fontFamily: 'IBM Plex Mono' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
                borderRadius: '10px',
                fontSize: '11px',
                fontFamily: 'IBM Plex Mono'
              }}
              labelStyle={{ color: colors.muted }}
              labelFormatter={(value) => `R = ${value} fm`}
              formatter={(value: any, name: any) => [value == null ? '—' : `${Number(value).toFixed(2)} MeV`, name]}
            />
            <Legend verticalAlign="top" wrapperStyle={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: colors.muted, paddingTop: '0px' }} />

            {/* Zero reference line */}
            <ReferenceLine y={0} stroke={colors.border} strokeDasharray="2 2" />

            {/* Coulomb Barrier Marker */}
            <ReferenceLine
              x={barrier.R_b}
              stroke={colors.danger}
              strokeDasharray="4 4"
              label={{ value: `Rb=${barrier.R_b}fm`, fill: colors.danger, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
            />
            <ReferenceDot x={barrier.R_b} y={barrier.V_b} r={5} fill={colors.danger} stroke={colors.surface} strokeWidth={2} />

            {showVtot && (
              <Line
                type="monotone"
                dataKey="V_tot"
                name="Total Potential V_tot(R)"
                stroke={colors.primary}
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 5 }}
              />
            )}

            {showVdf && (
              <Line
                type="monotone"
                dataKey="V_df"
                name="Direct Folding V_DF(R)"
                stroke={colors.secondary}
                strokeWidth={2}
                strokeDasharray="4 2"
                opacity={0.85}
                dot={false}
              />
            )}

            {showVc && (
              <Line
                type="monotone"
                dataKey="V_c"
                name="Coulomb V_C(R)"
                stroke={colors.warning}
                strokeWidth={1.5}
                dot={false}
              />
            )}

            {showVcent && (
              <Line
                type="monotone"
                dataKey="V_cent"
                name="Centrifugal V_cent(R)"
                stroke={colors.series[5]}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
            )}

            {showVws && (
              <Line
                type="monotone"
                dataKey="V_ws"
                name="Woods-Saxon Fit V_WS(R)"
                stroke={colors.success}
                strokeWidth={1.5}
                strokeDasharray="6 3"
                dot={false}
              />
            )}

            {hasVndir && showVndir && (
              <Line
                type="monotone"
                dataKey="V_ndir"
                name="Nuclear Direct V_N,dir(R)"
                stroke={colors.series[0]}
                strokeWidth={1.75}
                dot={false}
              />
            )}

            {hasVnex && showVnex && (
              <Line
                type="monotone"
                dataKey="V_nex"
                name="Nuclear Exchange V_N,ex(R)"
                stroke={colors.secondary}
                strokeWidth={1.75}
                strokeDasharray="5 3"
                dot={false}
              />
            )}

            {hasVcdir && showVcdir && (
              <Line
                type="monotone"
                dataKey="V_cdir"
                name="Coulomb Direct V_C,dir(R)"
                stroke={colors.series[7]}
                strokeWidth={1.5}
                dot={false}
              />
            )}

            {hasVcex && showVcex && (
              <Line
                type="monotone"
                dataKey="V_cex"
                name="Coulomb Exchange V_C,ex(R)"
                stroke={colors.warning}
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
              />
            )}

            {hasVgk && showVgk && (
              <Line
                type="monotone"
                dataKey="V_gk"
                name="Gontchar-Kim Fit V_GK(R)"
                stroke={colors.series[6]}
                strokeWidth={1.75}
                strokeDasharray="6 2 2 2"
                dot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Caption clarifying V_DF */}
      <p className="text-xs text-nf-muted font-mono">
        V_DF is the full nuclear potential (direct + exchange: V_N,dir + V_N,ex).
      </p>

      {/* Barrier Quick Summary Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-nf-elevated p-3.5 rounded-nf-md border border-nf-border font-mono text-xs">
        <div>
          <span className="nf-label block uppercase text-[10px]">Coulomb Barrier V_b</span>
          <span className="text-nf-primary font-bold text-sm">{barrier.V_b} MeV</span>
        </div>
        <div>
          <span className="nf-label block uppercase text-[10px]">Barrier Radius R_b</span>
          <span className="text-nf-primary font-bold text-sm">{barrier.R_b} fm</span>
        </div>
        <div>
          <span className="nf-label block uppercase text-[10px]">Curvature ℏω</span>
          <span className="text-nf-secondary font-bold text-sm">{barrier.hbar_omega} MeV</span>
        </div>
        <div>
          <span className="nf-label block uppercase text-[10px]">Woods-Saxon (V₀, R₀, a)</span>
          <span className="text-nf-warning font-bold text-xs">
            {barrier.V0_ws}, {barrier.R0_ws}, {barrier.a_ws}
          </span>
        </div>
      </div>

    </div>
  );
};
