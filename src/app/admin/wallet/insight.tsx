'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { Activity, ArrowLeftRight, BarChart3, Briefcase, CalendarDays, Clock, Download, FileText, Flame, Layers, PiggyBank, Rocket, ShieldCheck, Sliders, Target, TrendingUp } from 'lucide-react';
import * as L from './lib';
import { Card, Choice, Columns, Facts, INCOME, Pill, Ranking, SPENT, Slider, Split, Table, Trend, useWallet } from './parts';

export function Reports() {
  const { months: all, money, openMonth } = useWallet();
  const [range, setRange] = useState<'3' | '6' | '12' | 'all'>('all'), [cat, setCat] = useState('');
  const months = range === 'all' ? all : all.slice(-Number(range));
  const t = L.totalsOf(months), cats = L.byCategory(months.flatMap((m) => m.expenses)), shown = cat && cats.some((c) => c.label === cat) ? cat : cats[0]?.label ?? 'Food';
  const saved = L.share(t.gross, t.income), salary = L.sum(months, L.salaryOf), side = L.sum(months, L.addonOf), bonus = L.sum(months, L.bonusOf), other = Math.max(0, t.income - salary - side - bonus);
  const label = (m: L.Month) => ({ label: m.monthName.slice(0, 3), title: m.monthName });
  return (
    <div className="w-page">
      <div className="w-bar"><Choice label="Period" value={range} options={[{ id: '3', label: '3 months' }, { id: '6', label: '6 months' }, { id: '12', label: '12 months' }, { id: 'all', label: 'All time' }]} onChange={setRange} /><div className="w-tools"><button type="button" className="a-btn" onClick={() => L.allCsv(months)}><FileText size={16} /> CSV</button><button type="button" className="a-btn" onClick={() => L.allPdf(months)}><Download size={16} /> PDF</button></div></div>
      <Facts items={[
        { label: 'Income', value: money(t.income), note: `${money(t.avgIncome)} a month`, icon: TrendingUp }, { label: 'Spent', value: money(t.spent), note: `${money(t.avgSpent)} a month`, icon: Flame },
        { label: 'Saved', value: money(t.gross), note: `${money(t.gross / months.length)} a month`, icon: PiggyBank }, { label: 'Savings rate', value: `${saved.toFixed(0)}%`, note: saved >= 20 ? 'Above the common 20% goal' : 'The common goal is 20%', tone: saved >= 20 ? 'good' : 'warn', icon: ShieldCheck },
      ]} />
      <div className="w-grid">
        <Card wide title="Income and spending" icon={BarChart3} intro="Select a month to open it."><Columns series={[INCOME, SPENT]} money={money} onPick={(i) => openMonth(months[i]._id, 'month')} rows={months.map((m) => ({ ...label(m), values: [L.incomeOf(m), L.spentOf(m)] }))} /></Card>
        <Card title="Balance" icon={Activity} intro="At the end of each month"><Trend name="Balance" money={money} points={months.map((m) => ({ label: m.monthName, value: L.balanceOf(m) }))} /></Card>
        <Card title="Where income comes from" icon={Briefcase}>
          <Split money={money} parts={[{ name: 'Salary', value: salary, color: 'var(--w-1)' }, { name: 'Side work', value: side, color: 'var(--w-2)' }, { name: 'Bonus', value: bonus, color: 'var(--w-3)' }, { name: 'Borrowed', value: other, color: 'var(--w-4)' }].filter((p) => p.value > 0).map((p) => ({ ...p, percent: L.share(p.value, t.income) }))} />
        </Card>
        <Card title="Where money goes" icon={Layers}><Ranking rows={cats.map((c) => ({ ...c, note: `${money(c.value)}, ${Math.round(L.share(c.value, t.spent))}%` }))} /></Card>
        <Card title="One category over time" icon={BarChart3} intro={`${money((cats.find((c) => c.label === shown)?.value ?? 0) / months.length)} a month on average`} tools={<select className="w-pick" aria-label="Category" value={shown} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c.label}>{c.label}</option>)}</select>}><Columns series={[SPENT]} money={money} rows={months.map((m) => ({ ...label(m), values: [L.spentOn(m, shown)] }))} /></Card>
        <Card wide title="Month by month" icon={CalendarDays}>
          <Table head={['Month', 'Salary', 'Side work', 'Bonus', 'Income', 'Spent', 'Saved', 'Balance', '']} empty="No months yet." rows={[...months].reverse().map((m) => { const left = L.incomeOf(m) - L.spentOf(m); return { key: m._id, cells: [
            <button key="m" type="button" className="w-link" onClick={() => openMonth(m._id, 'month')}>{m.monthName}</button>, money(L.salaryOf(m)), money(L.addonOf(m)), money(L.bonusOf(m)), money(L.incomeOf(m)), money(L.spentOf(m)), <Pill key="s" tone={left >= 0 ? 'good' : 'bad'}>{money(left)}</Pill>, <strong key="b">{money(L.balanceOf(m))}</strong>,
            <button key="p" type="button" className="a-icon" onClick={() => L.monthPdf(m)} aria-label={`PDF of ${m.monthName}`}><Download size={15} /></button>] }; })} />
        </Card>
      </div>
    </div>
  );
}

export function Records() {
  const { months, money, openMonth } = useWallet();
  const [text, setText] = useState(''), [kind, setKind] = useState<'all' | 'out' | 'in'>('all'), [cat, setCat] = useState(''), [from, setFrom] = useState(''), [to, setTo] = useState(''), [by, setBy] = useState<'date' | 'amount'>('date');
  const query = useDeferredValue(text.trim().toLowerCase());
  const all = useMemo(() => months.flatMap((m) => [...m.expenses.map((e) => ({ e, m, income: false })), ...(m.incomes ?? []).map((e) => ({ e, m, income: true }))].map((x) => ({ ...x, day: L.dayKey(x.e.date) }))), [months]);
  const cats = useMemo(() => [...new Set(all.map((x) => x.e.category))].sort(), [all]);
  const found = useMemo(() => all.filter((x) => (kind === 'all' || x.income === (kind === 'in')) && (!cat || x.e.category === cat) && (!from || x.day >= from) && (!to || x.day <= to) && (!query || x.e.description.toLowerCase().includes(query) || String(x.e.amount).startsWith(query)))
    .sort((a, b) => (by === 'date' ? b.day.localeCompare(a.day) : b.e.amount - a.e.amount)), [all, kind, cat, from, to, query, by]);
  const out = L.sum(found.filter((x) => !x.income), (x) => x.e.amount), into = L.sum(found.filter((x) => x.income), (x) => x.e.amount);
  return (
    <div className="w-page">
      <Card title="Find anything" icon={ArrowLeftRight} intro={`${found.length} of ${all.length} entries. ${money(out)} out, ${money(into)} in.`}>
        <div className="w-filters">
          <input type="search" placeholder="Search a name or amount" aria-label="Search all records" value={text} onChange={(e) => setText(e.target.value)} />
          <Choice label="Kind" value={kind} options={[{ id: 'all', label: 'All' }, { id: 'out', label: 'Spending' }, { id: 'in', label: 'Income' }]} onChange={setKind} />
          <select className="w-pick" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
          <label className="w-date">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label className="w-date">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <select className="w-pick" aria-label="Order" value={by} onChange={(e) => setBy(e.target.value as typeof by)}><option value="date">Newest first</option><option value="amount">Largest first</option></select>
        </div>
        <Table entries limit={25} head={['Description', 'Category', 'Date', 'Month', 'Amount']} empty="Nothing matches." rows={found.map(({ e, m, income }, i) => ({ key: e._id ?? String(i), cells: [<strong key="d">{e.description}</strong>, <span key="c" className="w-tag">{e.category}</span>, L.showDate(e.date), <button key="m" type="button" className="w-link" onClick={() => openMonth(m._id, 'month')}>{m.monthName}</button>, <strong key="a" className={income ? 'w-plus' : ''}>{income && '+'}{money(e.amount)}</strong>] }))} />
      </Card>
    </div>
  );
}

export function Planner() {
  const { month, months, money } = useWallet();
  const [more, setMore] = useState(0), [cut, setCut] = useState(0), [buy, setBuy] = useState(0), [roi, setRoi] = useState(8), [inflation, setInflation] = useState(6), [span, setSpan] = useState<'5' | '10' | '20' | '30'>('10');
  // The running month is not finished, so averages come from the closed ones.
  const closed = months.filter((m) => !L.daysOf(m).current), base = closed.length ? closed : months, avg = (pick: (m: L.Month) => number) => L.sum(base, pick) / base.length;
  const earn = avg((m) => L.incomeOf(m) - L.borrowedOf(m)) + more, spend = avg(L.spentOf) * (1 - cut / 100), saved = earn - spend;
  const start = L.balanceOf(month) + L.sum(month.assets, (a) => a.value) - buy, real = (1 + roi / 100) / (1 + inflation / 100) - 1, target = spend * 12 * 25;
  const worth = (y: number) => (Math.abs(real) < 1e-4 ? start + saved * 12 * y : L.grow(start, saved, real, y));
  const free = target > 0 ? Array.from({ length: 61 }, (_, y) => y).find((y) => worth(y) >= target) : undefined, thisYear = new Date().getFullYear(), years = Number(span);
  const cash = L.balanceOf(month) - buy;
  return (
    <div className="w-page">
      <Facts items={[
        { label: 'Saved a month', value: money(saved), note: `${Math.round(L.share(saved, earn))}% of ${money(earn)}`, tone: saved > 0 ? 'good' : 'bad', icon: PiggyBank },
        { label: 'If income stops', value: spend > 0 ? L.showMonths(Math.max(0, cash) / spend) : 'No spending yet', note: `At ${money(spend)} a month`, icon: Clock },
        { label: 'Work becomes a choice', value: free === undefined ? 'Not on this path' : String(thisYear + free), note: `When you own ${money(target)}`, tone: free === undefined ? 'warn' : 'good', icon: Target },
        { label: `Worth in ${span} years`, value: money(worth(years)), note: "In today's prices", icon: Rocket },
      ]} />
      <div className="w-grid">
        <Card title="What if" icon={Sliders} intro={`Starts from your average of ${base.length} ${base.length === 1 ? 'month' : 'months'}`} tools={<button type="button" className="a-btn" onClick={() => { setMore(0); setCut(0); setBuy(0); setRoi(8); setInflation(6); }}>Reset</button>}>
          <Slider label="Earn more a month" value={more} show={`+${money(more)}`} min={0} max={100000} step={1000} onChange={setMore} /><Slider label="Spend less" value={cut} show={`${cut}%`} min={0} max={50} step={5} onChange={setCut} />
          <Slider label="One large purchase now" value={buy} show={money(buy)} min={0} max={300000} step={5000} onChange={setBuy} />
          <Slider label="Yearly return" value={roi} show={`${roi}%`} min={0} max={15} step={0.5} onChange={setRoi} /><Slider label="Inflation" value={inflation} show={`${inflation}%`} min={0} max={12} step={0.5} onChange={setInflation} />
        </Card>
        <Card title="Your money over time" icon={TrendingUp} intro="Balance and assets, after inflation. An estimate, not a promise." tools={<Choice label="Years" value={span} options={['5', '10', '20', '30']} onChange={setSpan} />}>
          <Trend name="Worth" money={money} points={Array.from({ length: years + 1 }, (_, y) => ({ label: y ? `in ${thisYear + y}` : 'today', value: worth(y) }))} />
          <ul className="w-lines">{[1, 3, 5].map((y) => <li key={y}><span><strong>After {y} {y === 1 ? 'year' : 'years'}</strong></span><strong>{money(worth(y))}</strong></li>)}</ul>
        </Card>
      </div>
    </div>
  );
}
