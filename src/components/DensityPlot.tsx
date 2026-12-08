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
import { useChartColors } from '../hooks/useTheme';
import { Layers, Info, ZoomIn, Download, Maximize2 } from 'lucide-react';

interface DensityPlotProps {
  output: CalculationOutput | null;
}

export const DensityPlot: React.FC<DensityPlotProps> = ({ output }) => {
  const colors = useChartColors();

  if (!output) {
    return (
      <div className="nf-card p-8 text-center text-nf-muted text-xs font-mono uppercase tracking-widest">
        Awaiting calculation to display nuclear density distribution profiles...
      </div>
    );
  }

  const { densityData } = output;

  const seriesChips = [
    { key: 'proj', label: 'Projectile ρ₁(r)', color: colors.primary },
    { key: 'targ', label: 'Target ρ₂(r)', color: colors.secondary }
  ];

  return (
    <div className="nf-card p-3 sm:p-5 space-y-4 w-full max-w-full min-w-0 overflow-hidden">

      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-nf-border pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-nf-text flex items-center gap-2">
            <Layers className="w-4 h-4 text-nf-primary shrink-0" />
            <span>Density vs Radius</span>
          </h3>
          <p className="text-xs text-nf-muted font-mono mt-0.5">
            Matter density profiles normalized to mass number A (∫ 4πr²ρ(r)dr = A)
          </p>
        </div>

        {/* Chart Tool Icon Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            className="nf-icon-btn w-8 h-8"
            aria-label="Zoom in density chart"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="nf-icon-btn w-8 h-8"
            aria-label="Download density chart"
            title="Download"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            className="nf-icon-btn w-8 h-8"
            aria-label="Maximize density chart"
            title="Maximize"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Series Legend Pills */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
        {seriesChips.map(chip => (
          <span
            key={chip.key}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-nf-elevated"
            style={{ borderColor: chip.color, color: chip.color }}
          >
            <span className="w-3 h-0 inline-block border-t-2" style={{ borderColor: chip.color }} />
            <span>{chip.label}</span>
          </span>
        ))}
      </div>

      {/* Chart */}
      <div className="h-[280px] sm:h-[380px] w-full min-w-0 max-w-full overflow-hidden pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={densityData} margin={{ top: 20, right: 24, left: 8, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={colors.border} opacity={0.8} />
            <XAxis
              dataKey="r"
              type="number"
              domain={[0, 14]}
              tick={{ fill: colors.muted, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
              stroke={colors.border}
              label={{ value: 'r (fm)', position: 'insideBottom', offset: -15, fill: colors.muted, fontSize: 11, fontFamily: 'IBM Plex Mono' }}
            />
            <YAxis
              tick={{ fill: colors.muted, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
              stroke={colors.border}
              label={{ value: 'ρ(r) (fm⁻³)', angle: -90, position: 'insideLeft', offset: 0, fill: colors.muted, fontSize: 11, fontFamily: 'IBM Plex Mono' }}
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
              labelFormatter={(value) => `r = ${value} fm`}
              formatter={(value: any, name: any) => [`${Number(value).toFixed(5)} fm⁻³`, name]}
            />
            <Legend verticalAlign="top" wrapperStyle={{ fontSize: '11px', fontFamily: 'IBM Plex Mono', color: colors.muted }} />

            {/* Saturation Density Reference Line ~ 0.17 fm^-3 */}
            <ReferenceLine
              y={0.17}
              stroke={colors.warning}
              strokeDasharray="3 3"
              label={{ value: 'ρ₀ ≈ 0.17 fm⁻³', fill: colors.warning, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
            />

            <Line
              type="monotone"
              dataKey="rho_proj"
              name="Projectile Density ρ₁(r)"
              stroke={colors.primary}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />

            <Line
              type="monotone"
              dataKey="rho_targ"
              name="Target Density ρ₂(r)"
              stroke={colors.secondary}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Engine Info Box */}
      <div className="nf-alert nf-alert-info text-xs font-mono text-nf-muted">
        <Info className="w-4 h-4 text-nf-primary mt-0.5 shrink-0" />
        <p className="leading-relaxed text-[11px]">
          DFMSPH22 transforms these spherical density profiles <span className="text-nf-primary font-bold">ρ̃(q)</span> into momentum space via Fourier-Bessel integrals to fold with effective NN force <span className="text-nf-secondary font-bold">ṽ_NN(q)</span>.
        </p>
      </div>

    </div>
  );
};
