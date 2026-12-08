import React, { useState } from 'react';
import { Bell, Menu, Sun } from 'lucide-react';
import { PresetReaction } from '../../types/dfmsph';
import { useTheme } from '../../hooks/useTheme';

interface HeaderProps {
  cEngineAvailable: boolean;
  presets: PresetReaction[];
  onSelectPreset: (preset: PresetReaction) => void;
  onOpenMobileMenu: () => void;
  onLogoClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  cEngineAvailable,
  presets,
  onSelectPreset,
  onOpenMobileMenu,
  onLogoClick,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [showNotice, setShowNotice] = useState<boolean>(false);

  const isLight = theme === 'light';

  return (
    <header className="sticky top-0 z-40 h-16 bg-nf-surface/90 backdrop-blur border-b border-nf-border shrink-0 w-full">
      <div className="h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Hamburger + Logo & Tagline */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden nf-icon-btn !w-9 !h-9 shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onLogoClick}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer rounded-nf-md focus-visible:outline-none"
          >
            <img
              src="/pwa-icon.svg"
              alt="NucleoFold logo"
              className="w-8 h-8 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-bold text-base tracking-tight text-nf-text leading-tight truncate">
                NucleoFold
              </div>
              <div className="hidden sm:block text-[10px] uppercase tracking-widest text-nf-muted leading-tight truncate">
                NUCLEAR POTENTIAL WORKBENCH
              </div>
            </div>
          </button>
        </div>

        {/* Right: Engine status pill, presets select, theme toggle, bell, avatar */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Status Pill */}
          <span
            className={`nf-badge whitespace-nowrap ${
              cEngineAvailable ? 'nf-badge-success' : 'nf-badge-warning'
            }`}
            title={
              cEngineAvailable
                ? 'Native DFMSPH22 C engine available'
                : 'Running TypeScript browser simulation engine'
            }
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                cEngineAvailable ? 'bg-nf-success' : 'bg-nf-warning'
              }`}
            />
            <span>{cEngineAvailable ? 'Local Engine' : 'Browser Engine'}</span>
          </span>

          {/* Preset Reactions Select (hidden on small screens) */}
          <select
            aria-label="Select preset reaction"
            value={selectedPresetId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedPresetId(id);
              const found = presets.find((p) => p.id === id);
              if (found) onSelectPreset(found);
            }}
            className="hidden sm:block nf-input !h-9 !w-auto max-w-[175px] md:max-w-[210px] text-xs font-mono cursor-pointer truncate"
          >
            <option value="" disabled>
              Presets...
            </option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          {/* Theme Toggle: Sun icon + compact switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isLight}
            aria-label="Toggle light theme"
            onClick={toggleTheme}
            title={isLight ? 'Switch to Dark theme' : 'Switch to Light theme'}
            className="inline-flex items-center gap-1.5 px-2 h-9 rounded-nf-md bg-nf-elevated border border-nf-border hover:border-nf-primary cursor-pointer shrink-0"
          >
            <Sun
              className={`w-4 h-4 shrink-0 ${
                isLight ? 'text-nf-warning' : 'text-nf-muted'
              }`}
            />
            <span
              className={`relative inline-flex items-center w-8 h-4 rounded-full transition-colors ${
                isLight ? 'bg-nf-primary/30' : 'bg-nf-bg'
              }`}
            >
              <span
                className={`inline-block w-3 h-3 rounded-full transition-transform ${
                  isLight
                    ? 'translate-x-4 bg-nf-primary'
                    : 'translate-x-0.5 bg-nf-muted'
                }`}
              />
            </span>
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotice((prev) => !prev)}
              className="nf-icon-btn !w-9 !h-9"
              aria-label="Notifications"
              aria-expanded={showNotice}
            >
              <Bell className="w-4 h-4" />
            </button>
            {showNotice && (
              <div className="absolute right-0 mt-2 w-72 nf-card p-3 shadow-nf-lg z-50 text-xs space-y-1.5">
                <div className="font-semibold text-nf-text">Workbench Status</div>
                <p className="text-nf-muted leading-relaxed">
                  {cEngineAvailable
                    ? 'DFMSPH22 local C engine is connected and ready for high-precision runs.'
                    : 'Browser TypeScript folding engine is active. Connect local server for native C binary runs.'}
                </p>
              </div>
            )}
          </div>

          {/* Avatar Circle */}
          <div
            className="w-9 h-9 rounded-full bg-nf-secondary text-nf-on-primary font-bold text-sm flex items-center justify-center shrink-0 select-none"
            title="Sadiq Studio"
            aria-label="User avatar S"
          >
            S
          </div>
        </div>
      </div>
    </header>
  );
};
