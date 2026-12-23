import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';

/** The label and the round arrow inside every main button. */
export function Go({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return <><span className="go-text">{children}</span><span className="go-dot" aria-hidden>{icon ?? <ArrowUpRight size={18} />}</span></>;
}

/** Decorative bars that differ for every text. */
export function Barcode({ text }: { text: string }) {
  let x = 0, d = '';
  for (const c of text.padEnd(14, text || 'x').slice(0, 26)) {
    const n = c.codePointAt(0)!;
    for (let i = 0; i < 3; i++) {
      const bar = 1 + ((n >> (i * 2)) & 3) * 0.8;
      d += `M${x.toFixed(1)} 0h${bar.toFixed(1)}v40h-${bar.toFixed(1)}z`;
      x += bar + 1.2 + ((n >> i) & 1);
    }
  }
  return <svg className="barcode" viewBox={`0 0 ${x.toFixed(1)} 40`} preserveAspectRatio="none" aria-hidden><path d={d} fill="currentColor" /></svg>;
}
