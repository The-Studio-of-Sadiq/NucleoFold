import React from 'react';
import { Cpu, Terminal, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';
import { CalculationOutput } from '../types/dfmsph';

interface EngineSelectorBarProps {
  selectedEngine: 'ts' | 'c';
  setSelectedEngine: (engine: 'ts' | 'c') => void;
  cEngineAvailable: boolean;
  output: CalculationOutput | null;
  isCalculating: boolean;
}

/* Compact segmented engine switch: DFMSPH22 C engine (WebAssembly) or the TypeScript engine */
export const EngineSelectorBar: React.FC<EngineSelectorBarProps> = ({
  selectedEngine,
  setSelectedEngine,
  cEngineAvailable,
  output,
  isCalculating
}) => {
  const options: { id: 'c' | 'ts'; title: string; sub: string; Icon: typeof Cpu; available: boolean }[] = [
    { id: 'c', title: 'C engine', sub: 'DFMSPH22 · WebAssembly', Icon: Terminal, available: cEngineAvailable },
    { id: 'ts', title: 'TypeScript engine', sub: 'Browser simulation', Icon: Cpu, available: true }
  ];

  return (
    <div className="nf-card p-4 flex flex-col xl:flex-row xl:items-center gap-4 w-full min-w-0">
      <div className="min-w-0 xl:w-56 shrink-0">
        <div className="text-sm font-semibold text-nf-text">Calculation engine</div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {cEngineAvailable ? (
            <span className="nf-badge nf-badge-success"><span className="w-1.5 h-1.5 rounded-full bg-nf-success" />Local Engine</span>
          ) : (
            <span className="nf-badge nf-badge-warning"><span className="w-1.5 h-1.5 rounded-full bg-nf-warning" />C engine offline</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-0" role="radiogroup" aria-label="Calculation engine">
        {options.map(({ id, title, sub, Icon, available }) => {
          const active = selectedEngine === id;
          return (
            <button
              key={id}
              role="radio"
              aria-checked={active}
              onClick={() => setSelectedEngine(id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-nf-md border text-left min-w-0 ${
                active
                  ? 'border-nf-primary bg-nf-primary/10'
                  : 'border-nf-border bg-nf-bg hover:border-nf-primary/60'
              }`}
            >
              <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${active ? 'bg-nf-primary text-nf-on-primary' : 'bg-nf-elevated text-nf-muted'}`}>
                <Icon className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm font-semibold truncate ${active ? 'text-nf-primary' : 'text-nf-text'}`}>{title}</span>
                <span className="block text-xs text-nf-muted font-mono truncate">{sub}</span>
              </span>
              {!available && <span className="nf-badge nf-badge-warning shrink-0">Offline</span>}
            </button>
          );
        })}
      </div>

      <div className="text-xs text-nf-muted flex items-center gap-1.5 xl:w-44 shrink-0 font-mono">
        {isCalculating ? (
          <><Loader2 className="w-3.5 h-3.5 animate-spin text-nf-warning" /><span>Computing…</span></>
        ) : output ? (
          output.isNativeExecution ? (
            <><ShieldCheck className="w-3.5 h-3.5 text-nf-primary" /><span>Last run: C engine</span></>
          ) : (
            <><CheckCircle2 className="w-3.5 h-3.5 text-nf-success" /><span>Last run: TS engine</span></>
          )
        ) : (
          <span>Ready</span>
        )}
      </div>
    </div>
  );
};
