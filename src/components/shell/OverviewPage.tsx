import React, { useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Download,
  FileUp,
  Save,
  Atom,
  Zap,
  Sparkles,
  Compass,
  Layers,
} from 'lucide-react';
import { CalculationInput, CalculationOutput } from '../../types/dfmsph';
import { ProjectStatusMessage } from './projectSession';

interface OverviewPageProps {
  onNavigate: (tab: string) => void;
  input: CalculationInput;
  output: CalculationOutput | null;
  onImportFile: (file: File) => void;
  onOpenExport: () => void;
  onSaveSession: () => void;
  projectStatus: ProjectStatusMessage | null;
}

const FEATURE_TILES = [
  {
    metric: 'C99 / WASM',
    title: 'DFMSPH22 C engine (WebAssembly)',
    detail: 'Double-folding spherical nucleus solver',
  },
  {
    metric: '9',
    title: '9 NN forces',
    detail: 'M3Y-Paris, M3Y-Reid, CDM3Y6, DDM3Y1, Migdal & RMF',
  },
  {
    metric: 'WS + GK',
    title: 'WS & Gontchar–Kim fits',
    detail: 'Automated barrier & tail parametrization',
  },
  {
    metric: 'E & N',
    title: 'Energy & isotope scans',
    detail: 'Batch sweeps across beams and targets',
  },
];

const ECOSYSTEM_CARDS = [
  {
    name: 'NucleoFold',
    badge: 'This app',
    badgeClass: 'nf-badge-success',
    description:
      'Interactive double-folding nuclear potential and Coulomb barrier workbench powered by DFMSPH22.',
    icon: Atom,
  },
  {
    name: 'ELSEPA',
    badge: 'Ecosystem',
    badgeClass: 'nf-badge-secondary',
    description:
      'Dirac partial-wave calculation for elastic scattering of electrons and positrons by atoms and ions.',
    icon: Zap,
  },
  {
    name: 'FRESCO',
    badge: 'Ecosystem',
    badgeClass: 'nf-badge-secondary',
    description:
      'Coupled-reaction-channels code for direct nuclear reactions, inelastic scattering, and transfers.',
    icon: Layers,
  },
  {
    name: 'More Tools',
    badge: 'Coming soon',
    badgeClass: 'nf-badge-outline',
    description:
      'Upcoming open scientific utilities for optical models, reaction cross sections, and nuclear structure.',
    icon: Compass,
  },
];

export const OverviewPage: React.FC<OverviewPageProps> = ({
  onNavigate,
  output,
  onImportFile,
  onOpenExport,
  onSaveSession,
  projectStatus,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Top Grid: Hero + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hero Card */}
        <section
          className="nf-card lg:col-span-2 p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden"
          style={{
            backgroundImage:
              'radial-gradient(circle at 12% 18%, color-mix(in srgb, var(--nf-primary) 14%, transparent), transparent 55%), radial-gradient(circle at 88% 85%, color-mix(in srgb, var(--nf-secondary) 12%, transparent), transparent 55%)',
          }}
        >
          <div className="space-y-4">
            {/* Badges Row */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="nf-badge nf-badge-success">Recommended</span>
              <span className="nf-badge nf-badge-secondary">New</span>
              <span className="nf-badge nf-badge-warning">Beta</span>
            </div>

            {/* Heading */}
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-nf-text leading-tight">
              Explore the interaction.{' '}
              <span className="text-nf-primary">Understand the potential.</span>
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-base text-nf-muted max-w-2xl leading-relaxed">
              A computational workbench for nucleus–nucleus interaction potentials and Coulomb barriers.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="nf-btn nf-btn-primary"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('theory')}
              className="nf-btn nf-btn-secondary"
            >
              <BookOpen className="w-4 h-4" />
              <span>Learn More</span>
            </button>
          </div>
        </section>

        {/* Quick Actions Card */}
        <section className="nf-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nf-muted flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-nf-primary" />
              <span>Quick Actions</span>
            </h2>
            <p className="text-xs text-nf-muted">
              Load, save, or export your active calculation session.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="nf-btn nf-btn-ghost w-full justify-start border border-nf-border/60"
            >
              <FileUp className="w-4 h-4 text-nf-primary shrink-0" />
              <span>Import Project</span>
            </button>

            <button
              type="button"
              onClick={onOpenExport}
              disabled={!output}
              className="nf-btn nf-btn-ghost w-full justify-start border border-nf-border/60"
              title={output ? 'Export calculation results' : 'Run a calculation first to export results'}
            >
              <Download className="w-4 h-4 text-nf-secondary shrink-0" />
              <span>Export Results</span>
            </button>

            <button
              type="button"
              onClick={onSaveSession}
              className="nf-btn nf-btn-ghost w-full justify-start border border-nf-border/60"
            >
              <Save className="w-4 h-4 text-nf-success shrink-0" />
              <span>Save Session</span>
            </button>
          </div>

          {projectStatus ? (
            <div
              className={`nf-alert text-xs ${
                projectStatus.type === 'success' ? 'nf-alert-success' : 'nf-alert-danger'
              }`}
            >
              <span>{projectStatus.text}</span>
            </div>
          ) : !output ? (
            <div className="nf-alert nf-alert-info text-xs">
              <span>Run a calculation to enable result exports.</span>
            </div>
          ) : null}
        </section>
      </div>

      {/* Stat / Feature Tiles */}
      <section aria-label="Workbench capabilities">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {FEATURE_TILES.map((tile) => (
            <div key={tile.title} className="nf-card p-4 sm:p-5 space-y-2">
              <div className="font-mono text-2xl font-bold text-nf-primary tracking-tight">
                {tile.metric}
              </div>
              <div className="text-sm font-semibold text-nf-text">{tile.title}</div>
              <div className="text-xs text-nf-muted leading-relaxed">{tile.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Project Ecosystem Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-nf-text tracking-tight">
            Project Ecosystem
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="nf-badge nf-badge-outline">Nuclear</span>
            <span className="nf-badge nf-badge-outline">Physics</span>
            <span className="nf-badge nf-badge-outline">Open Source</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {ECOSYSTEM_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.name} className="nf-card p-5 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-nf-md bg-nf-elevated border border-nf-border flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-nf-primary" />
                  </div>
                  <span className={`nf-badge ${card.badgeClass}`}>{card.badge}</span>
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-nf-text">{card.name}</h3>
                  <p className="text-xs text-nf-muted leading-relaxed">{card.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
