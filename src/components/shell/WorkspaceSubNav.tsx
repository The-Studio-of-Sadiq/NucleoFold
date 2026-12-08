import React from 'react';

interface SubNavTab {
  id: string;
  label: string;
}

const SUB_NAV_TABS: SubNavTab[] = [
  { id: 'calculator', label: 'Parameters' },
  { id: 'density', label: 'Nuclei' },
  { id: 'code', label: 'Interactions' },
  { id: 'barrier', label: 'Results' },
  { id: 'project', label: 'Projects' },
];

export const WORKSPACE_SUBNAV_VIEWS = new Set(SUB_NAV_TABS.map((t) => t.id));

interface WorkspaceSubNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const WorkspaceSubNav: React.FC<WorkspaceSubNavProps> = ({
  activeTab,
  setActiveTab,
}) => {
  return (
    <div className="w-full overflow-x-auto scrollbar-none pb-1">
      <div
        role="tablist"
        aria-label="Workspace sections"
        className="inline-flex items-center gap-1 p-1 bg-nf-surface border border-nf-border rounded-nf-lg min-w-max"
      >
        {SUB_NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-nf-md text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-nf-primary text-nf-on-primary font-semibold shadow-nf-sm'
                  : 'text-nf-muted hover:text-nf-text hover:bg-nf-elevated'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
