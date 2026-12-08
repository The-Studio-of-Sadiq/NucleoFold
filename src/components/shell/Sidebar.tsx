import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  Calculator,
  Database,
  SlidersHorizontal,
  BarChart3,
  GitCompare,
  FolderKanban,
  Settings,
  HelpCircle,
  X,
} from 'lucide-react';

export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_ITEMS: SidebarItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calculator', label: 'New Calculation', icon: Calculator },
  { id: 'density', label: 'Nuclei Library', icon: Database },
  { id: 'code', label: 'Model Configuration', icon: SlidersHorizontal },
  { id: 'barrier', label: 'Results Explorer', icon: BarChart3 },
  { id: 'scan', label: 'Comparison', icon: GitCompare },
  { id: 'project', label: 'Project Manager', icon: FolderKanban },
];

const BOTTOM_ITEMS: SidebarItem[] = [
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'theory', label: 'Help & Support', icon: HelpCircle },
];

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  mobileOpen,
  onCloseMobile,
}) => {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (id: string) => {
    setActiveTab(id);
    onCloseMobile();
  };

  const renderNavItems = (items: SidebarItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      const isActive = activeTab === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => handleSelect(item.id)}
          aria-current={isActive ? 'page' : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-nf-md text-sm font-medium border-l-[3px] text-left cursor-pointer ${
            isActive
              ? 'bg-nf-primary/12 text-nf-primary border-nf-primary font-semibold'
              : 'border-transparent text-nf-muted hover:text-nf-text hover:bg-nf-elevated/70'
          }`}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </button>
      );
    });

  const navContent = (
    <div className="flex flex-col justify-between h-full py-4 px-3">
      <div className="space-y-1">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-nf-muted">
          Workbench
        </div>
        <nav aria-label="Primary navigation" className="space-y-1">
          {renderNavItems(PRIMARY_ITEMS)}
        </nav>
      </div>

      <div className="pt-4 mt-4 border-t border-nf-border space-y-1">
        <nav aria-label="Secondary navigation" className="space-y-1">
          {renderNavItems(BOTTOM_ITEMS)}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[248px] lg:shrink-0 bg-nf-surface border-r border-nf-border lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] overflow-y-auto">
        {navContent}
      </aside>

      {/* Mobile Slide-in Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          onClick={onCloseMobile}
        />
        <aside
          className={`fixed inset-y-0 left-0 w-[248px] max-w-[82vw] bg-nf-surface border-r border-nf-border shadow-nf-lg flex flex-col transition-transform duration-200 ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-16 px-4 flex items-center justify-between border-b border-nf-border shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src="/pwa-icon.svg" alt="NucleoFold" className="w-7 h-7 shrink-0" />
              <span className="font-bold text-nf-text truncate">NucleoFold</span>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="nf-icon-btn !w-8 !h-8"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">{navContent}</div>
        </aside>
      </div>
    </>
  );
};
