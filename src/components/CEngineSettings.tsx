import React, { useState } from 'react';
import { Settings2, RotateCcw, AlertTriangle, Info } from 'lucide-react';
import { CalculationInput, FitRange, FitSettings, NNForceParams } from '../types/dfmsph';
import {
  DEFAULT_FIT_SETTINGS,
  DEFAULT_NN_PARAMS,
  KEY_D_OPTIONS,
  KEY_VN_OPTIONS,
  MIGDAL_LABELS,
  NN_DIRECT_LABELS,
  NN_EXCHANGE_LABELS,
  RMF_LABELS,
  RMF_ROW_NAMES,
  nnKeys
} from '../physics/dfmsphDefaults';

interface CEngineSettingsProps {
  input: CalculationInput;
  setInput: React.Dispatch<React.SetStateAction<CalculationInput>>;
  selectedEngine: 'ts' | 'c';
}

function cloneNNParams(src: NNForceParams = DEFAULT_NN_PARAMS): NNForceParams {
  return {
    reidExchange: [...src.reidExchange],
    reidDirect: [...src.reidDirect],
    parisExchange: [...src.parisExchange],
    parisDirect: [...src.parisDirect],
    migdal: [...src.migdal],
    rmf: src.rmf.map(row => [...row])
  };
}

function cloneFitSettings(src: FitSettings = DEFAULT_FIT_SETTINGS): FitSettings {
  return {
    ...src,
    wsR0: { ...src.wsR0 },
    wsV: { ...src.wsV },
    wsA: { ...src.wsA },
    gkR0: { ...src.gkR0 },
    gkA: { ...src.gkA },
    gkA0: { ...src.gkA0 },
    gkA1: { ...src.gkA1 },
    gkA2: { ...src.gkA2 }
  };
}

function countRangeSteps(range: FitRange): number {
  if (!Number.isFinite(range.step) || range.step <= 0 || range.max <= range.min) return 0;
  return Math.ceil(Math.max(0, (range.max - range.min) / range.step - 1e-9));
}

export const CEngineSettings: React.FC<CEngineSettingsProps> = ({
  input,
  setInput,
  selectedEngine
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [showAllBlocks, setShowAllBlocks] = useState<boolean>(false);

  const presetKeys = nnKeys(input.nnType);
  const displayedKeyVN = input.key_vN ?? presetKeys.key_vN;
  const displayedKeyD = input.key_D ?? presetKeys.key_D;
  const nnParams = input.nnParams ?? DEFAULT_NN_PARAMS;
  const fit = input.fit ?? DEFAULT_FIT_SETTINGS;

  const updateVectorParam = (
    blockKey: 'reidExchange' | 'reidDirect' | 'parisExchange' | 'parisDirect' | 'migdal',
    idx: number,
    value: number
  ) => {
    setInput(prev => {
      const next = cloneNNParams(prev.nnParams ?? DEFAULT_NN_PARAMS);
      next[blockKey][idx] = value;
      return { ...prev, nnParams: next };
    });
  };

  const updateRmfParam = (rowIdx: number, colIdx: number, value: number) => {
    setInput(prev => {
      const next = cloneNNParams(prev.nnParams ?? DEFAULT_NN_PARAMS);
      next.rmf[rowIdx][colIdx] = value;
      return { ...prev, nnParams: next };
    });
  };

  const updateFit = (mutator: (draft: FitSettings) => void) => {
    setInput(prev => {
      const next = cloneFitSettings(prev.fit ?? DEFAULT_FIT_SETTINGS);
      mutator(next);
      return { ...prev, fit: next };
    });
  };

  const wsTrials =
    countRangeSteps(fit.wsR0) * countRangeSteps(fit.wsV) * countRangeSteps(fit.wsA);
  const gkTrials =
    countRangeSteps(fit.gkR0) *
    countRangeSteps(fit.gkA) *
    countRangeSteps(fit.gkA0) *
    countRangeSteps(fit.gkA1) *
    countRangeSteps(fit.gkA2);

  const selectedRmfRow = KEY_VN_OPTIONS.find(o => o.value === displayedKeyVN)?.rmfRow;

  const renderVectorBlock = (
    title: string,
    blockKey: 'reidExchange' | 'reidDirect' | 'parisExchange' | 'parisDirect' | 'migdal',
    labels: string[]
  ) => {
    const values = nnParams[blockKey];
    const defaults = DEFAULT_NN_PARAMS[blockKey];
    return (
      <div key={blockKey} className="bg-gray-950/70 border border-gray-800/80 rounded p-2.5 space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-semibold">
          {title}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {labels.map((label, idx) => {
            const val = values[idx];
            const defVal = defaults[idx];
            const edited = val !== defVal;
            return (
              <div key={label}>
                <label className="flex items-center gap-1 text-[10px] font-mono text-gray-400 mb-1 truncate" title={label}>
                  {edited && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title={`Default: ${defVal}`} />
                  )}
                  <span className="truncate">{label}</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={val}
                  onChange={e => {
                    const parsed = parseFloat(e.target.value);
                    updateVectorParam(blockKey, idx, Number.isFinite(parsed) ? parsed : 0);
                  }}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-amber-400 font-mono outline-none focus:border-amber-500"
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderRmfRow = (rowIdx: number) => {
    const values = nnParams.rmf[rowIdx] ?? DEFAULT_NN_PARAMS.rmf[rowIdx];
    const defaults = DEFAULT_NN_PARAMS.rmf[rowIdx];
    return (
      <div key={`rmf-${rowIdx}`} className="bg-gray-950/70 border border-gray-800/80 rounded p-2.5 space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-semibold">
          RMF {RMF_ROW_NAMES[rowIdx]} Parameters
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {RMF_LABELS.map((label, colIdx) => {
            const val = values[colIdx];
            const defVal = defaults[colIdx];
            const edited = val !== defVal;
            return (
              <div key={label}>
                <label className="flex items-center gap-1 text-[10px] font-mono text-gray-400 mb-1 truncate" title={label}>
                  {edited && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" title={`Default: ${defVal}`} />
                  )}
                  <span className="truncate">{label}</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={val}
                  onChange={e => {
                    const parsed = parseFloat(e.target.value);
                    updateRmfParam(rowIdx, colIdx, Number.isFinite(parsed) ? parsed : 0);
                  }}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-amber-400 font-mono outline-none focus:border-amber-500"
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderFitRange = (
    label: string,
    range: FitRange,
    onChangeRange: (next: FitRange) => void
  ) => (
    <div className="grid grid-cols-4 gap-1.5 items-center">
      <span className="text-[10px] font-mono text-gray-300 truncate">{label}</span>
      <input
        type="number"
        step="any"
        value={range.min}
        onChange={e => {
          const parsed = parseFloat(e.target.value);
          onChangeRange({ ...range, min: Number.isFinite(parsed) ? parsed : 0 });
        }}
        title={`${label} min`}
        className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-cyan-400 font-mono outline-none focus:border-cyan-500"
      />
      <input
        type="number"
        step="any"
        value={range.max}
        onChange={e => {
          const parsed = parseFloat(e.target.value);
          onChangeRange({ ...range, max: Number.isFinite(parsed) ? parsed : 0 });
        }}
        title={`${label} max`}
        className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-cyan-400 font-mono outline-none focus:border-cyan-500"
      />
      <input
        type="number"
        step="any"
        value={range.step}
        onChange={e => {
          const parsed = parseFloat(e.target.value);
          onChangeRange({ ...range, step: Number.isFinite(parsed) ? parsed : 0.01 });
        }}
        title={`${label} step`}
        className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-cyan-400 font-mono outline-none focus:border-cyan-500"
      />
    </div>
  );

  return (
    <div className="bg-[#09090b] rounded-lg border border-gray-800 overflow-hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider text-gray-300 hover:text-white hover:bg-gray-900/60 transition-colors"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Settings2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-semibold text-cyan-400">DFMSPH22 NN Force Parameters & Potential Fits</span>
          <span className="text-[10px] text-amber-300 bg-amber-950/40 border border-amber-700/50 rounded px-1.5 py-0.5 normal-case">
            C engine only
          </span>
        </div>
        <span className="text-cyan-400 font-bold text-sm">{isOpen ? '−' : '+'}</span>
      </button>

      {isOpen && (
        <div className="p-4 border-t border-gray-800/80 bg-black/40 space-y-5">
          {selectedEngine === 'ts' && (
            <div className="flex items-center gap-2 text-[11px] font-mono text-amber-300 bg-amber-950/25 border border-amber-800/50 rounded px-3 py-2">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>Note: these settings apply only to the native C engine (currently using the JS/TS engine).</span>
            </div>
          )}

          {/* a) Force selection & b) AdelCorr */}
          <div className="space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-gray-300 font-semibold border-b border-gray-800/70 pb-1">
              Force Keys & Zero-Range Exchange Correction
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                  NN Force (key_vN)
                </label>
                <select
                  value={displayedKeyVN}
                  onChange={e => setInput(prev => ({ ...prev, key_vN: parseInt(e.target.value, 10) }))}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1.5 text-xs text-gray-200 font-mono outline-none focus:border-cyan-500"
                >
                  {KEY_VN_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value}: {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                  Density Dependence (key_D)
                </label>
                <select
                  value={displayedKeyD}
                  onChange={e => setInput(prev => ({ ...prev, key_D: parseInt(e.target.value, 10) }))}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1.5 text-xs text-gray-200 font-mono outline-none focus:border-cyan-500"
                >
                  {KEY_D_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value}: {opt.label} (C={opt.C} α={opt.alpha} β={opt.beta} γ={opt.gamma})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                  AdelCorr (MeV·fm³)
                </label>
                <input
                  type="number"
                  step="any"
                  value={input.AdelCorr ?? 0}
                  onChange={e => {
                    const parsed = parseFloat(e.target.value);
                    setInput(prev => ({ ...prev, AdelCorr: Number.isFinite(parsed) ? parsed : 0 }));
                  }}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-xs text-amber-400 font-mono outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="text-[10px] font-mono text-gray-400 space-y-0.5">
              <div className={input.proj.A < 2 && displayedKeyD !== 0 ? 'text-amber-400' : ''}>
                • Density dependence (key_D &gt; 0) requires A_P ≥ 2.
              </div>
              <div>• Migdal (key_vN = 2) ignores key_D and the exchange switch (key_ex).</div>
              <div>• RMF (key_vN = 11–23) uses zero-range exchange with the Adel of its parameter row.</div>
              {displayedKeyVN > 2 && (
                <div className="text-amber-400">
                  • The default RMF parameter rows are not the DFMSPH22 authors' table: only the NL3 row matches the published couplings.
                  The C code squares every coupling (R3Y form) and expects ξ ≈ 0.6, so TM1's ξ = 71.3 makes it far too attractive, and NL1/NL3
                  come out repulsive at the barrier. Check the values in the editor below before trusting RMF results.
                </div>
              )}
            </div>
          </div>

          {/* c) NN Parameter Editor */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800/70 pb-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-gray-300 font-semibold">
                NN / RMF Force Parameters (INP_NN_forces.c)
              </span>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-[10px] font-mono text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAllBlocks}
                    onChange={e => setShowAllBlocks(e.target.checked)}
                    className="rounded border-gray-700 bg-gray-900 text-cyan-500 focus:ring-0"
                  />
                  <span>Show all blocks</span>
                </label>
                <button
                  type="button"
                  onClick={() => setInput(prev => ({ ...prev, nnParams: undefined }))}
                  className="text-[10px] font-mono text-amber-400 hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset force parameters</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {(showAllBlocks || displayedKeyVN === 0) && (
                <>
                  {renderVectorBlock('M3Y-Reid Exchange', 'reidExchange', NN_EXCHANGE_LABELS)}
                  {renderVectorBlock('M3Y-Reid Direct', 'reidDirect', NN_DIRECT_LABELS)}
                </>
              )}
              {(showAllBlocks || displayedKeyVN === 1) && (
                <>
                  {renderVectorBlock('M3Y-Paris Exchange', 'parisExchange', NN_EXCHANGE_LABELS)}
                  {renderVectorBlock('M3Y-Paris Direct', 'parisDirect', NN_DIRECT_LABELS)}
                </>
              )}
              {(showAllBlocks || displayedKeyVN === 2) &&
                renderVectorBlock('Migdal Force', 'migdal', MIGDAL_LABELS)}

              {showAllBlocks
                ? RMF_ROW_NAMES.map((_, idx) => renderRmfRow(idx))
                : selectedRmfRow !== undefined && renderRmfRow(selectedRmfRow)}
            </div>
          </div>

          {/* d) Fit Settings */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800/70 pb-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-gray-300 font-semibold">
                Woods-Saxon & Gontchar-Kim Fit Grids
              </span>
              <button
                type="button"
                onClick={() => setInput(prev => ({ ...prev, fit: undefined }))}
                className="text-[10px] font-mono text-amber-400 hover:underline flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset fit settings</span>
              </button>
            </div>

            {/* Fit window */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                  Window Start fRBstart (× r_bar)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={fit.fRBstart}
                  onChange={e => {
                    const parsed = parseFloat(e.target.value);
                    updateFit(d => { d.fRBstart = Number.isFinite(parsed) ? parsed : 1.25; });
                  }}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-cyan-400 font-mono outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                  Window End fRBfin (× r_bar)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={fit.fRBfin}
                  onChange={e => {
                    const parsed = parseFloat(e.target.value);
                    updateFit(d => { d.fRBfin = Number.isFinite(parsed) ? parsed : 0.75; });
                  }}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-cyan-400 font-mono outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                  Grid Stride deliR
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={fit.deliR}
                  onChange={e => {
                    const parsed = parseInt(e.target.value, 10);
                    updateFit(d => { d.deliR = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1; });
                  }}
                  className="w-full bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-cyan-400 font-mono outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Woods-Saxon Fit */}
              <div className="bg-gray-950/70 border border-gray-800/80 rounded p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-cyan-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fit.wsEnabled}
                      onChange={e => updateFit(d => { d.wsEnabled = e.target.checked; })}
                      className="rounded border-gray-700 bg-gray-900 text-cyan-500 focus:ring-0"
                    />
                    <span>Woods-Saxon (WS) Fit</span>
                  </label>
                  <span className={`text-[10px] font-mono ${wsTrials > 5_000_000 ? 'text-amber-400 font-semibold' : 'text-gray-400'}`}>
                    {wsTrials.toLocaleString()} trials
                  </span>
                </div>

                <div className="text-[10px] font-mono text-gray-400">
                  U = V / (1 + exp((R − r0 (A_P^(1/3) + A_T^(1/3))) / a))
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono uppercase text-gray-500">
                  <span>Param</span>
                  <span>Min</span>
                  <span>Max</span>
                  <span>Step</span>
                </div>
                {renderFitRange('r0 (fm)', fit.wsR0, next => updateFit(d => { d.wsR0 = next; }))}
                {renderFitRange('V (MeV)', fit.wsV, next => updateFit(d => { d.wsV = next; }))}
                {renderFitRange('a (fm)', fit.wsA, next => updateFit(d => { d.wsA = next; }))}

                {wsTrials > 5_000_000 && (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Warning: WS grid exceeds 5,000,000 trials and may be slow.</span>
                  </div>
                )}
              </div>

              {/* Gontchar-Kim Fit */}
              <div className="bg-gray-950/70 border border-gray-800/80 rounded p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-purple-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fit.gkEnabled}
                      onChange={e => updateFit(d => { d.gkEnabled = e.target.checked; })}
                      className="rounded border-gray-700 bg-gray-900 text-purple-500 focus:ring-0"
                    />
                    <span>Gontchar-Kim (GK) Fit</span>
                  </label>
                  <span className={`text-[10px] font-mono ${gkTrials > 3_000_000 ? 'text-amber-400 font-semibold' : 'text-gray-400'}`}>
                    {gkTrials.toLocaleString()} trials
                  </span>
                </div>

                <div className="text-[10px] font-mono text-gray-400">
                  U = −(A0 + A1 x + A2 x²) ln(1 + exp(−x/a)), x = R − r0 (A_P^(1/3) + A_T^(1/3))
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono uppercase text-gray-500">
                  <span>Param</span>
                  <span>Min</span>
                  <span>Max</span>
                  <span>Step</span>
                </div>
                {renderFitRange('r0 (fm)', fit.gkR0, next => updateFit(d => { d.gkR0 = next; }))}
                {renderFitRange('a (fm)', fit.gkA, next => updateFit(d => { d.gkA = next; }))}
                {renderFitRange('A0', fit.gkA0, next => updateFit(d => { d.gkA0 = next; }))}
                {renderFitRange('A1', fit.gkA1, next => updateFit(d => { d.gkA1 = next; }))}
                {renderFitRange('A2', fit.gkA2, next => updateFit(d => { d.gkA2 = next; }))}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <label className="text-[10px] font-mono uppercase text-gray-400">
                    Refine Passes (0–3)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={3}
                    step={1}
                    value={fit.gkRefinePasses}
                    onChange={e => {
                      const parsed = parseInt(e.target.value, 10);
                      const clamped = Number.isFinite(parsed) ? Math.min(3, Math.max(0, parsed)) : 0;
                      updateFit(d => { d.gkRefinePasses = clamped; });
                    }}
                    className="w-20 bg-gray-900 border border-gray-700 rounded px-2 py-1 text-xs text-cyan-400 font-mono outline-none focus:border-cyan-500"
                  />
                </div>

                {gkTrials > 3_000_000 && (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Warning: GK grid exceeds 3,000,000 trials and may be slow.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
