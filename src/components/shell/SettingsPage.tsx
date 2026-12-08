import React from 'react';
import { Moon, Palette, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { CalculationOutput } from '../../types/dfmsph';
import { EngineSelectorBar } from '../EngineSelectorBar';
import { PwaRenderGuide } from '../PwaRenderGuide';

interface SettingsPageProps {
  selectedEngine: 'ts' | 'c';
  setSelectedEngine: (engine: 'ts' | 'c') => void;
  cEngineAvailable: boolean;
  output: CalculationOutput | null;
  isCalculating: boolean;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  selectedEngine,
  setSelectedEngine,
  cEngineAvailable,
  output,
  isCalculating,
}) => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6">
      {/* Appearance / Theme Choice */}
      <section className="nf-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-nf-md bg-nf-elevated border border-nf-border flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5 text-nf-primary" />
          </div>
          <div>
            <h2 className="text-base font-bold text-nf-text">Appearance</h2>
            <p className="text-xs text-nf-muted">
              Choose the NucleoFold workbench colour theme. Preferences are saved locally.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTheme('dark')}
            aria-pressed={theme === 'dark'}
            className={`p-4 rounded-nf-md border text-left flex items-center justify-between gap-3 cursor-pointer ${
              theme === 'dark'
                ? 'border-nf-primary bg-nf-primary/12 text-nf-text'
                : 'border-nf-border bg-nf-elevated/40 text-nf-muted hover:text-nf-text'
            }`}
          >
            <div className="flex items-center gap-3">
              <Moon className="w-5 h-5 text-nf-primary shrink-0" />
              <div>
                <div className="text-sm font-semibold text-nf-text">Dark (Midnight)</div>
                <div className="text-xs text-nf-muted">Low-glare deep slate palette</div>
              </div>
            </div>
            {theme === 'dark' && (
              <span className="nf-badge nf-badge-success">Active</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTheme('light')}
            aria-pressed={theme === 'light'}
            className={`p-4 rounded-nf-md border text-left flex items-center justify-between gap-3 cursor-pointer ${
              theme === 'light'
                ? 'border-nf-primary bg-nf-primary/12 text-nf-text'
                : 'border-nf-border bg-nf-elevated/40 text-nf-muted hover:text-nf-text'
            }`}
          >
            <div className="flex items-center gap-3">
              <Sun className="w-5 h-5 text-nf-warning shrink-0" />
              <div>
                <div className="text-sm font-semibold text-nf-text">Light</div>
                <div className="text-xs text-nf-muted">High-contrast daylight surface</div>
              </div>
            </div>
            {theme === 'light' && (
              <span className="nf-badge nf-badge-success">Active</span>
            )}
          </button>
        </div>
      </section>

      {/* Engine Selection */}
      <EngineSelectorBar
        selectedEngine={selectedEngine}
        setSelectedEngine={setSelectedEngine}
        cEngineAvailable={cEngineAvailable}
        output={output}
        isCalculating={isCalculating}
      />

      {/* PWA & Deployment Guide */}
      <PwaRenderGuide />
    </div>
  );
};
