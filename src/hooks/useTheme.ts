/*
 * NucleoFold theme: dark (default) or light, stored in localStorage('nf-theme') and applied as
 * <html data-theme="...">. index.html applies the saved value before first paint.
 */
import { useCallback, useEffect, useState } from 'react';

export type ThemeName = 'dark' | 'light';

const readTheme = (): ThemeName =>
  typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

/* Subscribe to <html data-theme> changes, so every component re-renders when the theme flips */
function useThemeAttribute(): ThemeName {
  const [theme, setTheme] = useState<ThemeName>(readTheme);
  useEffect(() => {
    const obs = new MutationObserver(() => setTheme(readTheme()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);
  return theme;
}

export function useTheme(): { theme: ThemeName; setTheme: (t: ThemeName) => void; toggleTheme: () => void } {
  const theme = useThemeAttribute();
  const setTheme = useCallback((t: ThemeName) => {
    document.documentElement.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f5f8fc' : '#101827');
    try { localStorage.setItem('nf-theme', t); } catch { /* private mode */ }
  }, []);
  const toggleTheme = useCallback(() => setTheme(readTheme() === 'light' ? 'dark' : 'light'), [setTheme]);
  return { theme, setTheme, toggleTheme };
}

export interface ChartColors {
  bg: string; surface: string; elevated: string; border: string; text: string; muted: string;
  primary: string; secondary: string; success: string; warning: string; danger: string;
  /* ordered series palette for multi-line charts */
  series: string[];
}

const DARK: ChartColors = {
  bg: '#101827', surface: '#182438', elevated: '#22334a', border: '#304158', text: '#f1f5f9', muted: '#94a3b8',
  primary: '#38bdf8', secondary: '#a78bfa', success: '#34d399', warning: '#fbbf24', danger: '#fb7185',
  series: ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#f472b6', '#2dd4bf', '#fb923c']
};

const LIGHT: ChartColors = {
  bg: '#f5f8fc', surface: '#ffffff', elevated: '#eef3f9', border: '#d7e0ea', text: '#0f172a', muted: '#64748b',
  primary: '#0284c7', secondary: '#7c3aed', success: '#059669', warning: '#d97706', danger: '#e11d48',
  series: ['#0284c7', '#7c3aed', '#059669', '#d97706', '#e11d48', '#db2777', '#0d9488', '#ea580c']
};

/* Concrete hex colours for Recharts / SVG attributes (they cannot resolve CSS variables) */
export function useChartColors(): ChartColors {
  return useThemeAttribute() === 'light' ? LIGHT : DARK;
}
