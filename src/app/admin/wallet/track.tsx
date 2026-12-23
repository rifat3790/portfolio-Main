'use client';

import { useState, type ReactNode } from 'react';
import { Award, BarChart3, Briefcase, CalendarClock, Check, CreditCard, Gauge, HandCoins, Landmark, MessageCircle, Pencil, PieChart, PiggyBank, Plus, RotateCcw, ShieldCheck, Target, Trash2 } from 'lucide-react';
import { useFeedback } from '../ui';
import * as F from './forms';
import * as L from './lib';
import { Card, Choice, Columns, Empty, Facts, Meter, Note, Pill, RowTools, SPENT, Slider, Table, useWallet } from './parts';

const PLANS = [{ id: '50-30-20', label: '50 / 30 / 20' }, { id: '40-10-50', label: 'Save more' }, { id: '70-10-20', label: 'Tight month' }] as const;
const NEEDS = ['Rent', 'Utility', 'Food', 'Server', 'Parents (Baba Ma)'];

export function Budget() {
  const w = useWallet();
  const { month: m, months, money } = w;
  const [plan, setPlan] = useState<(typeof PLANS)[number]['id']>('50-30-20');
  const p = L.planOf(m), income = L.incomeOf(m), before = months.slice(0, months.indexOf(m)), name = m.monthName.split(' ')[0];
  const usual = (c: string) => (before.length ? L.sum(before, (x) => L.spentOn(x, c)) / before.length : 0);
  const days = Array.from({ length: p.total }, (_, i) => ({ day: i + 1, total: 0, items: [] as string[] }));
  m.expenses.forEach((e) => { const day = days[new Date(e.date).getDate() - 1]; if (day) { day.total += e.amount; day.items.push(e.description); } });
  const needs = L.sum(p.limits.filter((l) => NEEDS.includes(l.cat)), (l) => l.spent), wants = p.spent - needs, saved = Math.max(0, income - p.spent);
  const [n, wa, s] = plan.split('-').map(Number);
  const parts = [['Needs', needs, n], ['Wants', wants, wa], ['Savings', saved, s]] as const;
  const free = days.filter((d) => d.day <= p.elapsed && !d.total).length;
  return (
    <div className="w-page">
      <Facts items={[
        { label: 'Left in your limits', value: money(p.limit - p.spent), note: `Of ${money(p.limit)}`, tone: p.limit >= p.spent ? '' : 'bad', icon: Target },
        p.current ? { label: 'Safe to spend a day', value: money(p.safe), note: p.unpaid ? `After ${money(p.unpaid)} of open bills` : `For the ${p.left} days left`, icon: ShieldCheck } : { label: 'Spent a day', value: money(p.spent / p.total), note: m.monthName, icon: ShieldCheck },
        { label: p.current ? 'Spending by the end' : 'Spent', value: money(p.endSpent), note: p.current ? 'At this pace, with open bills' : 'Month closed', tone: p.endSpent > p.limit ? 'warn' : 'good', icon: Gauge },
        { label: 'Days without spending', value: String(free), note: `Of ${p.elapsed} days`, icon: Award },
      ]} />
      <Card title="Limits" icon={Target} intro="Every category against its limit and your usual spending" tools={<button type="button" className="a-btn main" onClick={() => F.budgetForm(w)}><Pencil size={16} /> Edit limits</button>}>
        <div className="w-limits">
          {[...p.limits].sort((a, b) => b.spent / (b.limit || 1) - a.spent / (a.limit || 1)).map((x) => {
            const used = Math.round(L.share(x.spent, x.limit)), over = x.spent > x.limit, avg = usual(x.cat), diff = avg ? Math.round(((x.spent - avg) / avg) * 100) : 0;
            return <div key={x.cat}><Meter label={<strong>{x.cat}</strong>} value={over ? 100 : used} tone={over ? 'bad' : used >= 80 ? 'warn' : 'good'} note={over ? <Pill tone="bad">{money(x.spent - x.limit)} over</Pill> : `${money(x.limit - x.spent)} left`} /><p>{money(x.spent)} of {money(x.limit)}{avg > 0 && `. Usually ${money(avg)}${diff ? ` (${diff > 0 ? '+' : ''}${diff}%)` : ''}`}</p></div>;
          })}
        </div>
      </Card>
      <Card title="Day by day" icon={BarChart3} intro={`Point at a day to see what was bought. Striped days are over ${money(m.targetDailyCap || 2000)}.`}>
        <Columns series={[SPENT]} money={money} rows={days.map((x) => ({ label: String(x.day), title: `${x.day} ${name}`, values: [x.total], tone: x.total > (m.targetDailyCap || 2000) ? 'bad' : '', note: x.items.length > 0 && <em>{x.items.slice(0, 4).join(', ')}{x.items.length > 4 && ` and ${x.items.length - 4} more`}</em> }))} />
      </Card>
      <Card title="How you divide your income" icon={PieChart} intro={`${money(income)} in ${m.monthName}`} tools={<Choice label="Plan" value={plan} options={PLANS} onChange={setPlan} />}>
        <div className="w-grid three">
          {parts.map(([label, value, aim]) => {
            const goal = (income * aim) / 100, save = label === 'Savings', good = save ? value >= goal : value <= goal, gap = money(Math.abs(goal - value));
            return <div key={label} className="w-stack"><Meter label={<strong>{label}</strong>} note={`${money(value)} of ${money(goal)}`} value={L.share(value, goal)} tone={good ? 'good' : 'warn'} /><span><Pill tone={good ? 'good' : 'warn'}>{save ? (good ? `${gap} above ${aim}%` : `${gap} below ${aim}%`) : good ? `${gap} left of ${aim}%` : `${gap} over ${aim}%`}</Pill></span></div>;
          })}
        </div>
      </Card>
    </div>
  );
}

export function Bills() {
  const w = useWallet();
  const { month: m, money } = w;
  const bills = L.billsOf(m), total = L.amounts(m.recurringBills), open = bills.filter((b) => !b.paid), next = open.filter((b) => b.wait !== null)[0];
  const pay = (b: L.Bill) => w.update({ expenses: [...m.expenses, { description: b.name, amount: b.amount, category: b.category, date: L.dayKey() }] }, `${b.name} is paid and in your spending.`);
  const edit = <button type="button" className="a-btn main" onClick={() => F.billsForm(w)}><Pencil size={16} /> Edit bills</button>;
  return (
    <div className="w-page">
      <Facts items={[
        { label: 'Still to pay', value: money(L.sum(open, (b) => b.bill.amount)), note: `${open.length} of ${bills.length} bills`, tone: open.length ? '' : 'good', icon: CalendarClock },
        { label: 'Next', value: next?.bill.name ?? 'Nothing', note: next?.label ?? 'No bill with a day is open', tone: next?.tone, icon: CreditCard },
        { label: 'Every month', value: money(total), note: `${Math.round(L.share(total, L.incomeOf(m)))}% of this month's income`, icon: Landmark },
        { label: 'Every year', value: money(total * 12), note: `${money((total * 12) / 365)} a day`, icon: Gauge },
      ]} />
      <Card title={`Bills of ${m.monthName}`} icon={CreditCard} intro="Press Pay and it goes into your spending. It starts again next month." tools={edit}>
        {!bills.length ? <Empty>No bills yet. Add rent, internet and other costs that repeat.</Empty> : (
          <ul className="w-bills">{bills.map(({ bill: b, paid, tone, label }, i) => (
            <li key={b._id ?? i} data-paid={paid || undefined}>
              <b aria-hidden>{b.dueDay ?? '·'}</b><span><strong>{b.name}</strong><small>{b.category}{b.dueDay ? `, day ${b.dueDay}` : ''}</small></span><Pill tone={tone}>{label}</Pill><strong>{money(b.amount)}</strong>
              {!paid && <button type="button" className="a-btn" onClick={() => pay(b)}><Check size={16} /> Pay</button>}
            </li>
          ))}</ul>
        )}
      </Card>
    </div>
  );
}

const Person = ({ name, note }: { name: string; note?: ReactNode }) => <span className="w-person"><i aria-hidden>{name.charAt(0).toUpperCase()}</i><span><strong>{name}</strong>{note && <small>{note}</small>}</span></span>;

export function People() {
  const w = useWallet();
  const { months, money } = w;
  const { confirm } = useFeedback();
  const [show, setShow] = useState<'open' | 'done'>('open'), [who, setWho] = useState('');
  const [today] = useState(() => Date.now());
  // An open loan is copied into each new month; only its newest copy counts.
  const seen = new Set<string>();
  const loans = [...months].reverse().flatMap((m) => (m.loans ?? []).map((l) => ({ l, m }))).filter(({ l }) => { const k = `${l.personName.trim().toLowerCase()}|${l.amount}|${+new Date(l.date)}`; return !seen.has(k) && seen.add(k); });
  const debts = [...months].reverse().flatMap((m) => (m.borrowedDebts ?? []).map((d) => ({ d, m })));
  const isOpen = (x: { status: string }) => x.status === 'Pending' || x.status === 'Active';
  const owed = loans.filter((x) => isOpen(x.l)), owing = debts.filter((x) => isOpen(x.d));
  const lent = L.sum(owed, (x) => x.l.amount), borrowed = L.sum(owing, (x) => x.d.amount), back = L.sum(loans.filter((x) => !isOpen(x.l)), (x) => x.l.amount);
  const late = (d?: string) => !!d && +new Date(d) < today - 864e5;
  const people = new Map<string, { name: string; net: number }>();
  const count = (name: string, n: number) => { const k = name.trim().toLowerCase(); people.set(k, { name, net: (people.get(k)?.net ?? 0) + n }); };
  owed.forEach((x) => count(x.l.personName, x.l.amount)); owing.forEach((x) => count(x.d.personName, -x.d.amount));
  const match = (x: { status: string; personName: string; notes?: string }) => isOpen(x) === (show === 'open') && `${x.personName} ${x.notes ?? ''}`.toLowerCase().includes(who.toLowerCase());
  const remind = (l: L.Loan) => open(`https://wa.me/?text=${encodeURIComponent(`Salam ${l.personName} bhai, hope you are well! Just a gentle reminder regarding the ৳${l.amount.toLocaleString()} lent on ${new Date(l.date).toLocaleDateString('en-GB')}. Please let me know whenever convenient. Thanks!`)}`, '_blank', 'noopener');
  const status = (x: { status: string; dueDate?: string }, done?: string) => (isOpen(x) ? <Pill tone={late(x.dueDate) ? 'bad' : 'warn'}>{late(x.dueDate) ? 'Late' : 'Open'}</Pill> : <Pill tone="good">Settled{done ? ` ${L.showDate(done)}` : ''}</Pill>);
  return (
    <div className="w-page">
      <Facts items={[
        { label: 'Others owe you', value: money(lent), note: `${owed.length} open`, icon: HandCoins }, { label: 'You owe', value: money(borrowed), note: `${owing.length} open`, icon: Landmark },
        { label: 'Together', value: money(lent - borrowed), note: lent >= borrowed ? 'In your favour' : 'You owe more', tone: lent >= borrowed ? 'good' : 'warn', icon: Gauge }, { label: 'Came back so far', value: money(back), note: `${Math.round(L.share(back, back + lent))}% of all you lent`, icon: ShieldCheck },
      ]} />
      {people.size > 0 && <div className="w-people">{[...people.values()].sort((a, b) => Math.abs(b.net) - Math.abs(a.net)).map((p) => <button key={p.name} type="button" aria-pressed={who === p.name} onClick={() => setWho(who === p.name ? '' : p.name)}><Person name={p.name} note={p.net >= 0 ? `owes you ${money(p.net)}` : `you owe ${money(-p.net)}`} /></button>)}</div>}
      <div className="w-filters"><Choice label="Status" value={show} options={[{ id: 'open', label: 'Open' }, { id: 'done', label: 'Settled' }]} onChange={setShow} /><input type="search" placeholder="Search person or note" aria-label="Search person" value={who} onChange={(e) => setWho(e.target.value)} /></div>
      <Card title="Money lent" icon={HandCoins} intro="ধার দেওয়া টাকা। It leaves your balance until it comes back." tools={<button type="button" className="a-btn main" onClick={() => F.loanForm(w)}><Plus size={17} /> Lend money</button>}>
        <Table head={['Person', 'Amount', 'Given', 'Due', 'Status', '']} empty={show === 'open' ? 'Nobody owes you money.' : 'Nothing settled yet.'} rows={loans.filter((x) => match(x.l)).map(({ l, m }, i) => ({ key: l._id ?? String(i), cells: [
          <Person key="p" name={l.personName} note={l.notes} />, <strong key="a">{money(l.amount)}</strong>, L.showDate(l.date), l.dueDate ? L.showDate(l.dueDate) : 'Not set', <span key="s">{status(l, l.returnedDate)}</span>,
          <RowTools key="t">
            <button type="button" className="a-btn" onClick={() => w.update({ loans: m.loans!.map((x) => (x === l ? { ...x, status: isOpen(l) ? 'Returned' : 'Pending', returnedDate: isOpen(l) ? L.dayKey() : undefined } : x)) }, isOpen(l) ? `${l.personName} returned ৳${l.amount.toLocaleString()}. It is back in your balance.` : 'Open again.', m)}>{isOpen(l) ? <><Check size={16} /> ফেরত পেয়েছি</> : <><RotateCcw size={15} /> Undo</>}</button>
            {isOpen(l) && <button type="button" className="a-icon" onClick={() => remind(l)} aria-label={`Remind ${l.personName} on WhatsApp`} title="Remind on WhatsApp"><MessageCircle size={16} /></button>}
            <button type="button" className="a-icon" onClick={() => F.loanForm(w, l)} aria-label={`Edit loan to ${l.personName}`}><Pencil size={15} /></button>
            <button type="button" className="a-icon danger" onClick={async () => { if (await confirm(`Delete the loan to ${l.personName}, in every month?`, 'Delete')) await w.loan(l, null, 'Deleted.'); }} aria-label={`Delete loan to ${l.personName}`}><Trash2 size={15} /></button>
          </RowTools>] }))} />
      </Card>
      <Card title="Money borrowed" icon={Landmark} intro="ধার নেওয়া টাকা। It is in your balance until you pay it back." tools={<button type="button" className="a-btn" onClick={() => F.debtForm(w)}><Plus size={17} /> Borrow money</button>}>
        <Table head={['Person', 'Amount', 'Borrowed', 'Pay back by', 'Status', '']} empty={show === 'open' ? 'You owe nobody money.' : 'Nothing settled yet.'} rows={debts.filter((x) => match(x.d)).map(({ d, m }, i) => ({ key: d._id ?? String(i), cells: [
          <Person key="p" name={d.personName} note={d.notes} />, <strong key="a">{money(d.amount)}</strong>, L.showDate(d.borrowedDate), d.dueDate ? L.showDate(d.dueDate) : 'Not set', <span key="s">{status(d, d.repaidDate)}</span>,
          <RowTools key="t">
            <button type="button" className="a-btn" onClick={() => w.update({ borrowedDebts: m.borrowedDebts!.map((x) => (x === d ? { ...x, status: isOpen(d) ? 'Repaid' : 'Active', repaidDate: isOpen(d) ? L.dayKey() : undefined } : x)) }, isOpen(d) ? 'ধার পরিশোধ হয়েছে। টাকা ব্যালেন্স থেকে কাটা হয়েছে।' : 'ধার আবার সক্রিয় হয়েছে।', m)}>{isOpen(d) ? <><Check size={16} /> ফেরত দিয়েছি</> : <><RotateCcw size={15} /> Undo</>}</button>
            <button type="button" className="a-icon danger" onClick={async () => { if (await confirm(`Delete the debt to ${d.personName}?`, 'Delete')) await w.update({ borrowedDebts: F.without(m.borrowedDebts, d) }, 'Deleted.', m); }} aria-label={`Delete debt to ${d.personName}`}><Trash2 size={15} /></button>
          </RowTools>] }))} />
      </Card>
    </div>
  );
}

export function Savings() {
  const w = useWallet();
  const { month: m, months, money } = w;
  const { confirm } = useFeedback();
  const [reserve, setReserve] = useState(6);
  const [now] = useState(() => Date.now());
  const goals = m.savingsGoals ?? [], assets = m.assets ?? [], owned = L.sum(assets, (a) => a.value), balance = L.balanceOf(m), t = L.totalsOf(months), need = t.avgSpent * reserve;
  const set = L.sum(goals, (g) => Math.min(g.current, g.target)), year = L.sum(assets, (a) => (a.value * (a.growthRate ?? 0)) / 100);
  const pace = (g: L.Goal) => {
    if (g.current >= g.target) return null;
    if (!g.deadline) return 'No date set';
    const left = (+new Date(g.deadline) - now) / (864e5 * 30.4);
    return left <= 0 ? `The date has passed, ${money(g.target - g.current)} short` : `Save ${money((g.target - g.current) / Math.max(1, left))} a month to have it by ${L.showDate(g.deadline)}`;
  };
  return (
    <div className="w-page">
      <Facts items={[
        { label: 'Net worth', value: money(balance + owned), note: 'Balance and assets', icon: Award }, { label: 'Assets', value: money(owned), note: year ? `${year > 0 ? '+' : ''}${money(year)} a year` : `${assets.length} saved`, icon: Briefcase },
        { label: 'Set aside for goals', value: money(set), note: `${money(Math.max(0, balance - set))} of your balance is free`, icon: PiggyBank }, { label: 'Lasts without income', value: L.showMonths(t.runway), note: 'At your average spending', icon: ShieldCheck },
      ]} />
      <Card title="Goals" icon={PiggyBank} tools={<button type="button" className="a-btn main" onClick={() => F.goalForm(w)}><Plus size={17} /> New goal</button>}>
        {!goals.length ? <Empty>No goals yet. Add something you are saving for.</Empty> : (
          <ul className="w-goals">{goals.map((g) => {
            const done = L.cap(L.share(g.current, g.target)), hint = pace(g);
            return (
              <li key={g._id ?? g.id ?? g.name}>
                <Meter label={<strong>{g.name}</strong>} value={done} tone={done >= 100 ? 'good' : ''} note={`${money(g.current)} of ${money(g.target)}`} />
                <p>{hint ?? <Pill tone="good">Reached</Pill>}</p>
                <RowTools>{hint && <button type="button" className="a-btn" onClick={() => F.fundForm(w, g)}><Plus size={16} /> Add money</button>}<button type="button" className="a-icon" onClick={() => F.goalForm(w, g)} aria-label={`Edit ${g.name}`}><Pencil size={15} /></button><button type="button" className="a-icon danger" onClick={async () => { if (await confirm(`Delete the goal "${g.name}"?`, 'Delete')) await w.update({ savingsGoals: goals.filter((x) => x !== g) }, 'Deleted.'); }} aria-label={`Delete ${g.name}`}><Trash2 size={15} /></button></RowTools>
              </li>
            );
          })}</ul>
        )}
      </Card>
      <Card title="Emergency fund" icon={ShieldCheck} intro="জরুরি তহবিল: enough to live on if your income stops">
        <Slider label="Months to cover" value={reserve} show={`${reserve} ${reserve === 1 ? 'month' : 'months'}`} min={1} max={12} step={1} onChange={setReserve} />
        <Meter label="Ready" value={need > 0 ? L.share(balance, need) : 100} tone={balance >= need ? 'good' : 'warn'} note={`${money(balance)} of ${money(need)}`} />
        <Note tone={balance >= need ? 'good' : 'warn'}>{balance >= need ? 'You are covered for this long.' : `${money(need - balance)} short.${t.avgSaved > 0 ? ` At your average of ${money(t.avgSaved)} saved a month, you get there in ${Math.ceil((need - balance) / t.avgSaved)} months.` : ''}`}</Note>
      </Card>
      <Card title="Assets" icon={Briefcase} intro="Bank deposits, investments, devices" tools={<button type="button" className="a-btn" onClick={() => F.assetForm(w)}><Plus size={17} /> Add asset</button>}>
        <Table head={['Name', 'Type', 'Value', 'Growth a year', '']} empty="No assets yet." rows={assets.map((a, i) => ({ key: a._id ?? a.id ?? String(i), cells: [<strong key="n">{a.name}</strong>, <span key="c" className="w-tag">{a.category}</span>, <strong key="v">{money(a.value)}</strong>, `${(a.growthRate ?? 0) > 0 ? '+' : ''}${a.growthRate ?? 0}%`,
          <RowTools key="t"><button type="button" className="a-icon" onClick={() => F.assetForm(w, a)} aria-label={`Edit ${a.name}`}><Pencil size={15} /></button><button type="button" className="a-icon danger" onClick={async () => { if (await confirm(`Delete "${a.name}"?`, 'Delete')) await w.update({ assets: assets.filter((x) => x !== a) }, 'Deleted.'); }} aria-label={`Delete ${a.name}`}><Trash2 size={15} /></button></RowTools>] }))} />
      </Card>
    </div>
  );
}
