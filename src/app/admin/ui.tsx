'use client';

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, FileUp, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { fileToDataUrl, readFile } from '@/lib/image-client';
import type { Field, Values } from './config';

/* ---------- Server calls ---------- */

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/admin/${path}`, {
      method, cache: 'no-store',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error('No connection to the server.');
  }
  if (res.status === 401) location.assign(location.pathname.startsWith('/wallet') ? '/wallet' : '/admin/login');
  if (res.status === 413) throw new Error('The images are too large to send together. Upload fewer or smaller images.');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong.');
  return data;
}

/** Answers that were asked for before their panel opened. Each is used once, and only while it is fresh. */
const early = new Map<string, { data: Promise<unknown>; until: number }>();
export function offer(path: string, data: Promise<unknown>) {
  if (typeof window !== 'undefined') early.set(path, { data, until: Date.now() + 15_000 });
}
export function prefetch(path: string) {
  if (!early.has(path) || early.get(path)!.until < Date.now()) offer(path, api(path).catch(() => null));
}
export async function load<T>(path: string): Promise<T> {
  const ready = early.get(path);
  early.delete(path);
  return ((ready && ready.until > Date.now() && (await ready.data)) || api<T>(path)) as Promise<T>;
}

/** Loads data once, with the state every panel needs. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(
    () => load<T>(path).then((d) => { setData(d); setError(''); }, (e: Error) => setError(e.message)),
    [path]
  );
  useEffect(() => { void reload(); }, [reload]);
  return { data, setData, error, reload };
}

/* ---------- Toast and confirm ---------- */

type ToastType = 'success' | 'error' | 'info';
interface Feedback {
  toast: (message: string, type?: ToastType) => void;
  confirm: (question: string, action: string) => Promise<boolean>;
}
const FeedbackContext = createContext<Feedback>({ toast: () => {}, confirm: async () => false });
export const useFeedback = () => useContext(FeedbackContext);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; type: ToastType; key: number } | null>(null);
  const [question, setQuestion] = useState<{ text: string; action: string; resolve: (ok: boolean) => void } | null>(null);

  const toast = useCallback((text: string, type: ToastType = 'info') => setMessage({ text, type, key: Date.now() }), []);
  const confirm = useCallback((text: string, action: string) => new Promise<boolean>((resolve) => setQuestion({ text, action, resolve })), []);
  const [value] = useState({ toast, confirm });

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), message.type === 'error' ? 7000 : 3500);
    return () => clearTimeout(timer);
  }, [message]);

  const answer = (ok: boolean) => { question?.resolve(ok); setQuestion(null); };
  return (
    <FeedbackContext value={value}>
      {children}
      {question && (
        <Modal title={question.text} onClose={() => answer(false)} small>
          <div className="a-actions">
            <button type="button" className="a-btn" onClick={() => answer(false)}>Cancel</button>
            <button type="button" className="a-btn danger" onClick={() => answer(true)} autoFocus>{question.action}</button>
          </div>
        </Modal>
      )}
      <div role="status" className="a-toasts">{message && <p key={message.key} className={`a-toast ${message.type}`}>{message.text}</p>}</div>
    </FeedbackContext>
  );
}

/* ---------- Building blocks ---------- */

export function Modal({ title, onClose, small, children }: { title: string; onClose: () => void; small?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className={`a-modal${small ? ' small' : ''}`} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-label={title}>
      <header><h2>{title}</h2><button type="button" className="a-icon" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
      {children}
    </dialog>
  );
}

export function PanelHead({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return <div className="a-head"><div><h1>{title}</h1>{intro && <p>{intro}</p>}</div>{children && <div className="a-head-actions">{children}</div>}</div>;
}

export function LoadState({ error, retry }: { error: string; retry: () => void }) {
  return error
    ? <div className="a-empty" role="alert"><p>{error}</p><button type="button" className="a-btn" onClick={retry}>Try again</button></div>
    : <div className="a-loading" aria-label="Loading"><i /><i /><i /></div>;
}

/* ---------- Form fields, driven by config.ts ---------- */

export const getValue = (values: Values, path: string) =>
  path.split('.').reduce<unknown>((v, key) => (v && typeof v === 'object' ? (v as Values)[key] : undefined), values);

export function setValue(values: Values, path: string, value: unknown): Values {
  const [key, ...rest] = path.split('.');
  return { ...values, [key]: rest.length ? setValue((values[key] as Values) ?? {}, rest.join('.'), value) : value };
}

interface InputProps { field: Field; values: Values; onChange: (path: string, value: unknown) => void; settings?: Values }

export function Fields({ fields, ...props }: { fields: Field[] } & Omit<InputProps, 'field'>) {
  return <div className="a-fields">{fields.map((f) => <Input key={f.name} field={f} {...props} />)}</div>;
}

function Input({ field: f, values, onChange, settings }: InputProps) {
  const id = useId();
  const { toast } = useFeedback();
  const value = getValue(values, f.name);
  const set = (v: unknown) => onChange(f.name, v);
  const wide = f.half ? '' : ' wide';

  if (f.type === 'checkbox') {
    return <label className={`a-check${wide}`}><input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} /><span>{f.label}</span></label>;
  }

  if (f.type === 'list') return <ListInput field={f} rows={Array.isArray(value) ? (value as Values[]) : []} onChange={set} />;

  if (f.type === 'image' || f.type === 'images' || f.type === 'file') {
    const many = f.type === 'images';
    const items = many ? ((value as string[]) ?? []) : value ? [value as string] : [];
    const pick = async (files: FileList | null) => {
      try {
        const picked = [...(files ?? [])];
        if (!picked.length) return;
        if (f.type === 'file') {
          if (picked[0].type !== 'application/pdf') throw new Error('Choose a PDF file.');
          if (picked[0].size > 3_000_000) throw new Error('The PDF must be smaller than 3 MB.');
          set(await readFile(picked[0]));
          if (f.nameField) onChange(f.nameField, picked[0].name);
          return;
        }
        const urls = await Promise.all(picked.map((file) => fileToDataUrl(file, f.size)));
        set(many ? [...items, ...urls] : urls[0]);
      } catch (e) {
        toast(e instanceof Error && f.type === 'file' ? e.message : 'That image could not be opened.', 'error');
      }
    };
    const remove = (i: number) => set(many ? items.filter((_, n) => n !== i) : '');
    return (
      <div className="a-field wide">
        <span className="a-label" id={id}>{f.label}{f.required && ' *'}</span>
        <div className="a-files">
          {items.map((src, i) => (
            <figure key={src.slice(0, 80) + i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f.type === 'file' ? <span>{String((f.nameField && values[f.nameField]) || 'File')}</span> : <img src={src} alt="" />}
              <button type="button" className="a-icon" onClick={() => remove(i)} aria-label={`Remove ${f.label.toLowerCase()}`}><X size={15} /></button>
            </figure>
          ))}
          <label className="a-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files); }}>
            {f.type === 'file' ? <FileUp size={20} /> : <ImagePlus size={20} />}
            <span>{items.length && !many ? 'Replace' : 'Choose or drop'}</span>
            <input type="file" aria-labelledby={id} accept={f.type === 'file' ? 'application/pdf' : 'image/*'} multiple={many} onChange={(e) => { void pick(e.target.files); e.target.value = ''; }} />
          </label>
        </div>
        {f.hint && <small>{f.hint}</small>}
      </div>
    );
  }

  const common = { id, required: f.required, 'aria-describedby': f.hint ? `${id}-hint` : undefined };
  const text = Array.isArray(value) ? value.join(', ') : String(value ?? '');
  const choices = f.optionsFrom ? String(settings?.[f.optionsFrom] ?? '').split(',').map((o) => o.trim()).filter(Boolean) : f.options ?? [];
  return (
    <div className={`a-field${wide}`}>
      <label className="a-label" htmlFor={id}>{f.label}{f.required && ' *'}</label>
      {f.type === 'textarea' ? <textarea {...common} rows={f.rows} value={text} onChange={(e) => set(e.target.value)} />
        : f.type === 'select' ? (
          <select {...common} value={text} onChange={(e) => set(e.target.value)}>
            {[...new Set([text, ...choices])].filter(Boolean).map((o) => <option key={o}>{o}</option>)}
          </select>
        )
        : f.type === 'number' ? <input {...common} type="number" min={f.min} max={f.max} value={text} onChange={(e) => set(e.target.value === '' ? '' : Number(e.target.value))} />
        : f.type === 'tags' ? <TagsInput {...common} value={text} onChange={set} />
        : <input {...common} type={f.type ?? 'text'} value={text} onChange={(e) => set(e.target.value)} />}
      {f.hint && <small id={`${id}-hint`}>{f.hint}</small>}
    </div>
  );
}

/** Keeps what is typed (including a trailing comma) while storing a clean list. */
function TagsInput({ value, onChange, ...rest }: { id: string; required?: boolean; value: string; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState(value);
  const change = (next: string) => {
    setDraft(next);
    onChange(next.split(',').map((t) => t.trim()).filter(Boolean));
  };
  return <input {...rest} value={draft} onChange={(e) => change(e.target.value)} />;
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

function ListInput({ field, rows, onChange }: { field: Field; rows: Values[]; onChange: (rows: Values[]) => void }) {
  const label = field.label.toLowerCase();
  return (
    <div className="a-list wide">
      {rows.map((row, i) => (
        <fieldset key={i}>
          <legend>{field.label} {i + 1}</legend>
          <div className="a-list-tools">
            <button type="button" className="a-icon" disabled={i === 0} onClick={() => onChange(move(rows, i, i - 1))} aria-label={`Move ${label} ${i + 1} up`}><ArrowUp size={16} /></button>
            <button type="button" className="a-icon" disabled={i === rows.length - 1} onClick={() => onChange(move(rows, i, i + 1))} aria-label={`Move ${label} ${i + 1} down`}><ArrowDown size={16} /></button>
            <button type="button" className="a-icon danger" onClick={() => onChange(rows.filter((_, n) => n !== i))} aria-label={`Remove ${label} ${i + 1}`}><Trash2 size={16} /></button>
          </div>
          <Fields fields={field.fields ?? []} values={row} onChange={(path, v) => onChange(rows.map((r, n) => (n === i ? setValue(r, path, v) : r)))} />
        </fieldset>
      ))}
      <button type="button" className="a-btn" onClick={() => onChange([...rows, {}])}><Plus size={17} /> Add {label}</button>
    </div>
  );
}
