'use client';

import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Check, CopyPlus, CornerDownLeft, Download, FileText, HandCoins, Hourglass, Landmark, Lightbulb, Pencil, Plus, ReceiptText, Trash2, X, Zap } from 'lucide-react';
import { api, useFeedback } from '../ui';
import * as F from './forms';
import * as L from './lib';
import { Card, Empty, Facts, Note, Pill, Ring, RowTools, Table, useWallet } from './parts';

const SORTS = { newest: 'Newest first', high: 'Highest first', low: 'Lowest first' };
type Sort = keyof typeof SORTS;
const sorted = (list: L.Expense[], by: Sort) => [...list].reverse().sort((a, b) => (by === 'high' ? b.amount - a.amount : by === 'low' ? a.amount - b.amount : +new Date(b.date) - +new Date(a.date)));

/** One line instead of a form: "tea 30, bus 40 yesterday, + client 5k". */
function QuickEntry() {
  const w = useWallet();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const found = useMemo(() => L.readEntries(text, w.months), [text, w.months]);
  const habits = useMemo(() => L.habitsOf(w.months), [w.months]);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!found.length || busy) return;
    setBusy(true);
    const clean = (list: typeof found) => list.map(({ description, amount, category, date }) => ({ description, amount, category, date }));
    const out = clean(found.filter((x) => !x.income)), into = clean(found.filter((x) => x.income));
    const ok = await w.update({ ...(out.length && { expenses: [...w.month.expenses, ...out] }), ...(into.length && { incomes: [...(w.month.incomes ?? []), ...into] }) }, found.length === 1 ? `${found[0].description} added.` : `${found.length} entries added.`);
    if (ok) setText('');
    setBusy(false);
  };
  return (
    <form className="w-entry" onSubmit={add}>
      <Zap size={20} aria-hidden />
      <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Quick entry" placeholder="Type: tea 30, bus 40 yesterday, + client 5k" autoComplete="off" enterKeyHint="done" />
      <button className="a-btn main" disabled={!found.length || busy}><CornerDownLeft size={16} /> {busy ? 'Adding' : 'Add'}</button>
      <div aria-live="polite">
        {text.trim() ? (found.length ? found.map((x, i) => <Pill key={i} tone={x.income ? 'good' : ''}>{x.description} {x.income ? '+' : ''}{x.amount.toLocaleString()}, {x.category}{x.date !== L.dayKey() && `, ${L.showDate(x.date)}`}</Pill>) : <small>Write a name and an amount. A + in front makes it income.</small>)
          : habits.length ? habits.map((e) => <button key={e.description} type="button" onClick={() => setText(`${e.description} ${e.amount}`)}>{e.description}</button>) : <small>The category is found by itself, from what you wrote before.</small>}
      </div>
    </form>
  );
}

export default function MonthTab({ onDeleted }: { onDeleted: (id: string) => void }) {
  const w = useWallet();
  const { month: m, months, money } = w;
  const { toast, confirm } = useFeedback();
  const [query, setQuery] = useState(''), [cat, setCat] = useState(''), [by, setBy] = useState<Sort>('newest');
  const p = useMemo(() => L.planOf(m), [m]), bills = useMemo(() => L.billsOf(m), [m]);
  const insights = L.insightsOf(m, months, money);
  const income = L.incomeOf(m), lent = L.lentOf(m), open = bills.filter((b) => !b.paid);

  const expenses = sorted(m.expenses.filter((e) => e.description.toLowerCase().includes(query.toLowerCase()) && (!cat || e.category === cat)), by);
  const filtered = !!(query || cat);
  const drop = async (question: string, patch: Partial<L.Month>) => { if (await confirm(question, 'Delete')) await w.update(patch, 'Deleted.'); };
  const deleteMonth = async () => {
    if (!(await confirm(`Delete all records of ${m.monthName}? This cannot be undone.`, 'Delete month'))) return;
    try { await api(`wallet/${m._id}`, 'DELETE'); onDeleted(m._id); toast('Month deleted.', 'success'); } catch (e) { toast((e as Error).message, 'error'); }
  };
  const row = (kind: 'expenses' | 'incomes') => (e: L.Expense, i: number): { key: string; cells: ReactNode[] } => ({ key: e._id ?? `${e.description}${i}`, cells: [
    <strong key="d">{e.description}</strong>, <span key="c" className="w-tag">{e.category}</span>, L.showDate(e.date), <strong key="a" className={kind === 'incomes' ? 'w-plus' : ''}>{kind === 'incomes' && '+'}{money(e.amount)}</strong>,
    <RowTools key="t">
      {kind === 'expenses' && p.current && <button type="button" className="a-icon" onClick={() => w.update({ expenses: [...m.expenses, { description: e.description, amount: e.amount, category: e.category, date: L.dayKey() }] }, `${e.description} added again for today.`)} aria-label={`Add ${e.description} again today`} title="Add again today"><CopyPlus size={15} /></button>}
      <button type="button" className="a-icon" onClick={() => (kind === 'expenses' ? F.expenseForm(w, e) : F.incomeForm(w, e))} aria-label={`Edit ${e.description}`}><Pencil size={15} /></button>
      <button type="button" className="a-icon danger" onClick={() => drop(`Delete "${e.description}"?`, { [kind]: F.without(m[kind], e) })} aria-label={`Delete ${e.description}`}><Trash2 size={15} /></button>
    </RowTools>] });

  return (
    <div className="w-month">
      <nav className="w-months" aria-label="Months">
        {[...months].reverse().map((x) => (
          <button key={x._id} type="button" aria-current={x === m || undefined} onClick={() => w.openMonth(x._id)}><strong>{x.monthName}</strong>{L.daysOf(x).current && <Pill>Now</Pill>}<small>{money(L.balanceOf(x))} balance</small></button>
        ))}
      </nav>

      <div className="w-page">
        <section className="w-hero">
          <div>
            <p>Available balance, {m.monthName}</p>
            <strong>{money(p.balance)}</strong>
            <ul>
              {p.current && <li>Safe to spend today <em>{money(p.safe)}</em></li>}
              <li>{p.current ? `${p.left} ${p.left === 1 ? 'day' : 'days'} left` : 'Month closed'}</li>
              {open.length > 0 && p.current && <li>{open.length} {open.length === 1 ? 'bill' : 'bills'} to pay, {money(p.unpaid)}</li>}
            </ul>
          </div>
          <Ring value={Math.round(p.used)} label="of your limits used" tone="" />
          <div className="w-hero-tools">
            <button type="button" className="a-btn main" onClick={() => F.expenseForm(w)}><Plus size={17} /> Spending</button>
            <button type="button" className="a-btn" onClick={() => F.incomeForm(w)}><Plus size={17} /> Income</button>
            <button type="button" className="a-icon" onClick={() => F.settingsForm(w)} aria-label="Edit month" title="Edit month"><Pencil size={17} /></button>
            <button type="button" className="a-icon" onClick={() => L.monthPdf(m)} aria-label="Save as PDF" title="Save as PDF"><Download size={17} /></button>
            <button type="button" className="a-icon" onClick={() => L.monthCsv(m)} aria-label="Save as CSV" title="Save as CSV"><FileText size={17} /></button>
            <button type="button" className="a-icon" onClick={deleteMonth} aria-label="Delete month" title="Delete month"><Trash2 size={17} /></button>
          </div>
        </section>

        {p.current && <QuickEntry />}

        <Facts items={[
          { label: 'Opening balance', value: money(L.openingOf(m)), note: 'বিগত মাসের জমা', icon: Landmark },
          { label: 'Income', value: money(income), note: L.borrowedOf(m) ? `${money(L.borrowedOf(m))} of it borrowed` : `Salary ${money(L.salaryOf(m))}`, icon: ArrowDownLeft },
          { label: 'Spent', value: money(p.spent), note: `${money(p.spent / p.elapsed)} a day`, icon: ArrowUpRight },
          { label: 'Lent out', value: money(lent), note: 'Comes back when returned', icon: HandCoins },
        ]} />

        <div className="w-grid">
          <Card title="Worth knowing" icon={Lightbulb} intro="Worked out from your records">
            {insights.length ? <div className="w-stack">{insights.map((x) => <Note key={x.text} tone={x.tone}>{x.text}{x.tab && <button type="button" className="w-go" onClick={() => w.tab(x.tab!)} aria-label={`Open ${x.tab}`}><ArrowRight size={16} /></button>}</Note>)}</div> : <Empty>Add income and spending to see something here.</Empty>}
          </Card>
          <Card title="Expected income" icon={Hourglass} intro={`${money(L.expectedOf(m))} may still come. It is not in your balance yet.`} tools={<button type="button" className="a-btn" onClick={() => F.expectedForm(w)}><Plus size={17} /> Add</button>}>
            {!m.potentialAddons?.length ? <Empty>এই মাসে কোনো সম্ভাব্য ইনকাম নেই।</Empty> : (
              <ul className="w-lines">{m.potentialAddons.map((x, i) => (
                <li key={x._id ?? i}>
                  <span><strong>{x.source}</strong><small>{[x.expectedDate && L.showDate(x.expectedDate), x.notes].filter(Boolean).join(', ')}</small></span><strong>{money(x.amount)}</strong>
                  {x.status === 'Pending' ? <RowTools><button type="button" className="a-btn" onClick={() => F.arrivedForm(w, x)}><Check size={16} /> টাকা এসেছে</button><button type="button" className="a-icon danger" onClick={() => w.update({ potentialAddons: F.without(m.potentialAddons, x) }, 'Removed. Your balance did not change.')} aria-label={`${x.source} did not come`} title="টাকা আসেনি"><X size={16} /></button></RowTools> : <Pill tone="good">In your income</Pill>}
                </li>
              ))}</ul>
            )}
          </Card>

          <Card wide title="Spending" icon={ReceiptText} intro={filtered ? `${expenses.length} found, ${money(L.amounts(expenses))}` : `${m.expenses.length} entries, ${money(p.spent)}`} tools={<button type="button" className="a-btn main" onClick={() => F.expenseForm(w)}><Plus size={17} /> Add spending</button>}>
            <div className="w-filters">
              <input type="search" placeholder="Search spending" aria-label="Search spending" value={query} onChange={(e) => setQuery(e.target.value)} />
              <select className="w-pick" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{L.byCategory(m.expenses).map((c) => <option key={c.label}>{c.label}</option>)}</select>
              <select className="w-pick" aria-label="Order" value={by} onChange={(e) => setBy(e.target.value as Sort)}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </div>
            <Table entries head={['Description', 'Category', 'Date', 'Amount', '']} rows={expenses.map(row('expenses'))} empty={m.expenses.length ? 'Nothing matches your search.' : 'No spending yet this month.'} />
          </Card>
          <Card wide title="Income" icon={ArrowDownLeft} intro={`${money(income)} in ${m.monthName}`} tools={<button type="button" className="a-btn" onClick={() => F.incomeForm(w)}><Plus size={17} /> Add income</button>}>
            <Table entries head={['Description', 'Category', 'Date', 'Amount', '']} rows={sorted(m.incomes ?? [], 'newest').map(row('incomes'))} empty="No income entries yet." />
          </Card>
        </div>
      </div>
    </div>
  );
}
