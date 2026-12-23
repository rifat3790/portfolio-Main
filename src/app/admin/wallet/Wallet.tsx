'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Archive, Eye, EyeOff, Plus } from 'lucide-react';
import type { Values } from '../config';
import { Fields, LoadState, Modal, PanelHead, api, setValue, useFeedback, useLoad } from '../ui';
import { backup, balanceOf, currentOf, lentOf, pendingLoans, type Month } from './lib';
import MonthTab from './MonthTab';
import { Note, SaveButton, WalletContext, type FormSpec, type WalletState } from './parts';
import { WALLET_TABS, isWalletTab } from './tabs';
import './wallet.css';

const loading = () => <LoadState error="" retry={() => {}} />;
const track = (pick: (m: typeof import('./track')) => React.ComponentType) => dynamic(() => import('./track').then(pick), { loading });
const insight = (pick: (m: typeof import('./insight')) => React.ComponentType) => dynamic(() => import('./insight').then(pick), { loading });
const TABS: Record<string, React.ComponentType> = {
  budget: track((m) => m.Budget), bills: track((m) => m.Bills), people: track((m) => m.People), savings: track((m) => m.Savings),
  months: dynamic(() => import('./Months'), { loading }), reports: insight((m) => m.Reports), records: insight((m) => m.Records), planner: insight((m) => m.Planner), alerts: dynamic(() => import('./Alerts'), { loading }),
};

function WalletForm({ spec, close }: { spec: FormSpec; close: () => void }) {
  const [values, setValues] = useState<Values>(spec.values);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (await spec.save(values)) close(); else setBusy(false);
  };
  return (
    <Modal title={spec.title} onClose={close}>
      <form onSubmit={submit}>
        <div className="a-modal-body w-form">{spec.note && <Note>{spec.note}</Note>}<Fields fields={spec.fields(values)} values={values} onChange={(path, v) => setValues((x) => setValue(x, path, v))} /></div>
        <div className="a-actions"><button type="button" className="a-btn" onClick={close}>Cancel</button><button className="a-btn main" disabled={busy}>{busy ? 'Saving' : spec.action}</button></div>
      </form>
    </Modal>
  );
}

/** `base` is where the wallet lives: /admin/wallet or /wallet. Each tab has its own address below it. */
export default function Wallet({ base }: { base: string }) {
  const { toast } = useFeedback();
  const path = usePathname();
  const { data: months, setData, error, reload } = useLoad<Month[]>('wallet');
  const [chosen, setChosen] = useState('');
  const [hidden, setHidden] = useState(false);
  const [form, setForm] = useState<FormSpec | null>(null);
  const strip = useRef<HTMLElement>(null);

  // Another admin tab may be open while this one waits; keep showing the last wallet tab then.
  const at = path === base ? 'month' : path.startsWith(`${base}/`) ? path.slice(base.length + 1) : '';
  const [tab, setTab] = useState('month');
  if (isWalletTab(at) && at !== tab) setTab(at);
  useEffect(() => { const on = strip.current?.querySelector<HTMLElement>('[aria-current]'); if (on) strip.current!.scrollTo({ left: on.offsetLeft - (strip.current!.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }); }, [tab]);

  const go = useCallback((id: string) => { history.pushState(null, '', id === 'month' ? base : `${base}/${id}`); document.querySelector('.a-main')?.scrollTo(0, 0); }, [base]);
  const about = WALLET_TABS.find((t) => t.id === tab)!;
  const month = (!about.latest && months?.find((m) => m._id === chosen)) || (months && currentOf(months));
  useEffect(() => { const t = setTimeout(() => { void import('./track'); void import('./insight'); void import('./Months'); }, 1200); return () => clearTimeout(t); }, []);
  const money = useCallback((n: number, symbol = '৳') => (hidden ? '••••' : `${n < 0 ? '-' : ''}${symbol}${Math.abs(Math.round(n || 0)).toLocaleString()}`), [hidden]);

  const state = useMemo<WalletState | null>(() => months && month ? {
    months, month, money, reload, form: setForm, tab: go,
    openMonth: (id, to) => { setChosen(id); if (to) go(to); },
    loan: async (loan, change, done) => {
      try { setData(await api<Month[]>('wallet/loan', 'POST', { loan, change })); toast(done, 'success'); return true; } catch (e) { toast((e as Error).message, 'error'); return false; }
    },
    update: async (patch, done, target = month) => {
      const before = months;
      setData(months.map((m) => (m._id === target._id ? { ...m, ...patch } : m)));
      try {
        const saved = await api<Month>(`wallet/${target._id}`, 'PUT', patch);
        setData((list) => list?.map((m) => (m._id === saved._id ? saved : m)) ?? null);
        toast(done, 'success');
        // Later months carry the new balance.
        if (months.at(-1)!._id !== target._id) void reload();
        return true;
      } catch (e) {
        setData(before);
        toast((e as Error).message, 'error');
        return false;
      }
    },
  } : null, [months, month, money, reload, go, setData, toast]);

  const last = months?.at(-1);
  const addMonth = () => setForm({
    title: 'Add a month', action: 'Create month', values: {},
    note: last && <>It opens with {money(balanceOf(last) + lentOf(last))} from {last.monthName}, and {pendingLoans(last).length} open loans of {money(lentOf(last))} come along.</>,
    fields: () => [{ name: 'monthName', label: 'Month', required: true, hint: 'For example January 2027. The current month is created by itself.' }],
    save: async (v) => {
      try {
        const made = await api<Month>('wallet', 'POST', { monthName: String(v.monthName).trim(), salary: 0, addon: 0, bonus: 0 });
        await reload();
        setChosen(made._id);
        go('month');
        toast('Month created.', 'success');
        return true;
      } catch (e) { toast((e as Error).message, 'error'); return false; }
    },
  });

  const Tab = TABS[tab];
  return (
    <div className="wallet">
      <PanelHead title="Wallet" intro={about.intro}>
        <button type="button" className="a-btn" aria-pressed={hidden} onClick={() => setHidden(!hidden)}>{hidden ? <EyeOff size={17} /> : <Eye size={17} />} {hidden ? 'Show amounts' : 'Hide amounts'}</button>
        <SaveButton disabled={!months} file={() => backup(months!)}><Archive size={17} /> Backup</SaveButton>
        <button type="button" className="a-btn main" disabled={!months} onClick={addMonth}><Plus size={17} /> Add month</button>
      </PanelHead>
      <nav ref={strip} className="w-tabs" aria-label="Wallet">
        {WALLET_TABS.map(({ id, label, icon: Icon }) => <a key={id} href={id === 'month' ? base : `${base}/${id}`} aria-current={id === tab ? 'page' : undefined} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(id); }}><Icon size={17} aria-hidden />{label}</a>)}
      </nav>
      {!months ? <LoadState error={error} retry={reload} /> : !state || !month ? (
        <div className="a-empty"><p>No month yet. Create the first one.</p><button type="button" className="a-btn main" onClick={addMonth}>Add month</button></div>
      ) : (
        <WalletContext value={state}>
          <div key={tab} className="w-view">
            {tab === 'budget' && months.length > 1 && (
              <label className="w-which">Month<select className="w-pick" value={month._id} onChange={(e) => setChosen(e.target.value)}>{[...months].reverse().map((m) => <option key={m._id} value={m._id}>{m.monthName}</option>)}</select></label>
            )}
            {Tab ? <Tab /> : <MonthTab onDeleted={(id) => { setChosen(''); setData(months.filter((m) => m._id !== id)); void reload(); }} />}
          </div>
          {form && <WalletForm spec={form} close={() => setForm(null)} />}
        </WalletContext>
      )}
      {form && !state && <WalletForm spec={form} close={() => setForm(null)} />}
    </div>
  );
}
