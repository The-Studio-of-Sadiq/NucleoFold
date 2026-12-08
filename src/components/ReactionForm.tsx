import React from 'react';
import { 
  Play, 
  RotateCcw, 
  Zap, 
  Sliders, 
  Atom, 
  Database,
  Grid3x3,
  ChevronDown
} from 'lucide-react';
import { CalculationInput, NNInteractionType, DensityType, PresetReaction, NucleusConfig } from '../types/dfmsph';
import { PeriodicTablePicker, SelectedElementPayload } from './PeriodicTablePicker';
import { DensityTableInput } from './DensityTableInput';
import { CEngineSettings } from './CEngineSettings';

interface ReactionFormProps {
  input: CalculationInput;
  setInput: React.Dispatch<React.SetStateAction<CalculationInput>>;
  onCalculate: () => void;
  isCalculating: boolean;
  presets: PresetReaction[];
  onSelectPreset: (preset: PresetReaction) => void;
  selectedEngine?: 'ts' | 'c';
}

export const ReactionForm: React.FC<ReactionFormProps> = ({
  input,
  setInput,
  onCalculate,
  isCalculating,
  presets,
  onSelectPreset,
  selectedEngine = 'ts'
}) => {
  const [showTuning, setShowTuning] = React.useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = React.useState<boolean>(false);
  const [pickerTarget, setPickerTarget] = React.useState<'proj' | 'targ' | null>(null);

  const resetTuningDefaults = () => {
    setInput(prev => ({
      ...prev,
      k_up: 3.0,
      Crup: 1.5,
      eps_iter: 0.0001,
      iter_up: 30,
      r00: 1.2,
      dr_density: 0.1,
      rMax_density: 15.0,
      key_ex: 1,
      key_C: 1,
      vNN_scale: 1.0,
      key_vN: undefined,
      key_D: undefined,
      AdelCorr: undefined,
      nnParams: undefined,
      fit: undefined
    }));
  };

  const handleProjChange = (field: string, value: any) => {
    setInput(prev => {
      const next = { ...prev.proj, [field]: value };
      /* Leaving 'table' drops the uploaded table; leaving 2pF/3pF drops the neutron split */
      if (field === 'densityType' && value !== 'table') delete next.table;
      if (field === 'densityType' && value !== '2pf' && value !== '3pf') delete next.neutron;
      return { ...prev, proj: next };
    });
  };

  const handleTargChange = (field: string, value: any) => {
    setInput(prev => {
      const next = { ...prev.targ, [field]: value };
      /* Leaving 'table' drops the uploaded table; leaving 2pF/3pF drops the neutron split */
      if (field === 'densityType' && value !== 'table') delete next.table;
      if (field === 'densityType' && value !== '2pf' && value !== '3pf') delete next.neutron;
      return { ...prev, targ: next };
    });
  };

  /* Auto estimate c parameter for Fermi density */
  const autoEstimateParams = (isProj: boolean) => {
    if (isProj) {
      const c = Number((1.07 * Math.pow(input.proj.A, 1 / 3)).toFixed(3));
      handleProjChange('c', c);
      handleProjChange('a', 0.54);
    } else {
      const c = Number((1.07 * Math.pow(input.targ.A, 1 / 3)).toFixed(3));
      handleTargChange('c', c);
      handleTargChange('a', 0.54);
    }
  };

  /* Load element defaults into the active nucleus.
   * Presets carry measured density parameters, which beat the c = 1.07·A^(1/3) estimate. */
  const findPresetNucleus = (Z: number, A: number): NucleusConfig | undefined => {
    for (const p of presets) {
      for (const nuc of [p.input.proj, p.input.targ]) {
        if (nuc.Z === Z && nuc.A === A) return nuc;
      }
    }
    return undefined;
  };

  const handleSelectElement = (el: SelectedElementPayload) => {
    if (!pickerTarget) return;
    const key = pickerTarget;
    const known = findPresetNucleus(el.Z, el.A);
    setInput(prev => {
      if (known) return { ...prev, [key]: { ...known } };
      const current = prev[key];
      const base = { name: `${el.A}${el.symbol}`, Z: el.Z, A: el.A };
      /* HO shapes only suit light nuclei: keep HO there but drop the old nucleus's b_ho/alpha_ho so they are re-estimated */
      if (current.densityType === 'ho' && el.A <= 16) {
        return { ...prev, [key]: { ...base, densityType: 'ho', c: current.c, a: current.a, w: current.w } };
      }
      /* Otherwise a Fermi shape with c and a estimated from A (3pF keeps its w) */
      return {
        ...prev,
        [key]: {
          ...base,
          densityType: current.densityType === '3pf' ? '3pf' : '2pf',
          c: Number((1.07 * Math.pow(el.A, 1 / 3)).toFixed(3)),
          a: 0.54,
          w: current.densityType === '3pf' ? current.w : 0
        }
      };
    });
  };

  const E_cm = Number(((input.energyLab * input.targ.A) / (input.proj.A + input.targ.A)).toFixed(2));
  const mu_amu = Number(((input.proj.A * input.targ.A) / (input.proj.A + input.targ.A)).toFixed(3));

  const renderNucleusExtras = (key: 'proj' | 'targ', accent: 'cyan' | 'purple') => {
    const nuc = input[key];
    const focusCls = accent === 'purple' ? 'focus:border-purple-500' : 'focus:border-cyan-500';
    return (
      <>
        {(nuc.densityType === '2pf' || nuc.densityType === '3pf') && (
          <div className="pt-1 space-y-2">
            <label className="inline-flex items-center gap-2 text-[11px] font-mono text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(nuc.neutron)}
                onChange={e => {
                  const checked = e.target.checked;
                  setInput(prev => {
                    const cur = prev[key];
                    return {
                      ...prev,
                      [key]: {
                        ...cur,
                        neutron: checked ? { c: cur.c, a: cur.a, w: cur.w } : undefined
                      }
                    };
                  });
                }}
                className="rounded border-gray-700 bg-gray-900 text-cyan-500 focus:ring-0"
              />
              <span>Separate neutron density (c_n, a_n)</span>
            </label>

            {nuc.neutron && (
              <div className={`grid ${nuc.densityType === '3pf' ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                <div>
                  <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Neutron c_n (fm)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={nuc.neutron.c}
                    onChange={e => {
                      const val = parseFloat(e.target.value) || 0;
                      setInput(prev => {
                        const cur = prev[key];
                        if (!cur.neutron) return prev;
                        return { ...prev, [key]: { ...cur, neutron: { ...cur.neutron, c: val } } };
                      });
                    }}
                    className={`w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-cyan-400 font-mono outline-none ${focusCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Neutron a_n (fm)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={nuc.neutron.a}
                    onChange={e => {
                      const val = parseFloat(e.target.value) || 0;
                      setInput(prev => {
                        const cur = prev[key];
                        if (!cur.neutron) return prev;
                        return { ...prev, [key]: { ...cur, neutron: { ...cur.neutron, a: val } } };
                      });
                    }}
                    className={`w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-cyan-400 font-mono outline-none ${focusCls}`}
                  />
                </div>
                {nuc.densityType === '3pf' && (
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Neutron w_n</label>
                    <input
                      type="number"
                      step="0.01"
                      value={nuc.neutron.w ?? 0}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0;
                        setInput(prev => {
                          const cur = prev[key];
                          if (!cur.neutron) return prev;
                          return { ...prev, [key]: { ...cur, neutron: { ...cur.neutron, w: val } } };
                        });
                      }}
                      className={`w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-cyan-400 font-mono outline-none ${focusCls}`}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {nuc.densityType === 'table' && (
          <DensityTableInput
            nucleus={nuc}
            onChange={updated => setInput(prev => ({ ...prev, [key]: updated }))}
            accent={accent}
          />
        )}
      </>
    );
  };

  return (
    <div className="nf-card p-4 sm:p-6 space-y-5 min-w-0">
      
      {/* Header & Presets */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-nf-text flex items-center gap-2">
            <Atom className="w-4 h-4 text-nf-primary" />
            <span>Calculation Setup</span>
          </h2>
          <p className="text-xs text-nf-muted mt-1">
            Projectile, target, energy and model for the double-folding potential
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] uppercase font-mono tracking-widest text-gray-500 flex items-center space-x-1 mr-1">
            <Database className="w-3 h-3 text-cyan-400" />
            <span>Presets:</span>
          </span>
          {presets.slice(0, 4).map(p => (
            <button
              key={p.id}
              onClick={() => onSelectPreset(p)}
              className="px-3 py-1 text-[11px] font-mono rounded-full bg-nf-elevated hover:border-nf-primary hover:text-nf-primary text-nf-text border border-nf-border"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid: Target & Projectile Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* Projectile Nucleus (1) */}
        <div className="bg-nf-elevated/40 rounded-nf-md p-4 border border-nf-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 "></span>
              <span>Projectile Nucleus (A1)</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPickerTarget('proj')}
                className="text-[10px] text-cyan-400 hover:underline font-mono uppercase tracking-wider flex items-center gap-1"
              >
                <Grid3x3 className="w-3 h-3" />
                <span>Periodic Table</span>
              </button>
              <button
                type="button"
                onClick={() => autoEstimateParams(true)}
                className="text-[10px] text-cyan-400 hover:underline font-mono uppercase tracking-wider"
              >
                Auto-Estimate (c, a)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Name</label>
              <input
                type="text"
                value={input.proj.name}
                onChange={e => handleProjChange('name', e.target.value)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Atomic (Z₁)</label>
              <input
                type="number"
                value={input.proj.Z}
                onChange={e => handleProjChange('Z', parseInt(e.target.value) || 1)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Mass (A₁)</label>
              <input
                type="number"
                value={input.proj.A}
                onChange={e => handleProjChange('A', parseInt(e.target.value) || 1)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Density</label>
              <select
                value={input.proj.densityType}
                onChange={e => handleProjChange('densityType', e.target.value as DensityType)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2 py-1.5 text-xs text-gray-300 font-mono outline-none focus:border-cyan-500"
              >
                <option value="2pf">2-Param Fermi (2pF)</option>
                <option value="3pf">3-Param Fermi (3pF)</option>
                <option value="ho">Harmonic Osc (HO)</option>
                <option value="gauss">Gaussian</option>
                <option value="table">Tabulated (upload)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Radius c (fm)</label>
              <input
                type="number"
                step="0.01"
                value={input.proj.c}
                onChange={e => handleProjChange('c', parseFloat(e.target.value) || 0)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Diffuseness a (fm)</label>
              <input
                type="number"
                step="0.01"
                value={input.proj.a}
                onChange={e => handleProjChange('a', parseFloat(e.target.value) || 0)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
          </div>
          {renderNucleusExtras('proj', 'cyan')}
        </div>

        {/* Target Nucleus (2) */}
        <div className="bg-nf-elevated/40 rounded-nf-md p-4 border border-nf-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-purple-400 "></span>
              <span>Target Nucleus (A₂)</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPickerTarget('targ')}
                className="text-[10px] text-purple-400 hover:underline font-mono uppercase tracking-wider flex items-center gap-1"
              >
                <Grid3x3 className="w-3 h-3" />
                <span>Periodic Table</span>
              </button>
              <button
                type="button"
                onClick={() => autoEstimateParams(false)}
                className="text-[10px] text-purple-400 hover:underline font-mono uppercase tracking-wider"
              >
                Auto-Estimate (c, a)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Name</label>
              <input
                type="text"
                value={input.targ.name}
                onChange={e => handleTargChange('name', e.target.value)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Atomic (Z₂)</label>
              <input
                type="number"
                value={input.targ.Z}
                onChange={e => handleTargChange('Z', parseInt(e.target.value) || 1)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Mass (A₂)</label>
              <input
                type="number"
                value={input.targ.A}
                onChange={e => handleTargChange('A', parseInt(e.target.value) || 1)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Density</label>
              <select
                value={input.targ.densityType}
                onChange={e => handleTargChange('densityType', e.target.value as DensityType)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2 py-1.5 text-xs text-gray-300 font-mono outline-none focus:border-purple-500"
              >
                <option value="2pf">2-Param Fermi (2pF)</option>
                <option value="3pf">3-Param Fermi (3pF)</option>
                <option value="ho">Harmonic Osc (HO)</option>
                <option value="gauss">Gaussian</option>
                <option value="table">Tabulated (upload)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Radius c (fm)</label>
              <input
                type="number"
                step="0.01"
                value={input.targ.c}
                onChange={e => handleTargChange('c', parseFloat(e.target.value) || 0)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">Diffuseness a (fm)</label>
              <input
                type="number"
                step="0.01"
                value={input.targ.a}
                onChange={e => handleTargChange('a', parseFloat(e.target.value) || 0)}
                className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              />
            </div>
          </div>
          {renderNucleusExtras('targ', 'purple')}
        </div>

      </div>

      {/* Physics & Grid Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-nf-elevated/40 p-3.5 rounded-nf-md border border-nf-border">
        
        {/* Effective NN Force */}
        <div>
          <label className="block text-[10px] uppercase font-mono tracking-wider text-gray-400 mb-1 flex items-center space-x-1">
            <Zap className="w-3 h-3 text-cyan-400" />
            <span>Effective Interaction</span>
          </label>
          <select
            value={input.nnType}
            onChange={e =>
              setInput(prev => ({
                ...prev,
                nnType: e.target.value as NNInteractionType,
                key_vN: undefined,
                key_D: undefined
              }))
            }
            className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
          >
            <option value="m3y_paris">M3Y-Paris Effective Force</option>
            <option value="m3y_reid">M3Y-Reid Soft Core</option>
            <option value="cdm3y6">CDM3Y6 Density Dependent</option>
            <option value="ddm3y1">DDM3Y1 Density Dependent</option>
            <option value="migdal">Migdal Interaction Force</option>
            <option value="rmf_nl3">RMF NL3 Relativistic Field</option>
          </select>
        </div>

        {/* Reaction Beam Energy & Ecm */}
        <div>
          <label className="block text-[10px] uppercase font-mono tracking-wider text-gray-400 mb-1 flex items-center justify-between">
            <span>Beam E_lab (MeV)</span>
            <span className="text-[10px] text-cyan-400 font-mono">Ecm={E_cm}</span>
          </label>
          <input
            type="number"
            step="0.5"
            value={input.energyLab}
            onChange={e => setInput(prev => ({ ...prev, energyLab: parseFloat(e.target.value) || 1 }))}
            className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
          />
        </div>

        {/* Angular Momentum L */}
        <div>
          <label className="block text-[10px] uppercase font-mono tracking-wider text-gray-400 mb-1">Momentum L (ℏ)</label>
          <input
            type="number"
            value={input.Lwave}
            onChange={e => setInput(prev => ({ ...prev, Lwave: parseInt(e.target.value) || 0 }))}
            className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
          />
        </div>

        {/* Radial Grid Rmin, Rmax, dR */}
        <div>
          <label className="block text-[10px] uppercase font-mono tracking-wider text-gray-400 mb-1">Grid Range R (fm)</label>
          <div className="grid grid-cols-3 gap-1">
            <input
              type="number"
              step="0.5"
              placeholder="Rmin"
              value={input.Rmin}
              onChange={e => setInput(prev => ({ ...prev, Rmin: parseFloat(e.target.value) || 0 }))}
              className="bg-nf-bg border border-nf-border rounded-nf-sm px-2 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              title="Minimum R (fm)"
            />
            <input
              type="number"
              step="0.5"
              placeholder="Rmax"
              value={input.Rmax}
              onChange={e => setInput(prev => ({ ...prev, Rmax: parseFloat(e.target.value) || 10 }))}
              className="bg-nf-bg border border-nf-border rounded-nf-sm px-2 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              title="Maximum R (fm)"
            />
            <input
              type="number"
              step="0.05"
              placeholder="dR"
              value={input.Rstep}
              onChange={e => setInput(prev => ({ ...prev, Rstep: parseFloat(e.target.value) || 0.1 }))}
              className="bg-nf-bg border border-nf-border rounded-nf-sm px-2 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
              title="Step size dR (fm)"
            />
          </div>
        </div>

      </div>

      {/* Advanced Options (numerical tuning + C engine forces and fits) */}
      <div className="rounded-nf-md border border-nf-border overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced(v => !v)}
          aria-expanded={showAdvanced}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-nf-text hover:bg-nf-elevated/60"
        >
          <span className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-nf-primary" />
            <span>Advanced Options</span>
            <span className="hidden sm:inline text-xs font-normal text-nf-muted">numerical tuning, NN / RMF forces, WS & GK fits</span>
          </span>
          <ChevronDown className={`w-4 h-4 text-nf-muted transition-transform duration-200 ${showAdvanced ? 'rotate-180' : ''}`} />
        </button>
        {showAdvanced && (
          <div className="p-3 sm:p-4 border-t border-nf-border space-y-4">
      {/* Advanced DFMSPH Numerical Tuning Parameters Toggle */}
          <div className="bg-nf-bg rounded-lg border border-gray-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTuning(!showTuning)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider text-gray-300 hover:text-white hover:bg-gray-900/60 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold text-amber-400">DFMSPH Numerical & Physics Tuning Parameters</span>
                <span className="text-[10px] text-gray-500 font-normal border border-gray-800 rounded px-1.5 py-0.5">
                  k_up, Crup, eps_iter, r00, dr, key_ex, key_C
                </span>
              </div>
              <span className="text-amber-400 font-bold text-sm">{showTuning ? '−' : '+'}</span>
            </button>
    
            {showTuning && (
              <div className="p-4 border-t border-gray-800/80 bg-black/40 space-y-4">
                <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 border-b border-gray-800/60 pb-2">
                  <span>Tune double-folding integral cutoffs, iteration accuracy, and interaction switches</span>
                  <button
                    type="button"
                    onClick={resetTuningDefaults}
                    className="text-[10px] text-amber-400 hover:underline flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset DFMSPH Defaults</span>
                  </button>
                </div>
    
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {/* Momentum Cutoff k_up */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1" title="Momentum-space integral cutoff k_up (fm^-1)">
                      Momentum Cutoff k_up (fm⁻¹)
                    </label>
                    <input
                      type="number"
                      step="0.2"
                      value={input.k_up ?? 3.0}
                      onChange={e => setInput(prev => ({ ...prev, k_up: parseFloat(e.target.value) || 3.0 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    />
                  </div>
    
                  {/* Density Cutoff Crup */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1" title="Folding integrals are cut off at Crup × R0, where R0 = r00·A^(1/3) is the nuclear radius">
                      Density Cutoff Crup (× R₀ = r₀₀·A^⅓)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={input.Crup ?? 1.5}
                      onChange={e => setInput(prev => ({ ...prev, Crup: parseFloat(e.target.value) || 1.5 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    />
                  </div>
    
                  {/* Convergence eps_iter */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1" title="Exchange iteration convergence threshold eps_iter">
                      Iteration Tolerance ε_iter
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={input.eps_iter ?? 0.0001}
                      onChange={e => setInput(prev => ({ ...prev, eps_iter: parseFloat(e.target.value) || 0.0001 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    />
                  </div>
    
                  {/* Max Exchange Iterations iter_up */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1" title="Max exchange iteration steps iter_up">
                      Max Iterations iter_up
                    </label>
                    <input
                      type="number"
                      value={input.iter_up ?? 30}
                      onChange={e => setInput(prev => ({ ...prev, iter_up: parseInt(e.target.value) || 30 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    />
                  </div>
    
                  {/* Nuclear Radius Parameter r00 */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1" title="Nuclear radius parameter r00 (fm) for R0 = r00 * A^(1/3)">
                      Nuclear Radius r00 (fm)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={input.r00 ?? 1.20}
                      onChange={e => setInput(prev => ({ ...prev, r00: parseFloat(e.target.value) || 1.2 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    />
                  </div>
    
                  {/* Density Table Step dr */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1" title="Density grid step size dr in fm for inp_rhoP.c & inp_rhoT.c">
                      Density Table Step dr (fm)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={input.dr_density ?? 0.10}
                      onChange={e => setInput(prev => ({ ...prev, dr_density: parseFloat(e.target.value) || 0.10 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    />
                  </div>
    
                  {/* Knock-on Exchange Switch key_ex */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                      Exchange Term (key_ex)
                    </label>
                    <select
                      value={input.key_ex ?? 1}
                      onChange={e => setInput(prev => ({ ...prev, key_ex: parseInt(e.target.value) ?? 1 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    >
                      <option value={1}>1: Finite-range exchange (self-consistent)</option>
                      <option value={0}>0: Zero-range exchange (δ approximation)</option>
                    </select>
                  </div>
    
                  {/* Coulomb Potential Switch key_C */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1">
                      Coulomb Exchange (key_C)
                    </label>
                    <select
                      value={input.key_C ?? 1}
                      onChange={e => setInput(prev => ({ ...prev, key_C: parseInt(e.target.value) ?? 1 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary"
                    >
                      <option value={1}>1: Direct + exchange Coulomb</option>
                      <option value={0}>0: Direct Coulomb only</option>
                    </select>
                  </div>
    
                  {/* Potential Strength Scale Factor vNN_scale */}
                  <div>
                    <label className="block text-[10px] uppercase font-mono text-gray-400 mb-1" title={selectedEngine === 'c' ? "The native DFMSPH22 C code has no strength scale factor; this applies only to the JS/TS engine" : "Overall potential strength scale factor N_v"}>
                      Potential Scale N_v{selectedEngine === 'c' ? ' (JS engine only)' : ''}
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      value={input.vNN_scale ?? 1.0}
                      disabled={selectedEngine === 'c'}
                      onChange={e => setInput(prev => ({ ...prev, vNN_scale: parseFloat(e.target.value) || 1.0 }))}
                      className="w-full bg-nf-bg border border-nf-border rounded-nf-sm px-2.5 py-1.5 text-xs text-nf-text font-mono outline-none focus:border-nf-primary disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                  </div>
    
                </div>
              </div>
            )}
          </div>
    
          {/* C Engine NN Force Parameters & Fit Settings */}
          <CEngineSettings input={input} setInput={setInput} selectedEngine={selectedEngine} />
          </div>
        )}
      </div>

      {/* Calculate Button */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
        <button
          onClick={onCalculate}
          disabled={isCalculating}
          className="nf-btn nf-btn-primary w-full sm:w-auto sm:min-w-[220px] h-11"
        >
          {isCalculating ? (
            <>
              <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
              <span>Running…</span>
            </>
          ) : (
            <>
              <span>Run Calculation</span>
              <Play className="w-4 h-4 fill-current" />
            </>
          )}
        </button>
        <span className="text-xs text-nf-muted font-mono">{selectedEngine === 'c' ? 'DFMSPH22 C engine (WebAssembly)' : 'TypeScript engine'}</span>
      </div>

      {/* Periodic Table Modal Picker */}
      <PeriodicTablePicker
        isOpen={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        onSelect={handleSelectElement}
        accent={pickerTarget === 'targ' ? 'purple' : 'cyan'}
        title={pickerTarget === 'targ' ? 'Select Target Nucleus (A₂)' : 'Select Projectile Nucleus (A1)'}
        selectedZ={pickerTarget === 'targ' ? input.targ.Z : pickerTarget === 'proj' ? input.proj.Z : undefined}
      />

    </div>
  );
};
