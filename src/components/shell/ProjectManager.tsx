import React, { useRef } from 'react';
import { Download, FileUp, FolderKanban, Info, Save } from 'lucide-react';
import { CalculationInput, CalculationOutput } from '../../types/dfmsph';
import { ProjectStatusMessage } from './projectSession';

interface ProjectManagerProps {
  input: CalculationInput;
  output: CalculationOutput | null;
  onImportFile: (file: File) => void;
  onOpenExport: () => void;
  onSaveSession: () => void;
  projectStatus: ProjectStatusMessage | null;
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({
  input,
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
      {/* Header Summary Card */}
      <section className="nf-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-nf-md bg-nf-elevated border border-nf-border flex items-center justify-center shrink-0">
              <FolderKanban className="w-5 h-5 text-nf-primary" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-nf-text">
                Project Manager
              </h2>
              <p className="text-xs text-nf-muted">
                Import parameter configurations, save portable session snapshots, or export computed outputs.
              </p>
            </div>
          </div>

          <span className="nf-badge nf-badge-outline font-mono">
            {input.proj.name} + {input.targ.name}
          </span>
        </div>

        {/* Active Session Snapshot */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-nf-border text-xs">
          <div>
            <div className="nf-label">Reaction System</div>
            <div className="font-mono font-semibold text-nf-text mt-0.5">
              {input.proj.name} + {input.targ.name}
            </div>
          </div>
          <div>
            <div className="nf-label">NN Interaction</div>
            <div className="font-mono font-semibold text-nf-text mt-0.5">
              {input.nnType}
            </div>
          </div>
          <div>
            <div className="nf-label">Lab Energy</div>
            <div className="font-mono font-semibold text-nf-text mt-0.5">
              {input.energyLab} MeV
            </div>
          </div>
          <div>
            <div className="nf-label">Output Status</div>
            <div className="font-mono font-semibold text-nf-text mt-0.5">
              {output ? 'Computed' : 'Not run'}
            </div>
          </div>
        </div>
      </section>

      {/* Import feedback banner */}
      {projectStatus && (
        <div
          role="status"
          className={`nf-alert ${
            projectStatus.type === 'success' ? 'nf-alert-success' : 'nf-alert-danger'
          }`}
        >
          <span>{projectStatus.text}</span>
        </div>
      )}

      {/* Three Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* Import Project */}
        <section className="nf-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-9 h-9 rounded-nf-md bg-nf-elevated border border-nf-border flex items-center justify-center">
              <FileUp className="w-4 h-4 text-nf-primary" />
            </div>
            <h3 className="text-sm font-semibold text-nf-text">Import Project</h3>
            <p className="text-xs text-nf-muted leading-relaxed">
              Load a <span className="font-mono">.json</span> session file containing{' '}
              <span className="font-mono">{'{ input }'}</span> or a bare{' '}
              <span className="font-mono">CalculationInput</span> configuration.
            </p>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Import project JSON file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="nf-btn nf-btn-secondary w-full"
            >
              <FileUp className="w-4 h-4" />
              <span>Choose .json File</span>
            </button>
          </div>
        </section>

        {/* Export Results */}
        <section className="nf-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-9 h-9 rounded-nf-md bg-nf-elevated border border-nf-border flex items-center justify-center">
              <Download className="w-4 h-4 text-nf-secondary" />
            </div>
            <h3 className="text-sm font-semibold text-nf-text">Export Results</h3>
            <p className="text-xs text-nf-muted leading-relaxed">
              Download <span className="font-mono">.out</span>,{' '}
              <span className="font-mono">.csv</span>,{' '}
              <span className="font-mono">.json</span>,{' '}
              <span className="font-mono">.in</span>, or copy LaTeX summary tables.
            </p>
          </div>

          <div className="space-y-3">
            {!output && (
              <div className="nf-alert nf-alert-info text-xs">
                <Info className="w-4 h-4 text-nf-primary shrink-0 mt-0.5" />
                <span>No calculation output yet. Run a calculation first to export results.</span>
              </div>
            )}
            <button
              type="button"
              onClick={onOpenExport}
              disabled={!output}
              className="nf-btn nf-btn-primary w-full"
            >
              <Download className="w-4 h-4" />
              <span>Open Export Modal</span>
            </button>
          </div>
        </section>

        {/* Save Session */}
        <section className="nf-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="w-9 h-9 rounded-nf-md bg-nf-elevated border border-nf-border flex items-center justify-center">
              <Save className="w-4 h-4 text-nf-success" />
            </div>
            <h3 className="text-sm font-semibold text-nf-text">Save Session</h3>
            <p className="text-xs text-nf-muted leading-relaxed">
              Download a timestamped <span className="font-mono">nucleofold-session-&lt;date&gt;.json</span> snapshot with current inputs and outputs.
            </p>
          </div>

          <button
            type="button"
            onClick={onSaveSession}
            className="nf-btn nf-btn-secondary w-full"
          >
            <Save className="w-4 h-4" />
            <span>Save Session</span>
          </button>
        </section>
      </div>
    </div>
  );
};
