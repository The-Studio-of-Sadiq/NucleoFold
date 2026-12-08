import React, { useEffect, useId, useRef, useState } from 'react';
import { Atom, X } from 'lucide-react';

export type ElementCategory =
  | 'alkali'
  | 'alkaline'
  | 'transition'
  | 'post-transition'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble'
  | 'lanthanide'
  | 'actinide';

export interface PeriodicElement {
  Z: number;
  symbol: string;
  name: string;
  A: number;        /* Most abundant stable isotope (or longest-lived for unstable) */
  row: number;      /* 1..7 for main grid, 9 for lanthanides, 10 for actinides */
  col: number;      /* 1..18 */
  category: ElementCategory;
}

export interface SelectedElementPayload {
  Z: number;
  symbol: string;
  name: string;
  A: number;
}

export interface PeriodicTablePickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (el: SelectedElementPayload) => void;
  accent: 'cyan' | 'purple';
  title: string;
  selectedZ?: number;
}

/* Complete periodic table (Z = 1..118) with standard 18-column placement */
export const PERIODIC_ELEMENTS: PeriodicElement[] = [
  /* Period 1 */
  { Z: 1, symbol: 'H', name: 'Hydrogen', A: 1, row: 1, col: 1, category: 'nonmetal' },
  { Z: 2, symbol: 'He', name: 'Helium', A: 4, row: 1, col: 18, category: 'noble' },

  /* Period 2 */
  { Z: 3, symbol: 'Li', name: 'Lithium', A: 7, row: 2, col: 1, category: 'alkali' },
  { Z: 4, symbol: 'Be', name: 'Beryllium', A: 9, row: 2, col: 2, category: 'alkaline' },
  { Z: 5, symbol: 'B', name: 'Boron', A: 11, row: 2, col: 13, category: 'metalloid' },
  { Z: 6, symbol: 'C', name: 'Carbon', A: 12, row: 2, col: 14, category: 'nonmetal' },
  { Z: 7, symbol: 'N', name: 'Nitrogen', A: 14, row: 2, col: 15, category: 'nonmetal' },
  { Z: 8, symbol: 'O', name: 'Oxygen', A: 16, row: 2, col: 16, category: 'nonmetal' },
  { Z: 9, symbol: 'F', name: 'Fluorine', A: 19, row: 2, col: 17, category: 'halogen' },
  { Z: 10, symbol: 'Ne', name: 'Neon', A: 20, row: 2, col: 18, category: 'noble' },

  /* Period 3 */
  { Z: 11, symbol: 'Na', name: 'Sodium', A: 23, row: 3, col: 1, category: 'alkali' },
  { Z: 12, symbol: 'Mg', name: 'Magnesium', A: 24, row: 3, col: 2, category: 'alkaline' },
  { Z: 13, symbol: 'Al', name: 'Aluminum', A: 27, row: 3, col: 13, category: 'post-transition' },
  { Z: 14, symbol: 'Si', name: 'Silicon', A: 28, row: 3, col: 14, category: 'metalloid' },
  { Z: 15, symbol: 'P', name: 'Phosphorus', A: 31, row: 3, col: 15, category: 'nonmetal' },
  { Z: 16, symbol: 'S', name: 'Sulfur', A: 32, row: 3, col: 16, category: 'nonmetal' },
  { Z: 17, symbol: 'Cl', name: 'Chlorine', A: 35, row: 3, col: 17, category: 'halogen' },
  { Z: 18, symbol: 'Ar', name: 'Argon', A: 40, row: 3, col: 18, category: 'noble' },

  /* Period 4 */
  { Z: 19, symbol: 'K', name: 'Potassium', A: 39, row: 4, col: 1, category: 'alkali' },
  { Z: 20, symbol: 'Ca', name: 'Calcium', A: 40, row: 4, col: 2, category: 'alkaline' },
  { Z: 21, symbol: 'Sc', name: 'Scandium', A: 45, row: 4, col: 3, category: 'transition' },
  { Z: 22, symbol: 'Ti', name: 'Titanium', A: 48, row: 4, col: 4, category: 'transition' },
  { Z: 23, symbol: 'V', name: 'Vanadium', A: 51, row: 4, col: 5, category: 'transition' },
  { Z: 24, symbol: 'Cr', name: 'Chromium', A: 52, row: 4, col: 6, category: 'transition' },
  { Z: 25, symbol: 'Mn', name: 'Manganese', A: 55, row: 4, col: 7, category: 'transition' },
  { Z: 26, symbol: 'Fe', name: 'Iron', A: 56, row: 4, col: 8, category: 'transition' },
  { Z: 27, symbol: 'Co', name: 'Cobalt', A: 59, row: 4, col: 9, category: 'transition' },
  { Z: 28, symbol: 'Ni', name: 'Nickel', A: 58, row: 4, col: 10, category: 'transition' },
  { Z: 29, symbol: 'Cu', name: 'Copper', A: 63, row: 4, col: 11, category: 'transition' },
  { Z: 30, symbol: 'Zn', name: 'Zinc', A: 64, row: 4, col: 12, category: 'transition' },
  { Z: 31, symbol: 'Ga', name: 'Gallium', A: 69, row: 4, col: 13, category: 'post-transition' },
  { Z: 32, symbol: 'Ge', name: 'Germanium', A: 74, row: 4, col: 14, category: 'metalloid' },
  { Z: 33, symbol: 'As', name: 'Arsenic', A: 75, row: 4, col: 15, category: 'metalloid' },
  { Z: 34, symbol: 'Se', name: 'Selenium', A: 80, row: 4, col: 16, category: 'nonmetal' },
  { Z: 35, symbol: 'Br', name: 'Bromine', A: 79, row: 4, col: 17, category: 'halogen' },
  { Z: 36, symbol: 'Kr', name: 'Krypton', A: 84, row: 4, col: 18, category: 'noble' },

  /* Period 5 */
  { Z: 37, symbol: 'Rb', name: 'Rubidium', A: 85, row: 5, col: 1, category: 'alkali' },
  { Z: 38, symbol: 'Sr', name: 'Strontium', A: 88, row: 5, col: 2, category: 'alkaline' },
  { Z: 39, symbol: 'Y', name: 'Yttrium', A: 89, row: 5, col: 3, category: 'transition' },
  { Z: 40, symbol: 'Zr', name: 'Zirconium', A: 90, row: 5, col: 4, category: 'transition' },
  { Z: 41, symbol: 'Nb', name: 'Niobium', A: 93, row: 5, col: 5, category: 'transition' },
  { Z: 42, symbol: 'Mo', name: 'Molybdenum', A: 98, row: 5, col: 6, category: 'transition' },
  { Z: 43, symbol: 'Tc', name: 'Technetium', A: 98, row: 5, col: 7, category: 'transition' },
  { Z: 44, symbol: 'Ru', name: 'Ruthenium', A: 102, row: 5, col: 8, category: 'transition' },
  { Z: 45, symbol: 'Rh', name: 'Rhodium', A: 103, row: 5, col: 9, category: 'transition' },
  { Z: 46, symbol: 'Pd', name: 'Palladium', A: 106, row: 5, col: 10, category: 'transition' },
  { Z: 47, symbol: 'Ag', name: 'Silver', A: 107, row: 5, col: 11, category: 'transition' },
  { Z: 48, symbol: 'Cd', name: 'Cadmium', A: 114, row: 5, col: 12, category: 'transition' },
  { Z: 49, symbol: 'In', name: 'Indium', A: 115, row: 5, col: 13, category: 'post-transition' },
  { Z: 50, symbol: 'Sn', name: 'Tin', A: 120, row: 5, col: 14, category: 'post-transition' },
  { Z: 51, symbol: 'Sb', name: 'Antimony', A: 121, row: 5, col: 15, category: 'metalloid' },
  { Z: 52, symbol: 'Te', name: 'Tellurium', A: 130, row: 5, col: 16, category: 'metalloid' },
  { Z: 53, symbol: 'I', name: 'Iodine', A: 127, row: 5, col: 17, category: 'halogen' },
  { Z: 54, symbol: 'Xe', name: 'Xenon', A: 132, row: 5, col: 18, category: 'noble' },

  /* Period 6 (col 3 holds 57-71 lanthanide marker) */
  { Z: 55, symbol: 'Cs', name: 'Cesium', A: 133, row: 6, col: 1, category: 'alkali' },
  { Z: 56, symbol: 'Ba', name: 'Barium', A: 138, row: 6, col: 2, category: 'alkaline' },
  { Z: 72, symbol: 'Hf', name: 'Hafnium', A: 180, row: 6, col: 4, category: 'transition' },
  { Z: 73, symbol: 'Ta', name: 'Tantalum', A: 181, row: 6, col: 5, category: 'transition' },
  { Z: 74, symbol: 'W', name: 'Tungsten', A: 184, row: 6, col: 6, category: 'transition' },
  { Z: 75, symbol: 'Re', name: 'Rhenium', A: 187, row: 6, col: 7, category: 'transition' },
  { Z: 76, symbol: 'Os', name: 'Osmium', A: 192, row: 6, col: 8, category: 'transition' },
  { Z: 77, symbol: 'Ir', name: 'Iridium', A: 193, row: 6, col: 9, category: 'transition' },
  { Z: 78, symbol: 'Pt', name: 'Platinum', A: 195, row: 6, col: 10, category: 'transition' },
  { Z: 79, symbol: 'Au', name: 'Gold', A: 197, row: 6, col: 11, category: 'transition' },
  { Z: 80, symbol: 'Hg', name: 'Mercury', A: 202, row: 6, col: 12, category: 'transition' },
  { Z: 81, symbol: 'Tl', name: 'Thallium', A: 205, row: 6, col: 13, category: 'post-transition' },
  { Z: 82, symbol: 'Pb', name: 'Lead', A: 208, row: 6, col: 14, category: 'post-transition' },
  { Z: 83, symbol: 'Bi', name: 'Bismuth', A: 209, row: 6, col: 15, category: 'post-transition' },
  { Z: 84, symbol: 'Po', name: 'Polonium', A: 209, row: 6, col: 16, category: 'post-transition' },
  { Z: 85, symbol: 'At', name: 'Astatine', A: 210, row: 6, col: 17, category: 'halogen' },
  { Z: 86, symbol: 'Rn', name: 'Radon', A: 222, row: 6, col: 18, category: 'noble' },

  /* Period 7 (col 3 holds 89-103 actinide marker) */
  { Z: 87, symbol: 'Fr', name: 'Francium', A: 223, row: 7, col: 1, category: 'alkali' },
  { Z: 88, symbol: 'Ra', name: 'Radium', A: 226, row: 7, col: 2, category: 'alkaline' },
  { Z: 104, symbol: 'Rf', name: 'Rutherfordium', A: 267, row: 7, col: 4, category: 'transition' },
  { Z: 105, symbol: 'Db', name: 'Dubnium', A: 268, row: 7, col: 5, category: 'transition' },
  { Z: 106, symbol: 'Sg', name: 'Seaborgium', A: 269, row: 7, col: 6, category: 'transition' },
  { Z: 107, symbol: 'Bh', name: 'Bohrium', A: 270, row: 7, col: 7, category: 'transition' },
  { Z: 108, symbol: 'Hs', name: 'Hassium', A: 277, row: 7, col: 8, category: 'transition' },
  { Z: 109, symbol: 'Mt', name: 'Meitnerium', A: 278, row: 7, col: 9, category: 'transition' },
  { Z: 110, symbol: 'Ds', name: 'Darmstadtium', A: 281, row: 7, col: 10, category: 'transition' },
  { Z: 111, symbol: 'Rg', name: 'Roentgenium', A: 282, row: 7, col: 11, category: 'transition' },
  { Z: 112, symbol: 'Cn', name: 'Copernicium', A: 285, row: 7, col: 12, category: 'transition' },
  { Z: 113, symbol: 'Nh', name: 'Nihonium', A: 286, row: 7, col: 13, category: 'post-transition' },
  { Z: 114, symbol: 'Fl', name: 'Flerovium', A: 289, row: 7, col: 14, category: 'post-transition' },
  { Z: 115, symbol: 'Mc', name: 'Moscovium', A: 290, row: 7, col: 15, category: 'post-transition' },
  { Z: 116, symbol: 'Lv', name: 'Livermorium', A: 293, row: 7, col: 16, category: 'post-transition' },
  { Z: 117, symbol: 'Ts', name: 'Tennessine', A: 294, row: 7, col: 17, category: 'halogen' },
  { Z: 118, symbol: 'Og', name: 'Oganesson', A: 294, row: 7, col: 18, category: 'noble' },

  /* Lanthanides (Row 9, cols 4..18) */
  { Z: 57, symbol: 'La', name: 'Lanthanum', A: 139, row: 9, col: 4, category: 'lanthanide' },
  { Z: 58, symbol: 'Ce', name: 'Cerium', A: 140, row: 9, col: 5, category: 'lanthanide' },
  { Z: 59, symbol: 'Pr', name: 'Praseodymium', A: 141, row: 9, col: 6, category: 'lanthanide' },
  { Z: 60, symbol: 'Nd', name: 'Neodymium', A: 142, row: 9, col: 7, category: 'lanthanide' },
  { Z: 61, symbol: 'Pm', name: 'Promethium', A: 145, row: 9, col: 8, category: 'lanthanide' },
  { Z: 62, symbol: 'Sm', name: 'Samarium', A: 152, row: 9, col: 9, category: 'lanthanide' },
  { Z: 63, symbol: 'Eu', name: 'Europium', A: 153, row: 9, col: 10, category: 'lanthanide' },
  { Z: 64, symbol: 'Gd', name: 'Gadolinium', A: 158, row: 9, col: 11, category: 'lanthanide' },
  { Z: 65, symbol: 'Tb', name: 'Terbium', A: 159, row: 9, col: 12, category: 'lanthanide' },
  { Z: 66, symbol: 'Dy', name: 'Dysprosium', A: 164, row: 9, col: 13, category: 'lanthanide' },
  { Z: 67, symbol: 'Ho', name: 'Holmium', A: 165, row: 9, col: 14, category: 'lanthanide' },
  { Z: 68, symbol: 'Er', name: 'Erbium', A: 166, row: 9, col: 15, category: 'lanthanide' },
  { Z: 69, symbol: 'Tm', name: 'Thulium', A: 169, row: 9, col: 16, category: 'lanthanide' },
  { Z: 70, symbol: 'Yb', name: 'Ytterbium', A: 174, row: 9, col: 17, category: 'lanthanide' },
  { Z: 71, symbol: 'Lu', name: 'Lutetium', A: 175, row: 9, col: 18, category: 'lanthanide' },

  /* Actinides (Row 10, cols 4..18) */
  { Z: 89, symbol: 'Ac', name: 'Actinium', A: 227, row: 10, col: 4, category: 'actinide' },
  { Z: 90, symbol: 'Th', name: 'Thorium', A: 232, row: 10, col: 5, category: 'actinide' },
  { Z: 91, symbol: 'Pa', name: 'Protactinium', A: 231, row: 10, col: 6, category: 'actinide' },
  { Z: 92, symbol: 'U', name: 'Uranium', A: 238, row: 10, col: 7, category: 'actinide' },
  { Z: 93, symbol: 'Np', name: 'Neptunium', A: 237, row: 10, col: 8, category: 'actinide' },
  { Z: 94, symbol: 'Pu', name: 'Plutonium', A: 244, row: 10, col: 9, category: 'actinide' },
  { Z: 95, symbol: 'Am', name: 'Americium', A: 243, row: 10, col: 10, category: 'actinide' },
  { Z: 96, symbol: 'Cm', name: 'Curium', A: 247, row: 10, col: 11, category: 'actinide' },
  { Z: 97, symbol: 'Bk', name: 'Berkelium', A: 247, row: 10, col: 12, category: 'actinide' },
  { Z: 98, symbol: 'Cf', name: 'Californium', A: 251, row: 10, col: 13, category: 'actinide' },
  { Z: 99, symbol: 'Es', name: 'Einsteinium', A: 252, row: 10, col: 14, category: 'actinide' },
  { Z: 100, symbol: 'Fm', name: 'Fermium', A: 257, row: 10, col: 15, category: 'actinide' },
  { Z: 101, symbol: 'Md', name: 'Mendelevium', A: 258, row: 10, col: 16, category: 'actinide' },
  { Z: 102, symbol: 'No', name: 'Nobelium', A: 259, row: 10, col: 17, category: 'actinide' },
  { Z: 103, symbol: 'Lr', name: 'Lawrencium', A: 266, row: 10, col: 18, category: 'actinide' },
];

const CATEGORY_BORDER_CLASSES: Record<ElementCategory, string> = {
  'alkali': 'border-rose-500/40 bg-rose-950/20',
  'alkaline': 'border-amber-500/40 bg-amber-950/20',
  'transition': 'border-sky-500/35 bg-sky-950/15',
  'post-transition': 'border-teal-500/35 bg-teal-950/15',
  'metalloid': 'border-emerald-500/40 bg-emerald-950/20',
  'nonmetal': 'border-indigo-400/40 bg-indigo-950/20',
  'halogen': 'border-yellow-500/40 bg-yellow-950/20',
  'noble': 'border-violet-400/40 bg-violet-950/20',
  'lanthanide': 'border-pink-500/35 bg-pink-950/15',
  'actinide': 'border-orange-500/35 bg-orange-950/15',
};

export const PeriodicTablePicker: React.FC<PeriodicTablePickerProps> = ({
  isOpen,
  onClose,
  onSelect,
  accent,
  title,
  selectedZ,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [hoveredEl, setHoveredEl] = useState<PeriodicElement | null>(null);

  /* Sync React isOpen state with native top-layer modal dialog */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
        const selectedBtn = dialog.querySelector<HTMLButtonElement>('button[data-selected="true"]');
        selectedBtn?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  /* Fallback light-dismiss for browsers without native closedby="any" */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const isCyan = accent === 'cyan';
  const accentText = isCyan ? 'text-cyan-400' : 'text-purple-400';
  const accentSelected = isCyan
    ? 'border-cyan-400 bg-cyan-500/20 ring-1 ring-cyan-400 '
    : 'border-purple-400 bg-purple-500/20 ring-1 ring-purple-400 ';
  const accentHover = isCyan
    ? 'hover:border-cyan-400/80 hover:bg-cyan-500/10'
    : 'hover:border-purple-400/80 hover:bg-purple-500/10';

  const currentEl = PERIODIC_ELEMENTS.find(el => el.Z === selectedZ) ?? null;
  const previewEl = hoveredEl ?? currentEl;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(1000px,calc(100vw-1.5rem))] max-h-[90dvh] rounded-xl border border-gray-800 bg-nf-surface p-0 text-gray-200 shadow-2xl overflow-hidden overscroll-contain open:flex open:flex-col backdrop:bg-black/75 backdrop:backdrop-blur-xs backdrop:overflow-hidden backdrop:overscroll-contain"
    >
      {/* Modal Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 bg-nf-bg px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Atom className={`w-4 h-4 shrink-0 ${accentText}`} />
          <h1
            id={titleId}
            className={`text-xs font-bold font-mono uppercase tracking-wider truncate ${accentText}`}
          >
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-3 ml-auto">
          {previewEl ? (
            <span className="text-[11px] font-mono text-gray-300 bg-gray-900 border border-gray-800 rounded px-2 py-0.5 whitespace-nowrap">
              <span className={`font-bold ${accentText}`}>
                {previewEl.A}{previewEl.symbol}
              </span>
              <span className="text-gray-500"> · {previewEl.name} (Z={previewEl.Z}, A={previewEl.A})</span>
            </span>
          ) : (
            <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-wider text-gray-500">
              Select element to load default Z &amp; A
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close periodic table"
            className="rounded p-1 text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable 18-Column Periodic Table */}
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto p-3 sm:p-4 overscroll-contain">
        <div className="min-w-[780px] grid grid-cols-18 gap-1">
          {PERIODIC_ELEMENTS.map(el => {
            const isSelected = el.Z === selectedZ;
            return (
              <button
                key={el.Z}
                type="button"
                data-selected={isSelected ? 'true' : undefined}
                onClick={() => {
                  onSelect({ Z: el.Z, symbol: el.symbol, name: el.name, A: el.A });
                  onClose();
                }}
                onMouseEnter={() => setHoveredEl(el)}
                onMouseLeave={() => setHoveredEl(null)}
                onFocus={() => setHoveredEl(el)}
                title={`${el.name} (${el.symbol}) — Z=${el.Z}, Default A=${el.A}`}
                style={{ gridRow: el.row, gridColumn: el.col }}
                className={`flex flex-col items-center justify-center rounded border px-0.5 py-1 text-center transition-colors cursor-pointer ${
                  isSelected
                    ? accentSelected
                    : `${CATEGORY_BORDER_CLASSES[el.category]} ${accentHover}`
                }`}
              >
                <span className="text-[9px] leading-none font-mono text-gray-400">
                  {el.Z}
                </span>
                <span
                  className={`text-xs leading-tight font-bold font-mono ${
                    isSelected ? accentText : 'text-gray-100'
                  }`}
                >
                  {el.symbol}
                </span>
              </button>
            );
          })}

          {/* Group 3 placeholders for Lanthanides & Actinides */}
          <div
            style={{ gridRow: 6, gridColumn: 3 }}
            className="flex flex-col items-center justify-center rounded border border-dashed border-pink-500/40 bg-pink-950/10 px-0.5 py-1 text-center select-none"
            title="Lanthanides (Z = 57–71)"
          >
            <span className="text-[8px] leading-tight font-mono text-pink-300/80">57–71</span>
            <span className="text-[9px] leading-tight font-mono uppercase text-pink-300/60">Ln</span>
          </div>

          <div
            style={{ gridRow: 7, gridColumn: 3 }}
            className="flex flex-col items-center justify-center rounded border border-dashed border-orange-500/40 bg-orange-950/10 px-0.5 py-1 text-center select-none"
            title="Actinides (Z = 89–103)"
          >
            <span className="text-[8px] leading-tight font-mono text-orange-300/80">89–103</span>
            <span className="text-[9px] leading-tight font-mono uppercase text-orange-300/60">An</span>
          </div>

          {/* Spacer row between main table and f-block rows */}
          <div style={{ gridRow: 8, gridColumn: '1 / 19' }} className="h-2" aria-hidden="true" />

          {/* Row labels for Lanthanides and Actinides */}
          <div
            style={{ gridRow: 9, gridColumn: '1 / 4' }}
            className="flex items-center justify-end pr-2 text-[9px] font-mono uppercase tracking-wider text-pink-300/80 select-none"
          >
            Lanthanides
          </div>
          <div
            style={{ gridRow: 10, gridColumn: '1 / 4' }}
            className="flex items-center justify-end pr-2 text-[9px] font-mono uppercase tracking-wider text-orange-300/80 select-none"
          >
            Actinides
          </div>
        </div>
      </div>

      {/* Footer hint */}
      <div className="flex items-center justify-between gap-2 border-t border-gray-800 bg-nf-bg px-4 py-2 text-[10px] font-mono text-gray-500">
        <span>Click an element to fill Name, Z, A (and c, a for 2pF/3pF densities).</span>
        <span className="hidden sm:inline">Esc or click outside to close</span>
      </div>
    </dialog>
  );
};
