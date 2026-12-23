'use client';

import { createContext, useContext, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';
import { api, useFeedback } from '../ui';
import type { Field, Values } from '../config';
import { cap, type Loan, type Month, type Tone } from './lib';

/* ---------- What every tab gets ---------- */

/** A form opened over the page. `fields` may change with what is typed. */
export interface FormSpec {
  title: string; action: string; values: Values; note?: ReactNode;
  fields: (v: Values) => Field[];
  save: (v: Values) => Promise<boolean>;
}
export interface WalletState {
  months: Month[];
  month: Month;
  openMonth: (id: string, tab?: string) => void;
  /** Saves part of the open month: shown at once, put back if the server refuses. */
  update: (patch: Partial<Month>, done: string, target?: Month) => Promise<boolean>;
  /** Changes a loan in every month it was carried into, or deletes it there. */
  loan: (old: Loan, change: Partial<Loan> | null, done: string) => Promise<boolean>;
  form: (spec: FormSpec) => void;
  reload: () => Promise<void>;
  money: (n: number, symbol?: string) => string;
  tab: (id: string) => void;
}
export const WalletContext = createContext<WalletState | null>(null);
export const useWallet = () => useContext(WalletContext)!;

/** Runs a slow request with a busy flag. */
export function useSend(toast: (m: string, t?: 'success' | 'error' | 'info') => void) {
  const [busy, setBusy] = useState('');
  const send = async (key: string, path: string, body: object, done: string) => {
    setBusy(key);
    try {
      const res = await api<{ success?: boolean; error?: string }>(`wallet/${path}`, 'POST', body);
      if (!res.success) throw new Error(res.error ?? 'It was not sent.');
      toast(done, 'success');
      return '';
    } catch (e) {
      toast((e as Error).message, 'error');
      return (e as Error).message;
    } finally { setBusy(''); }
  };
  return { busy, send };
}

/** Makes a file and downloads it. `file` returns the name of what was saved. */
export function SaveButton({ file, className = 'a-btn', ...rest }: Omit<ComponentProps<'button'>, 'onClick'> & { file: () => string | Promise<string> }) {
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { toast(`Downloaded ${await file()}`, 'success'); } catch { toast('The file could not be made. Try again.', 'error'); } finally { setBusy(false); }
  };
  return <button type="button" {...rest} className={className} disabled={busy || rest.disabled} aria-busy={busy || undefined} onClick={run} />;
}

/* ---------- Building blocks ---------- */

const css = (v: Record<string, string | number>) => v as CSSProperties;

export function Card({ title, icon: Icon, intro, tools, wide, children }: { title: string; icon?: LucideIcon; intro?: ReactNode; tools?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`w-card${wide ? ' wide' : ''}`}>
      <header>
        {Icon && <span className="w-icon"><Icon size={19} aria-hidden /></span>}
        <div><h2>{title}</h2>{intro && <p>{intro}</p>}</div>
        {tools && <div className="w-tools">{tools}</div>}
      </header>
      {children}
    </section>
  );
}

export const RowTools = ({ children }: { children: ReactNode }) => <span className="w-rowtools">{children}</span>;

export interface Fact { label: string; value: ReactNode; note?: ReactNode; tone?: Tone; icon?: LucideIcon }
export function Facts({ items }: { items: Fact[] }) {
  return (
    <dl className="w-facts">
      {items.map(({ label, value, note, tone, icon: Icon }) => (
        <div key={label} data-tone={tone || undefined}><dt>{Icon && <Icon size={16} aria-hidden />}{label}</dt><dd>{value}</dd>{note && <p>{note}</p>}</div>
      ))}
    </dl>
  );
}

const TONE_ICON = { good: CheckCircle2, warn: AlertTriangle, bad: AlertTriangle, '': Info };
export function Pill({ tone = '', children }: { tone?: Tone; children: ReactNode }) {
  const Icon = TONE_ICON[tone];
  return <span className="w-pill" data-tone={tone || undefined}>{tone && <Icon size={13} aria-hidden />}{children}</span>;
}
export function Note({ tone = '', children }: { tone?: Tone; children: ReactNode }) {
  const Icon = TONE_ICON[tone];
  return <div className="w-note" data-tone={tone || undefined}><Icon size={18} aria-hidden /><div>{children}</div></div>;
}
export const Empty = ({ children }: { children: ReactNode }) => <p className="w-empty">{children}</p>;

export function Meter({ label, value, note, tone }: { label: ReactNode; value: number; note?: ReactNode; tone?: Tone }) {
  return (
    <div className="w-meter" data-tone={tone || undefined}>
      <span>{label}</span><span>{note}</span>
      <i role="img" aria-label={`${Math.round(value)}%`}><b style={css({ '--w': `${cap(value)}%` })} /></i>
    </div>
  );
}

/** Sorted bars in one colour: the length carries the amount. */
export function Ranking({ rows }: { rows: { label: string; value: number; note?: ReactNode; tone?: Tone }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <div className="w-stack">{rows.map((r) => <Meter key={r.label} label={r.label} note={r.note} value={(r.value / max) * 100} tone={r.tone} />)}</div>;
}

export function Slider({ label, value, show, min, max, step, onChange, hint }: { label: string; value: number; show: ReactNode; min: number; max: number; step: number; onChange: (n: number) => void; hint?: ReactNode }) {
  return (
    <label className="w-slider">
      <span>{label}</span><strong>{show}</strong>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={css({ '--w': `${((value - min) / (max - min)) * 100}%` })} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (T | { id: T; label: string })[]; onChange: (v: T) => void }) {
  return (
    <div className="a-tabs w-choice" role="group" aria-label={label}>
      {options.map((o) => { const { id, label: text } = typeof o === 'string' ? { id: o, label: o } : o; return <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>{text}</button>; })}
    </div>
  );
}

/** A table that turns into cards on a phone. The first column is the heading of each card. */
export function Table({ head, rows: all, empty, limit = 12, entries }: { limit?: number; entries?: boolean; head: string[]; rows: { key: string; cells: ReactNode[]; mark?: boolean }[]; empty: string }) {
  const [more, setMore] = useState(false);
  if (!all.length) return <Empty>{empty}</Empty>;
  const rows = more ? all : all.slice(0, limit);
  return (
    <div className={`w-table${entries ? ' entries' : ''}`}>
      <table>
        <thead><tr>{head.map((h, i) => <th key={h || i}>{h || <span className="sr">Actions</span>}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key} data-mark={r.mark || undefined}>{r.cells.map((c, i) => <td key={i} data-label={head[i]}>{c}</td>)}</tr>)}</tbody>
      </table>
      {all.length > limit && <button type="button" className="a-btn w-more" onClick={() => setMore(!more)}>{more ? 'Show less' : `Show all ${all.length}`}</button>}
    </div>
  );
}

export interface Series { name: string; color: string }
/** Columns side by side. Hover, touch or focus a group to read its numbers. */
export function Columns({ series, rows, money, onPick }: { series: Series[]; rows: { label: string; title?: string; values: number[]; note?: ReactNode; tone?: Tone }[]; money: (n: number) => string; onPick?: (i: number) => void }) {
  const max = Math.max(1, ...rows.flatMap((r) => r.values));
  return (
    <figure className="w-plot">
      {series.length > 1 && <Legend series={series} />}
      <div className="w-cols" style={css({ '--n': rows.length })} data-many={rows.length > 16 || undefined}>
        {rows.map((r, i) => {
          const Tag = onPick ? 'button' : 'div';
          return (
            <Tag key={r.title ?? r.label} {...(onPick ? { type: 'button', onClick: () => onPick(i) } : { tabIndex: 0 })} data-tone={r.tone || undefined}
              aria-label={`${r.title ?? r.label}: ${series.map((s, n) => `${s.name} ${money(r.values[n])}`).join(', ')}`}>
              <span className="w-bars">{r.values.map((v, n) => <i key={n} style={css({ '--h': `${(Math.max(0, v) / max) * 100}%`, '--c': series[n].color })} />)}</span>
              <small>{r.label}</small>
              <span className="w-tip" aria-hidden><b>{r.title ?? r.label}</b>{series.map((s, n) => <span key={s.name}><i style={{ background: s.color }} />{s.name} <strong>{money(r.values[n])}</strong></span>)}{r.note}</span>
            </Tag>
          );
        })}
      </div>
    </figure>
  );
}
const Legend = ({ series }: { series: Series[] }) => <figcaption className="w-legend">{series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</figcaption>;

/** One bar cut into parts, each named below with its amount. */
export function Split({ parts, money }: { parts: (Series & { value: number; percent: number })[]; money: (n: number) => string }) {
  return (
    <div className="w-split">
      <div className="w-splitbar" aria-hidden>{parts.filter((p) => p.percent > 0).map((p) => <i key={p.name} style={{ flexGrow: p.percent, background: p.color }} />)}</div>
      <ul>{parts.map((p) => <li key={p.name}><i style={{ background: p.color }} />{p.name}<strong>{money(p.value)}</strong><small>{Math.round(p.percent)}%</small></li>)}</ul>
    </div>
  );
}

export function Trend({ points, money, name }: { points: { label: string; value: number }[]; money: (n: number) => string; name: string }) {
  const [at, setAt] = useState<number | null>(null);
  if (points.length < 2) return <Empty>The line appears once there are two months.</Empty>;
  const values = points.map((p) => p.value), lo = Math.min(0, ...values), hi = Math.max(1, ...values);
  const x = (i: number) => (i / (points.length - 1)) * 100, y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.value)}`).join(' ');
  const shown = at ?? points.length - 1;
  const move = (e: React.PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.round(cap((e.clientX - r.left) / r.width, 0, 1) * (points.length - 1))); };
  return (
    <figure className="w-trend">
      <p aria-live="polite"><strong>{money(points[shown].value)}</strong> {points[shown].label}</p>
      <div onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} role="img" aria-label={`${name}: ${points.map((p) => `${p.label} ${money(p.value)}`).join(', ')}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d={`${path} L100 ${y(lo)} L0 ${y(lo)}Z`} className="area" /><path d={path} className="line" vectorEffect="non-scaling-stroke" />
        </svg>
        <i style={{ left: `${x(shown)}%`, top: `${y(points[shown].value)}%` }} />
      </div>
      <figcaption><span>{points[0].label}</span><span>{points.at(-1)!.label}</span></figcaption>
    </figure>
  );
}

export function Ring({ value, label, tone }: { value: number; label: string; tone: Tone }) {
  return (
    <div className="w-ring" data-tone={tone || undefined} role="img" aria-label={`${label}: ${value} of 100`}>
      <svg viewBox="0 0 36 36" aria-hidden><circle cx="18" cy="18" r="15.9" /><circle cx="18" cy="18" r="15.9" pathLength={100} strokeDasharray={`${cap(value)} 100`} /></svg>
      <strong>{value}%</strong><span>{label}</span>
    </div>
  );
}

export const INCOME: Series = { name: 'Income', color: 'var(--w-in)' };
export const SPENT: Series = { name: 'Spent', color: 'var(--w-out)' };
