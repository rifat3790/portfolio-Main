import type { CSSProperties } from 'react';
import { fitWide } from '@/lib/wide';

interface Props {
  as?: 'h1' | 'h2' | 'p' | 'span';
  text: string;
  /** Most lines on a wide screen and on a phone. */
  lines?: [number, number];
  /** Smallest width of the block in em on a wide screen and on a phone: larger means smaller text. */
  em?: [number, number];
  /** Draws every letter on its own so the letters react to the pointer. */
  live?: boolean;
  className?: string;
}

const guess = (n: number, small: boolean) => (n <= (small ? 8 : 10) ? 1 : n <= (small ? 17 : 26) ? 2 : 3);

/** A headline whose lines are stretched to the same width. */
export default function Wide({ as: Tag = 'h2', text, lines, em = [5.4, 3.4], live, className = '' }: Props) {
  const [desk, phone] = [0, 1].map((i) => fitWide(text, lines?.[i] ?? guess(text.length, i === 1), em[i]));
  return (
    <Tag className={`wide ${className}`} data-in>
      <span className="sr">{text}</span>
      {[desk, phone].map((fit, i) => (
        <span key={i} aria-hidden className={`wide-set ${i ? 'on-phone' : 'on-desk'}`} style={{ '--em': fit.em.toFixed(3) } as CSSProperties}>
          {fit.lines.map((line, n) => {
            const w = 50 + line.t * 100;
            const style = { '--w': w.toFixed(1), '--n': n } as CSSProperties;
            if (!live) return <span key={n} className="wide-line" style={style}><span>{line.text}</span></span>;
            let x = 0;
            return (
              <span key={n} className="wide-line live" style={style} data-t={line.t.toFixed(4)} data-l={line.letters.map((l) => l.join()).join(' ')}>
                {[...line.text].map((c, j) => {
                  const at = x;
                  x += (line.letters[j][0] + line.t * (line.letters[j][1] - line.letters[j][0])) / 1000;
                  return <b key={j} style={{ transform: `translateX(${at.toFixed(3)}em)`, '--i': j } as CSSProperties}><i>{c}</i></b>;
                })}
              </span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}
