import React, { useState, useEffect } from 'react';
import { EngineSelectorBar } from './components/EngineSelectorBar';
import { ReactionForm } from './components/ReactionForm';
import { PotentialPlot } from './components/PotentialPlot';
import { DensityPlot } from './components/DensityPlot';
import { BarrierAnalysis } from './components/BarrierAnalysis';
import { ScanPanel } from './components/ScanPanel';
import { CodeViewer } from './components/CodeViewer';
import { TheorySection } from './components/TheorySection';
import { ExportModal } from './components/ExportModal';
import { Header } from './components/shell/Header';
import { Sidebar } from './components/shell/Sidebar';
import { Footer } from './components/shell/Footer';
import {
  WorkspaceSubNav,
  WORKSPACE_SUBNAV_VIEWS,
} from './components/shell/WorkspaceSubNav';
import { OverviewPage } from './components/shell/OverviewPage';
import { ProjectManager } from './components/shell/ProjectManager';
import { SettingsPage } from './components/shell/SettingsPage';
import {
  downloadSessionJson,
  parseImportedProjectJson,
  ProjectStatusMessage,
} from './components/shell/projectSession';
import { runDFMSPHCalculation, PRESET_REACTIONS } from './physics/dfmsphEngine';
import { CalculationInput, CalculationOutput, PresetReaction } from './types/dfmsph';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [presets] = useState<PresetReaction[]>(PRESET_REACTIONS);
  const [input, setInput] = useState<CalculationInput>(PRESET_REACTIONS[0].input);
  const [output, setOutput] = useState<CalculationOutput | null>(null);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [projectStatus, setProjectStatus] = useState<ProjectStatusMessage | null>(null);

  /* Engine Selection: 'ts' (Default JS/TS Engine) or 'c' (Native C Compiler Engine) */
  const [selectedEngine, setSelectedEngine] = useState<'ts' | 'c'>('ts');
  const [cEngineAvailable, setCEngineAvailable] = useState<boolean>(false);

  /* Fetch C Engine Status on mount */
  useEffect(() => {
    fetch('/api/engine-status')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.cEngineAvailable) {
          setCEngineAvailable(true);
          /* Prefer the real DFMSPH22 C code whenever the server can run it */
          setSelectedEngine('c');
        }
      })
      .catch(() => {
        setCEngineAvailable(false);
      });
  }, []);

  /* Run calculation ONLY when user clicks Execute / Compute button */
  const handleCalculate = async () => {
    const t0 = performance.now();
    setIsCalculating(true);
    try {
      if (selectedEngine === 'ts') {
        /* User explicitly selected JS/TS Math Engine */
        try {
          const response = await fetch('/api/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ input, engine: 'ts' })
          });

          if (response.ok) {
            const data = await response.json();
            setOutput(data);
          } else {
            const localResult = runDFMSPHCalculation(input);
            setOutput({
              ...localResult,
              isNativeExecution: false,
              cLogText: '[JS/TS Engine Active] Calculated via client TypeScript simulation engine.'
            });
          }
        } catch {
          const localResult = runDFMSPHCalculation(input);
          setOutput({
            ...localResult,
            isNativeExecution: false,
            cLogText: '[JS/TS Engine Active] Calculated via client TypeScript simulation engine.'
          });
        }
      } else {
        /* User explicitly selected Native C Compiler Engine ('c') */
        const response = await fetch('/api/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input, engine: 'c' })
        });

        if (response.ok) {
          const data = await response.json();
          setOutput(data);
        } else {
          /* Fallback if C compilation/execution fails */
          const localResult = runDFMSPHCalculation(input);
          setOutput({
            ...localResult,
            isNativeExecution: false,
            cLogText: '[C Execution Error] C Engine unavailable on server. Fallback to TypeScript simulation engine.'
          });
        }
      }
    } catch (err) {
      const localResult = runDFMSPHCalculation(input);
      setOutput({
        ...localResult,
        isNativeExecution: false,
        cLogText: '[Fallback] Calculated using client TypeScript simulation engine.'
      });
    } finally {
      const runtimeMs = performance.now() - t0;
      setOutput(prev => (prev ? { ...prev, runtimeMs } : prev));
      setIsCalculating(false);
    }
  };

  const handleSelectPreset = (preset: PresetReaction) => {
    setInput(preset.input);
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const importedInput = parseImportedProjectJson(text);
      setInput(importedInput);
      setProjectStatus({
        type: 'success',
        text: `Imported ${importedInput.proj.name} + ${importedInput.targ.name} from ${file.name}.`,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to parse project JSON file.';
      setProjectStatus({
        type: 'danger',
        text: message,
      });
    }
  };

  const handleSaveSession = () => {
    const filename = downloadSessionJson(input, output);
    setProjectStatus({
      type: 'success',
      text: `Saved session to ${filename}.`,
    });
  };

  const showEngineBar =
    activeTab === 'calculator' ||
    activeTab === 'density' ||
    activeTab === 'barrier';

  return (
    <div className="min-h-screen bg-nf-bg text-nf-text flex flex-col font-sans w-full max-w-full overflow-x-clip">
      {/* Top Sticky Header */}
      <Header
        cEngineAvailable={cEngineAvailable}
        presets={presets}
        onSelectPreset={handleSelectPreset}
        onOpenMobileMenu={() => setMobileSidebarOpen(true)}
        onLogoClick={() => setActiveTab('overview')}
      />

      {/* Shell Body: Left Sidebar + Main Content Column */}
      <div className="flex-1 flex min-w-0 w-full">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 max-w-7xl w-full min-w-0 mx-auto p-4 sm:p-6 space-y-6">
            {/* Horizontal Workspace Sub-Nav */}
            {WORKSPACE_SUBNAV_VIEWS.has(activeTab) && (
              <WorkspaceSubNav activeTab={activeTab} setActiveTab={setActiveTab} />
            )}

            {/* Engine Choice & Status Bar above Calculator / Density / Barrier */}
            {showEngineBar && (
              <EngineSelectorBar
                selectedEngine={selectedEngine}
                setSelectedEngine={setSelectedEngine}
                cEngineAvailable={cEngineAvailable}
                output={output}
                isCalculating={isCalculating}
              />
            )}

            {/* Overview Landing View */}
            {activeTab === 'overview' && (
              <OverviewPage
                onNavigate={setActiveTab}
                input={input}
                output={output}
                onImportFile={handleImportFile}
                onOpenExport={() => setIsExportOpen(true)}
                onSaveSession={handleSaveSession}
                projectStatus={projectStatus}
              />
            )}

            {/* New Calculation: Potential V(R) */}
            {activeTab === 'calculator' && (
              <div className="space-y-6">
                <ReactionForm
                  input={input}
                  setInput={setInput}
                  onCalculate={handleCalculate}
                  isCalculating={isCalculating}
                  presets={presets}
                  onSelectPreset={handleSelectPreset}
                  selectedEngine={selectedEngine}
                />
                <PotentialPlot output={output} />
              </div>
            )}

            {/* Nuclei Library: Density Profiles rho(r) */}
            {activeTab === 'density' && (
              <div className="space-y-6">
                <ReactionForm
                  input={input}
                  setInput={setInput}
                  onCalculate={handleCalculate}
                  isCalculating={isCalculating}
                  presets={presets}
                  onSelectPreset={handleSelectPreset}
                  selectedEngine={selectedEngine}
                />
                <DensityPlot output={output} />
              </div>
            )}

            {/* Model Configuration: C Code Viewer & CLI */}
            {activeTab === 'code' && (
              <div className="space-y-6">
                <CodeViewer output={output} />
              </div>
            )}

            {/* Results Explorer: Coulomb Barrier & Fusion Penetrability */}
            {activeTab === 'barrier' && (
              <div className="space-y-6">
                <BarrierAnalysis output={output} />
              </div>
            )}

            {/* Comparison: Batch Scans */}
            {activeTab === 'scan' && (
              <div className="space-y-6">
                <ScanPanel input={input} cEngineAvailable={cEngineAvailable} />
              </div>
            )}

            {/* Project Manager */}
            {activeTab === 'project' && (
              <ProjectManager
                input={input}
                output={output}
                onImportFile={handleImportFile}
                onOpenExport={() => setIsExportOpen(true)}
                onSaveSession={handleSaveSession}
                projectStatus={projectStatus}
              />
            )}

            {/* Settings */}
            {activeTab === 'settings' && (
              <SettingsPage
                selectedEngine={selectedEngine}
                setSelectedEngine={setSelectedEngine}
                cEngineAvailable={cEngineAvailable}
                output={output}
                isCalculating={isCalculating}
              />
            )}

            {/* Help & Support: Theory & Math Framework */}
            {activeTab === 'theory' && (
              <div className="space-y-6">
                <TheorySection />
              </div>
            )}
          </main>

          <Footer />
        </div>
      </div>

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        output={output}
      />
    </div>
  );
}
