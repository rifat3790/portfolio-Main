'use client';

import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { RESOURCES, type Values } from '../config';
import { Fields, LoadState, Modal, PanelHead, api, move, setValue, useFeedback, useLoad } from '../ui';

type Item = Values & { _id: string };

/** List, create, edit, reorder and delete for every content type in config.ts. */
export default function ResourcePanel({ resource }: { resource: string }) {
  const r = RESOURCES[resource];
  const { toast, confirm } = useFeedback();
  const { data: items, setData, error, reload } = useLoad<Item[]>(`content/${resource}`);
  const { data: settings } = useLoad<Values>('settings');
  const [draft, setDraft] = useState<Values | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [dragged, setDragged] = useState<number | null>(null);

  const open = (item?: Item) => {
    setDirty(false);
    setDraft(item ?? Object.fromEntries(r.fields.filter((f) => f.default !== undefined).map((f) => [f.name, f.default])));
  };
  const close = async () => {
    if (!dirty || (await confirm('Close without saving your changes?', 'Discard changes'))) setDraft(null);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const empty = r.fields.find((f) => f.required && !draft[f.name] && draft[f.name] !== 0);
    if (empty) return toast(`${empty.label} is required.`, 'error');
    setSaving(true);
    try {
      if (draft._id) {
        const saved = await api<Item>(`content/${resource}/${draft._id}`, 'PUT', draft);
        setData((list) => list?.map((x) => (x._id === saved._id ? saved : x)) ?? null);
      } else {
        const saved = await api<Item>(`content/${resource}`, 'POST', { ...draft, order: items?.length ?? 0 });
        setData((list) => [...(list ?? []), saved]);
      }
      setDraft(null);
      toast('Saved. The site is updated.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Item) => {
    if (!(await confirm(`Delete "${item[r.heading]}"? This cannot be undone.`, `Delete ${r.one}`))) return;
    try {
      await api(`content/${resource}/${item._id}`, 'DELETE');
      setData((list) => list?.filter((x) => x._id !== item._id) ?? null);
      toast('Deleted.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  };

  const reorder = async (from: number, to: number) => {
    if (!items || to < 0 || to >= items.length || from === to) return;
    const next = move(items, from, to);
    setData(next);
    try {
      await api(`content/${resource}`, 'PATCH', { ids: next.map((x) => x._id) });
    } catch (err) {
      setData(items);
      toast((err as Error).message, 'error');
    }
  };

  const needle = query.trim().toLowerCase();
  const shown = items?.filter((x) => !needle || `${x[r.heading]} ${r.line(x)}`.toLowerCase().includes(needle));

  return (
    <>
      <PanelHead title={r.title} intro={r.intro}>
        {(items?.length ?? 0) > 6 && <input type="search" placeholder={`Search ${r.title.toLowerCase()}`} aria-label={`Search ${r.title.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} />}
        <button type="button" className="a-btn main" onClick={() => open()}><Plus size={18} /> Add {r.one}</button>
      </PanelHead>
      {!items || !shown ? <LoadState error={error} retry={reload} /> : shown.length === 0 ? (
        <div className="a-empty"><p>{needle ? 'Nothing matches your search.' : `No ${r.title.toLowerCase()} yet. Add the first one.`}</p></div>
      ) : (
        <ul className="a-rows">
          {shown.map((x, i) => {
            const name = String(x[r.heading]);
            const link = r.view?.(x);
            return (
              <li key={x._id} draggable={!needle} className={dragged === i ? 'dragged' : ''}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; setDragged(i); }} onDragEnd={() => setDragged(null)}
                onDragOver={(e) => dragged !== null && e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (dragged !== null) void reorder(dragged, i); setDragged(null); }}>
                {!needle && <GripVertical size={18} className="a-grip" aria-hidden />}
                {r.image && (x[r.image]
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={String(x[r.image])} alt="" loading="lazy" />
                  : <span className="a-noimg">{name.charAt(0)}</span>)}
                <button type="button" className="a-row-main" onClick={() => open(x)}>
                  <strong>{name}</strong>{r.badge?.(x) && <em>{r.badge(x)}</em>}
                  <span>{r.line(x)}</span>
                </button>
                <div className="a-row-tools">
                  {!needle && <>
                    <button type="button" className="a-icon" disabled={i === 0} onClick={() => reorder(i, i - 1)} aria-label={`Move ${name} up`}><ArrowUp size={16} /></button>
                    <button type="button" className="a-icon" disabled={i === shown.length - 1} onClick={() => reorder(i, i + 1)} aria-label={`Move ${name} down`}><ArrowDown size={16} /></button>
                  </>}
                  {link && <a className="a-icon" href={link} target="_blank" rel="noreferrer" aria-label={`View ${name}`}><ExternalLink size={16} /></a>}
                  <button type="button" className="a-icon" onClick={() => open(x)} aria-label={`Edit ${name}`}><Pencil size={16} /></button>
                  <button type="button" className="a-icon danger" onClick={() => remove(x)} aria-label={`Delete ${name}`}><Trash2 size={16} /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {draft && (
        <Modal title={draft._id ? `Edit ${r.one}` : `Add ${r.one}`} onClose={close}>
          <form onSubmit={save}>
            <div className="a-modal-body"><Fields fields={r.fields} values={draft} settings={settings ?? undefined} onChange={(path, v) => { setDirty(true); setDraft((d) => setValue(d ?? {}, path, v)); }} /></div>
            <div className="a-actions">
              <button type="button" className="a-btn" onClick={close}>Cancel</button>
              <button className="a-btn main" disabled={saving}>{saving ? 'Saving' : `Save ${r.one}`}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
