import React, { useMemo, useState } from 'react';
import { Upload, Trash2, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { DensityTable, NucleusConfig } from '../types/dfmsph';

interface DensityTableInputProps {
  nucleus: NucleusConfig;
  onChange: (updated: NucleusConfig) => void;
  accent?: 'cyan' | 'purple';
}

interface RawRow {
  R: number;
  rho_c: number;
  rho_p: number;
  rho_n: number;
  rho_m: number;
}

const DFMSPH_SENTINEL_R = 123456789;
const MAX_TABLE_POINTS = 999;

function parseNumericTokens(line: string): number[] | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const parts = trimmed.split(/[\s,]+/);
  const nums: number[] = [];
  for (const part of parts) {
    if (part === '') continue;
    const val = Number(part);
    if (!Number.isFinite(val)) return null;
    nums.push(val);
  }
  return nums.length > 0 ? nums : null;
}

function medianSpacing(rows: RawRow[]): number {
  const diffs: number[] = [];
  for (let i = 1; i < rows.length; i++) {
    const d = rows[i].R - rows[i - 1].R;
    if (d > 0) diffs.push(d);
  }
  if (diffs.length === 0) return 0.1;
  diffs.sort((a, b) => a - b);
  const mid = Math.floor(diffs.length / 2);
  const med = diffs.length % 2 === 1 ? diffs[mid] : (diffs[mid - 1] + diffs[mid]) / 2;
  const rounded = Math.round(med * 10000) / 10000;
  return Number.isFinite(rounded) && rounded > 0 ? rounded : 0.1;
}

function parseAndResample(text: string, source: string, nucleus: NucleusConfig): DensityTable {
  const lines = text.split(/\r?\n/);
  const numericLines: number[][] = [];
  for (const line of lines) {
    const nums = parseNumericTokens(line);
    if (nums) numericLines.push(nums);
  }

  const dfmsphLines = numericLines.filter(v => v.length === 6 && Number.isInteger(v[0]));
  const rows: RawRow[] = [];

  if (dfmsphLines.length >= 2) {
    /* DFMSPH inp_rhoP.c format: I R rho_c rho_p rho_n rho_m, stopping at R = 123456789 */
    let started = false;
    for (const vals of numericLines) {
      if (vals.length === 6 && Number.isInteger(vals[0])) {
        started = true;
        if (Math.abs(vals[1] - DFMSPH_SENTINEL_R) < 1e-3) break;
        rows.push({
          R: vals[1],
          rho_c: vals[2],
          rho_p: vals[3],
          rho_n: vals[4],
          rho_m: vals[5]
        });
      } else if (started && vals.length >= 2 && Math.abs(vals[1] - DFMSPH_SENTINEL_R) < 1e-3) {
        break;
      }
    }
  } else {
    const Z = nucleus.Z;
    const A = nucleus.A > 0 ? nucleus.A : 1;
    const N = Math.max(0, nucleus.A - Z);
    for (const vals of numericLines) {
      if (vals.length === 5) {
        rows.push({ R: vals[0], rho_c: vals[1], rho_p: vals[2], rho_n: vals[3], rho_m: vals[4] });
      } else if (vals.length === 4) {
        rows.push({ R: vals[0], rho_c: vals[1], rho_p: vals[2], rho_n: vals[3], rho_m: vals[2] + vals[3] });
      } else if (vals.length === 3) {
        rows.push({ R: vals[0], rho_c: vals[1], rho_p: vals[1], rho_n: vals[2], rho_m: vals[1] + vals[2] });
      } else if (vals.length === 2) {
        const rhoP = (Z / A) * vals[1];
        const rhoN = (N / A) * vals[1];
        rows.push({ R: vals[0], rho_c: rhoP, rho_p: rhoP, rho_n: rhoN, rho_m: vals[1] });
      }
    }
  }

  if (rows.length < 2) {
    throw new Error('Need at least 2 valid numeric rows (2, 3, 4, 5, or 6 DFMSPH columns).');
  }

  rows.sort((a, b) => a.R - b.R);
  const lastR = rows[rows.length - 1].R;
  if (!Number.isFinite(lastR) || lastR <= 0) {
    throw new Error('Maximum radius R must be positive.');
  }

  let dr = medianSpacing(rows);
  let pointCount = Math.floor(lastR / dr + 1e-9) + 1;
  if (pointCount > MAX_TABLE_POINTS) {
    dr = Math.ceil((lastR / (MAX_TABLE_POINTS - 1)) * 10000) / 10000;
    if (dr <= 0) dr = 0.1;
    pointCount = Math.min(MAX_TABLE_POINTS, Math.floor(lastR / dr + 1e-9) + 1);
  }

  const rho_c: number[] = new Array(pointCount);
  const rho_p: number[] = new Array(pointCount);
  const rho_n: number[] = new Array(pointCount);
  const rho_m: number[] = new Array(pointCount);

  let k = 0;
  for (let i = 0; i < pointCount; i++) {
    const r = i * dr;
    if (r <= rows[0].R) {
      rho_c[i] = rows[0].rho_c;
      rho_p[i] = rows[0].rho_p;
      rho_n[i] = rows[0].rho_n;
      rho_m[i] = rows[0].rho_m;
    } else if (r >= lastR) {
      const last = rows[rows.length - 1];
      rho_c[i] = last.rho_c;
      rho_p[i] = last.rho_p;
      rho_n[i] = last.rho_n;
      rho_m[i] = last.rho_m;
    } else {
      while (k + 1 < rows.length - 1 && rows[k + 1].R < r) {
        k++;
      }
      const p0 = rows[k];
      const p1 = rows[k + 1];
      const span = p1.R - p0.R;
      const t = span > 0 ? (r - p0.R) / span : 0;
      rho_c[i] = p0.rho_c + t * (p1.rho_c - p0.rho_c);
      rho_p[i] = p0.rho_p + t * (p1.rho_p - p0.rho_p);
      rho_n[i] = p0.rho_n + t * (p1.rho_n - p0.rho_n);
      rho_m[i] = p0.rho_m + t * (p1.rho_m - p0.rho_m);
    }
  }

  return { source, dr, rho_c, rho_p, rho_n, rho_m };
}

function integrateDensity(values: number[], dr: number): number {
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const r = i * dr;
    sum += r * r * values[i] * dr;
  }
  return 4 * Math.PI * sum;
}

export const DensityTableInput: React.FC<DensityTableInputProps> = ({
  nucleus,
  onChange,
  accent = 'cyan'
}) => {
  const [pasteText, setPasteText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const focusBorder = accent === 'purple' ? 'focus:border-purple-500' : 'focus:border-cyan-500';
  const accentText = accent === 'purple' ? 'text-purple-400' : 'text-cyan-400';

  const applyParsed = (text: string, source: string) => {
    try {
      const table = parseAndResample(text, source, nucleus);
      setError(null);
      onChange({ ...nucleus, table });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse density table.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setPasteText(text);
    applyParsed(text, file.name);
    e.target.value = '';
  };

  const summary = useMemo(() => {
    const t = nucleus.table;
    if (!t || t.rho_m.length === 0) return null;
    const points = t.rho_m.length;
    const rMax = (points - 1) * t.dr;
    const intP = integrateDensity(t.rho_p, t.dr);
    const intN = integrateDensity(t.rho_n, t.dr);
    const intM = integrateDensity(t.rho_m, t.dr);
    const targetN = nucleus.A - nucleus.Z;

    const differs = (calc: number, target: number) =>
      target > 0 ? Math.abs(calc - target) / target > 0.02 : Math.abs(calc - target) > 0.02;

    const warnP = differs(intP, nucleus.Z);
    const warnN = differs(intN, targetN);
    const warnM = differs(intM, nucleus.A);

    return {
      source: t.source || 'table',
      points,
      dr: t.dr,
      rMax,
      intP,
      intN,
      intM,
      targetN,
      warnP,
      warnN,
      warnM,
      hasWarning: warnP || warnN || warnM
    };
  }, [nucleus.table, nucleus.Z, nucleus.A]);

  return (
    <div className="mt-2 p-3 rounded bg-black/50 border border-gray-800 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 border border-gray-700 text-[10px] font-mono uppercase tracking-wider cursor-pointer ${accentText}`}>
          <Upload className="w-3 h-3" />
          <span>Upload Density File</span>
          <input
            type="file"
            accept=".txt,.dat,.c,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {nucleus.table && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              onChange({ ...nucleus, table: undefined });
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-900 hover:bg-gray-800 border border-gray-700 text-[10px] font-mono uppercase tracking-wider text-rose-400"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <textarea
          rows={4}
          value={pasteText}
          onChange={e => setPasteText(e.target.value)}
          placeholder="Paste tabulated density rows here (e.g. R rho_p rho_n, or DFMSPH inp_rhoP.c)..."
          className={`w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-[11px] text-gray-200 font-mono outline-none ${focusBorder}`}
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-mono text-gray-500">
            Formats: DFMSPH <code className="text-gray-400">I R ρc ρp ρn ρm</code> (stops at R=123456789); 5-col <code className="text-gray-400">R ρc ρp ρn ρm</code>; 4-col <code className="text-gray-400">R ρc ρp ρn</code>; 3-col <code className="text-gray-400">R ρp ρn</code>; 2-col <code className="text-gray-400">R ρm</code>. Resampled uniformly (max 999 pts).
          </p>
          <button
            type="button"
            onClick={() => applyParsed(pasteText, 'pasted')}
            disabled={!pasteText.trim()}
            className="shrink-0 px-3 py-1 rounded bg-gray-800 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed border border-gray-700 text-[10px] font-mono uppercase tracking-wider text-gray-200"
          >
            Parse
          </button>
        </div>
      </div>

      {error && (
        <div role="status" aria-live="polite" className="flex items-center gap-1.5 text-[11px] font-mono text-rose-400 bg-rose-950/30 border border-rose-800/50 rounded px-2.5 py-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {summary && (
        <div role="status" aria-live="polite" className={`rounded border px-2.5 py-2 text-[10px] font-mono space-y-1 ${
          summary.hasWarning
            ? 'bg-amber-950/20 border-amber-700/60 text-amber-200'
            : 'bg-gray-900/70 border-gray-800 text-gray-300'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold">
              {summary.hasWarning ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <FileText className="w-3 h-3 text-gray-400" />
              <span>{summary.source}</span>
            </span>
            <span className="text-gray-400">
              {summary.points} pts · dr={summary.dr} fm · r_max={summary.rMax.toFixed(3)} fm
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <div className={summary.warnP ? 'text-amber-300 font-semibold' : 'text-gray-400'}>
              ∫ρ_p dV = {summary.intP.toFixed(2)} (Z={nucleus.Z})
            </div>
            <div className={summary.warnN ? 'text-amber-300 font-semibold' : 'text-gray-400'}>
              ∫ρ_n dV = {summary.intN.toFixed(2)} (N={summary.targetN})
            </div>
            <div className={summary.warnM ? 'text-amber-300 font-semibold' : 'text-gray-400'}>
              ∫ρ_m dV = {summary.intM.toFixed(2)} (A={nucleus.A})
            </div>
          </div>

          {summary.hasWarning && (
            <div className="text-amber-400">
              Warning: integrated nucleon count differs from Z/N/A by more than 2%.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
