'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, BarChart3, CalendarDays, Download, FileText, Flame, Layers, PiggyBank, TrendingUp } from 'lucide-react';
import * as L from './lib';
import { Card, Choice, Columns, INCOME, Meter, Pill, SPENT, SaveButton, Table, useWallet } from './parts';

const ICONS = { Income: TrendingUp, Spending: Flame, Saving: PiggyBank };

/** Every month next to the others: the best, the worst, and where each one went. */
export default function Months() {
  const { months: all, money, openMonth } = useWallet();
  const years = useMemo(() => [...new Set(all.map((m) => String(L.daysOf(m).year)))], [all]);
  const [year, setYear] = useState('all'), [running, setRunning] = useState(false);
  const months = year === 'all' ? all : all.filter((m) => String(L.daysOf(m).year) === year);
  const now = months.find((m) => L.daysOf(m).current), records = L.recordsOf(months, running);
  const cats = L.byCategory(months.flatMap((m) => m.expenses)).slice(0, 6).map((c) => c.label), top = cats.map((c) => { const v = months.map((m) => L.spentOn(m, c)), high = Math.max(...v); return high > Math.min(...v) ? high : 0; });
  const open = (m: L.Month) => openMonth(m._id, 'month');

  return (
    <div className="w-page">
      <div className="w-bar">
        {years.length > 1 ? <Choice label="Year" value={year} options={[{ id: 'all', label: 'All years' }, ...years]} onChange={setYear} /> : <span />}
        <div className="w-tools"><SaveButton file={() => L.allCsv(months)}><FileText size={16} /> CSV</SaveButton><SaveButton file={() => L.allPdf(months)}><Download size={16} /> PDF</SaveButton></div>
      </div>

      <div className="w-grid three">
        {records.map(({ name, high, low, average }) => (
          <Card key={name} title={name} icon={ICONS[name]} intro={`${money(average)} a month on average`}>
            <ul className="w-best">
              {([['Highest', high, ArrowUp], ['Lowest', low, ArrowDown]] as const).map(([word, x, Icon]) => (
                <li key={word}><button type="button" onClick={() => open(x.month)}><i data-up={word === 'Highest' || undefined}><Icon size={17} aria-hidden /></i><span>{word} {name.toLowerCase()}<small>{x.month.monthName}</small></span><strong>{money(x.value)}</strong></button></li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      {now && months.length > 2 && <label className="a-check"><input type="checkbox" checked={running} onChange={(e) => setRunning(e.target.checked)} /> Count {now.monthName} too. It is still running, so its totals will change.</label>}

      <Card title="Income and spending" icon={BarChart3} intro="Select a month to open it.">
        <Columns series={[INCOME, SPENT]} money={money} onPick={(i) => open(months[i])} rows={months.map((m) => ({ label: m.monthName.slice(0, 3), title: m.monthName, values: [L.incomeOf(m), L.spentOf(m)] }))} />
      </Card>

      <ul className="w-monthcards">
        {[...months].reverse().map((m) => {
          const income = L.incomeOf(m), spent = L.spentOf(m), saved = L.savedOf(m), before = all[all.indexOf(m) - 1], change = before && L.spentOf(before) ? Math.round((spent / L.spentOf(before) - 1) * 100) : null, most = L.byCategory(m.expenses)[0];
          const marks = records.flatMap((r) => [r.high.month === m && `Highest ${r.name.toLowerCase()}`, r.low.month === m && `Lowest ${r.name.toLowerCase()}`]).filter((x) => x !== false);
          return (
            <li key={m._id} className="w-card">
              <header><div><h2>{m.monthName}</h2><p>{L.daysOf(m).current ? 'Still running' : `${money(L.balanceOf(m))} at the end`}</p></div>
                <SaveButton className="a-icon" file={() => L.monthCsv(m)} aria-label={`CSV of ${m.monthName}`} title="Download CSV"><FileText size={16} /></SaveButton>
                <SaveButton className="a-icon" file={() => L.monthPdf(m)} aria-label={`PDF of ${m.monthName}`} title="Download PDF"><Download size={16} /></SaveButton></header>
              <dl><div><dt>Spent</dt><dd>{money(spent)}</dd></div><div><dt>Income</dt><dd>{money(income)}</dd></div><div data-tone={saved >= 0 ? 'good' : 'bad'}><dt>{saved >= 0 ? 'Saved' : 'Overspent'}</dt><dd>{money(Math.abs(saved))}</dd></div></dl>
              <Meter label="Of income spent" note={income ? `${Math.round(L.share(spent, income))}%` : 'No income'} value={income ? L.share(spent, income) : spent ? 100 : 0} tone={spent > income ? 'bad' : ''} />
              <p>{most ? <>Most went to {most.label}, {money(most.value)}. </> : 'No spending yet. '}{change !== null && change !== 0 && !L.daysOf(m).current && <>{Math.abs(change)}% {change > 0 ? 'more' : 'less'} than {before.monthName.split(' ')[0]}.</>}</p>
              <footer>{marks.map((x) => <Pill key={x}>{x}</Pill>)}<button type="button" className="w-link" onClick={() => open(m)}>Open <ArrowRight size={15} aria-hidden /></button></footer>
            </li>
          );
        })}
      </ul>

      <Card title="Where each month went" icon={Layers} intro="The highest month of each category is marked.">
        <Table head={['Month', ...cats, 'All spending']} empty="No months yet." rows={[...months].reverse().map((m) => ({ key: m._id, cells: [
          <span key="m" className="w-monthname"><CalendarDays size={16} aria-hidden />{m.monthName}</span>,
          ...cats.map((c, i) => { const v = L.spentOn(m, c); return v && v === top[i] ? <mark key={c}>{money(v)}</mark> : v ? money(v) : <span key={c} className="a-muted">0</span>; }),
          <strong key="all">{money(L.spentOf(m))}</strong>] }))} />
      </Card>
    </div>
  );
}
