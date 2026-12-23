'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { SETTINGS, type Values } from '../config';
import { Fields, LoadState, PanelHead, api, setValue, useFeedback, useLoad } from '../ui';

/** One settings page from config.ts. Only fields that were changed are sent. */
export default function SettingsPanel({ page }: { page: string }) {
  const p = SETTINGS[page];
  const { toast } = useFeedback();
  const { data, setData, error, reload } = useLoad<Values>('settings');
  const [changed, setChanged] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const dirty = changed.length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setSaving(true);
    try {
      setData(await api<Values>('settings', 'POST', Object.fromEntries(changed.map((key) => [key, data[key]]))));
      setChanged([]);
      toast('Saved. The site is updated.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const change = (path: string, value: unknown) => {
    const key = path.split('.')[0];
    setChanged((c) => (c.includes(key) ? c : [...c, key]));
    setData((d) => setValue(d ?? {}, path, value));
  };

  return (
    <>
      <PanelHead title={p.title} intro={p.intro} />
      {!data ? <LoadState error={error} retry={reload} /> : (
        <form onSubmit={save} className="a-settings">
          {p.preview && (
            <div className="a-serp" aria-label="Preview of the Google result">
              <span>{String(data.canonicalUrl ?? '')}</span><strong>{String(data.seoTitle ?? '')}</strong><p>{String(data.seoDescription ?? '')}</p>
            </div>
          )}
          {p.groups.map((g) => <section key={g.title} className="a-card"><h2>{g.title}</h2><Fields fields={g.fields} values={data} onChange={change} /></section>)}
          <div className="a-savebar" data-dirty={dirty || undefined}>
            <span>{dirty ? 'You have unsaved changes.' : 'Everything is saved.'}</span>
            <button className="a-btn main" disabled={!dirty || saving}>{saving ? 'Saving' : 'Save changes'}</button>
          </div>
        </form>
      )}
    </>
  );
}
