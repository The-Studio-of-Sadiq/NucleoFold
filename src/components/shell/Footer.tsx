import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-nf-border bg-nf-surface py-5 px-4 text-center shrink-0">
      <div className="max-w-7xl mx-auto space-y-1.5">
        <div className="text-[11px] tracking-[0.2em] uppercase text-nf-muted font-medium">
          THE STUDIO OF SADIQ &bull; OPEN SCIENTIFIC SOFTWARE ECOSYSTEM
        </div>
        <div className="text-xs text-nf-muted">
          Powered by DFMSPH22 &mdash; original C code by I.I. Gontchar, M.V. Chushnyakova, N.A. Khmyrova
        </div>
      </div>
    </footer>
  );
};
