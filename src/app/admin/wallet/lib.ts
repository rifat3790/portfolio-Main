/** Wallet data and every calculation that more than one tab uses. No React here. */

export interface Expense { _id?: string; description: string; amount: number; category: string; date: string }
export type Income = Expense;
export interface Loan { _id?: string; personName: string; amount: number; date: string; dueDate?: string; status: 'Pending' | 'Returned'; returnedDate?: string; notes?: string; isCarriedOver?: boolean; originalMonthName?: string }
export interface Debt { _id?: string; personName: string; amount: number; borrowedDate: string; dueDate?: string; status: 'Active' | 'Repaid'; repaidDate?: string; notes?: string }
export interface Expected { _id?: string; source: string; amount: number; expectedDate?: string; status: 'Pending' | 'Realized' | 'Cancelled'; notes?: string }
export interface Goal { _id?: string; id?: string; name: string; target: number; current: number; deadline?: string; category: string }
export interface Bill { _id?: string; name: string; amount: number; category: string; dueDay?: number }
export interface Asset { _id?: string; id?: string; name: string; category: string; value: number; growthRate?: number }
export interface Month {
  _id: string; monthName: string; salary: number; addon: number; bonus: number; createdAt: string;
  targetDailyCap?: number; categoryBudgets?: Record<string, number>; carriedOverSavings?: number;
  expenses: Expense[]; incomes?: Income[]; loans?: Loan[]; borrowedDebts?: Debt[]; potentialAddons?: Expected[];
  savingsGoals?: Goal[]; recurringBills?: Bill[]; assets?: Asset[];
}

export const CATEGORIES = ['Food', 'Travel', 'Rent', 'Utility', 'Gadgets', 'Server', 'Entertainment', 'Parents (Baba Ma)', 'Other'];
export const INCOME_TYPES = ['Salary', 'Freelance', 'Bonus', 'Other'];
const DEFAULT_BUDGETS: Record<string, number> = { Food: 4500, Travel: 500, Rent: 4000, Utility: 1000, Gadgets: 1, Server: 500, Entertainment: 500, 'Parents (Baba Ma)': 15000, Other: 500 };

export const sum = <T,>(list: T[] | undefined, pick: (x: T) => number) => (list ?? []).reduce((n, x) => n + (pick(x) || 0), 0);
export const amounts = (list?: { amount: number }[]) => sum(list, (x) => x.amount);
export const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
export const cap = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

/* ---------- Dates ---------- */

/** A day as 2026-12-31 in the time zone of this device. */
export const dayKey = (d: Date | string | number = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const showDate = (d?: string) => {
  const x = new Date(d ?? '');
  if (isNaN(+x)) return 'No date';
  return x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(x.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
};
/** How far along a month is. A finished month counts all of its days. */
export function daysOf(m?: Month) {
  const now = new Date();
  const start = new Date(`1 ${m?.monthName ?? ''}`);
  const valid = !isNaN(+start);
  const [year, month] = valid ? [start.getFullYear(), start.getMonth()] : [now.getFullYear(), now.getMonth()];
  const total = new Date(year, month + 1, 0).getDate();
  const current = year === now.getFullYear() && month === now.getMonth();
  const elapsed = current ? now.getDate() : total;
  return { year, month, total, elapsed, current, left: current ? total - elapsed + 1 : 0 };
}

/* ---------- One month ---------- */

// A month has base amounts and income entries; the server adds both when it carries the balance over.
export const salaryOf = (m: Month) => (m.salary || 0) + amounts(m.incomes?.filter((i) => i.category === 'Salary'));
export const addonOf = (m: Month) => (m.addon || 0) + amounts(m.incomes?.filter((i) => i.category === 'Freelance' || i.category === 'Other'));
export const bonusOf = (m: Month) => (m.bonus || 0) + amounts(m.incomes?.filter((i) => i.category === 'Bonus'));
export const openingOf = (m: Month) => m.carriedOverSavings || 0;
export const borrowedOf = (m: Month) => amounts(m.borrowedDebts?.filter((b) => b.status === 'Active'));
export const expectedOf = (m: Month) => amounts(m.potentialAddons?.filter((p) => p.status === 'Pending'));
/** Money earned this month, with borrowed money that is still in hand. */
export const incomeOf = (m: Month) => (m.salary || 0) + (m.addon || 0) + (m.bonus || 0) + amounts(m.incomes) + borrowedOf(m);
export const spentOf = (m: Month) => amounts(m.expenses);
export const pendingLoans = (m?: Month) => (m?.loans ?? []).filter((l) => l.status === 'Pending');
export const lentOf = (m: Month) => amounts(pendingLoans(m));
export const returnedOf = (m: Month) => amounts(m.loans?.filter((l) => l.status === 'Returned'));
/** What is really available: opening balance + income - spending - money lent out. */
export const balanceOf = (m: Month) => openingOf(m) + incomeOf(m) - spentOf(m) - lentOf(m);
export const rateOf = (m: Month) => Math.max(0, share(balanceOf(m), incomeOf(m) + openingOf(m)));
export const spentOn = (m: Month | undefined, cat: string) => amounts(m?.expenses.filter((e) => e.category === cat));
export const budgetsOf = (m?: Month) => (m?.categoryBudgets && Object.keys(m.categoryBudgets).length ? m.categoryBudgets : DEFAULT_BUDGETS);
export type Tone = 'good' | 'warn' | 'bad' | '';
/** The month of today, or the newest one. */
export const currentOf = (months: Month[]) => months.find((m) => daysOf(m).current) ?? months.at(-1);

/* ---------- Bills, limits and what is safe to spend ---------- */

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** A bill is paid once the month has a spending entry with its name. */
export function billsOf(m: Month) {
  const d = daysOf(m), today = new Date().getDate();
  return (m.recurringBills ?? []).map((bill) => {
    const paid = m.expenses.find((e) => same(e.description, bill.name));
    const wait = bill.dueDay && d.current ? Math.min(bill.dueDay, d.total) - today : null;
    const tone: Tone = paid ? 'good' : wait === null ? '' : wait < 0 ? 'bad' : wait <= 3 ? 'warn' : '';
    const label = paid ? `Paid ${showDate(paid.date)}` : wait === null ? 'Not paid' : wait < 0 ? `${-wait} ${wait === -1 ? 'day' : 'days'} late` : wait === 0 ? 'Due today' : `Due in ${wait} ${wait === 1 ? 'day' : 'days'}`;
    return { bill, paid: !!paid, wait, tone, label };
  }).sort((a, b) => Number(a.paid) - Number(b.paid) || (a.bill.dueDay ?? 32) - (b.bill.dueDay ?? 32));
}
/** Limits of the month. Own categories count under Utility, so the rows add up to everything spent. */
export function limitsOf(m: Month) {
  const budgets = budgetsOf(m);
  return CATEGORIES.map((cat) => ({ cat, limit: budgets[cat] ?? 5000, spent: amounts(m.expenses.filter((e) => (CATEGORIES.includes(e.category) ? e.category : 'Utility') === cat)) }));
}
export function planOf(m: Month) {
  const d = daysOf(m), limits = limitsOf(m), limit = sum(limits, (l) => l.limit), spent = spentOf(m), balance = balanceOf(m);
  const bills = billsOf(m), unpaid = sum(bills.filter((b) => !b.paid), (b) => b.bill.amount), fixed = amounts(m.expenses.filter((e) => m.recurringBills?.some((b) => same(b.name, e.description))));
  const daily = (spent - fixed) / d.elapsed, rest = Math.max(0, d.left - 1) * daily + (d.current ? unpaid : 0);
  return { ...d, limit, limits, spent, balance, unpaid, daily, used: share(spent, limit), safe: d.left ? Math.max(0, Math.min(balance, limit - spent) - unpaid) / d.left : 0, endSpent: spent + rest, endBalance: balance - rest };
}

export interface Insight { tone: Tone; text: string; tab?: string }
/** Things worth knowing now, worked out from the records. The most urgent come first. */
export function insightsOf(m: Month, months: Month[], money: (n: number) => string): Insight[] {
  const p = planOf(m), out: Insight[] = [], now = Date.now(), before = months.slice(0, months.indexOf(m));
  const late = p.current ? billsOf(m).filter((b) => !b.paid && b.wait !== null && b.wait <= 3) : [];
  if (late.length) out.push({ tone: late.some((b) => b.wait! < 0) ? 'bad' : 'warn', text: `${late.map((b) => `${b.bill.name} (${b.label.toLowerCase()})`).join(', ')}: ${money(sum(late, (b) => b.bill.amount))} to pay.`, tab: 'bills' });
  const overdue = pendingLoans(m).filter((l) => l.dueDate && +new Date(l.dueDate) < now - 864e5);
  if (overdue.length) out.push({ tone: 'bad', text: `${overdue.map((l) => l.personName).join(', ')} should have returned ${money(amounts(overdue))} by now.`, tab: 'people' });
  const owe = months.flatMap((x) => x.borrowedDebts ?? []).filter((x) => x.status === 'Active' && x.dueDate && +new Date(x.dueDate) < now + 7 * 864e5);
  if (owe.length) out.push({ tone: 'warn', text: `Pay ${money(amounts(owe))} back to ${owe.map((x) => x.personName).join(', ')} soon.`, tab: 'people' });
  const over = p.limits.filter((l) => l.spent > l.limit);
  if (over.length) out.push({ tone: 'bad', text: `Over the limit: ${over.map((l) => `${l.cat} by ${money(l.spent - l.limit)}`).join(', ')}.`, tab: 'budget' });
  if (p.current && p.elapsed >= 5) {
    const soon = p.limits.filter((l) => l.spent <= l.limit && l.spent >= l.limit * 0.6 && (l.spent / p.elapsed) * p.total > l.limit * 1.05);
    if (soon.length) out.push({ tone: 'warn', text: `${soon.map((l) => l.cat).join(' and ')} will pass the limit at this pace.`, tab: 'budget' });
  }
  const seen = new Map<string, number>();
  m.expenses.forEach((e) => { const k = `${e.description.trim().toLowerCase()}|${e.amount}|${dayKey(e.date)}`; seen.set(k, (seen.get(k) ?? 0) + 1); });
  const twice = m.expenses.filter((e, i) => (seen.get(`${e.description.trim().toLowerCase()}|${e.amount}|${dayKey(e.date)}`) ?? 0) > 1 && m.expenses.findIndex((x) => x.description === e.description && x.amount === e.amount) === i);
  if (twice.length) out.push({ tone: 'warn', text: `Entered twice on the same day? ${twice.map((e) => `${e.description} ${money(e.amount)}`).join(', ')}.` });
  if (before.length) {
    const usual = (c: string) => sum(before, (x) => spentOn(x, c)) / before.length;
    const up = CATEGORIES.map((c) => ({ c, more: spentOn(m, c) - usual(c), usual: usual(c) })).filter((x) => x.usual > 0 && x.more > Math.max(500, x.usual * 0.3)).sort((a, b) => b.more - a.more)[0];
    if (up) out.push({ tone: 'warn', text: `${up.c} is ${money(up.more)} above your usual ${money(up.usual)}.`, tab: 'budget' });
    const saved = CATEGORIES.map((c) => ({ c, less: usual(c) - spentOn(m, c) })).sort((a, b) => b.less - a.less)[0];
    if (!p.current && saved.less > 500) out.push({ tone: 'good', text: `You spent ${money(saved.less)} less than usual on ${saved.c}.` });
  }
  if (p.current && p.spent) out.push({ tone: p.endBalance >= 0 ? 'good' : 'bad', text: `At this pace the month ends with ${money(p.endBalance)}, after ${money(p.endSpent)} of spending.` });
  return out;
}

/* ---------- Typed entries: "tea 30, bus 40 yesterday, +bonus 5k" ---------- */

const WORDS: [RegExp, string][] = [
  [/cha\b|tea|coffee|nasta|snack|lunch|dinner|breakfast|food|mess|bazar|grocer|rice|biriyani|burger|pizza|restaurant|চা|নাস্তা|খাবার|বাজার|ভাত/, 'Food'],
  [/bus|rickshaw|riksha|cng|uber|pathao|train|fuel|travel|transport|fare|bhara|বাস|রিকশা|ভাড়া/, 'Travel'], [/rent|basa|বাসা/, 'Rent'],
  [/wi-?fi|internet|electric|current|gas\b|water|recharge|mobile bill|বিদ্যুৎ|রিচার্জ/, 'Utility'], [/domain|hosting|server|vercel|aws|api\b|subscription/, 'Server'],
  [/phone|laptop|mouse|keyboard|headphone|charger|cable|gadget/, 'Gadgets'], [/movie|cinema|game|netflix|spotify|tour/, 'Entertainment'], [/baba|\bma\b|parents|family|বাবা|মা\b/, 'Parents (Baba Ma)'],
];
export function guessCategory(text: string, months: Month[]) {
  const all = months.flatMap((m) => m.expenses).reverse();
  return (all.find((e) => same(e.description, text)) ?? all.find((e) => text.length > 3 && e.description.toLowerCase().includes(text.toLowerCase())))?.category ?? WORDS.find(([r]) => r.test(text.toLowerCase()))?.[1] ?? 'Other';
}
export function readEntries(input: string, months: Month[]): (Expense & { income: boolean })[] {
  const latin = input.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 0x9e6));
  return latin.split(/,(?!\d{3}(?:\D|$))|[;\n]/).flatMap((part) => {
    const income = /^\s*\+/.test(part), old = /\b(yesterday|gotokal|kalke)\b|গতকাল/i;
    let rest = part.replace(/^\s*\+/, '');
    const day = new Date();
    if (old.test(rest)) { day.setDate(Math.max(1, day.getDate() - 1)); rest = rest.replace(old, ''); }
    const found = [...rest.matchAll(/৳?\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b)?\s*(?:tk\b|taka\b|টাকা|৳)?/gi)].at(-1);
    const amount = found ? Number(found[1].replace(/,/g, '')) * (found[2] ? 1000 : 1) : 0;
    const name = found ? `${rest.slice(0, found.index)} ${rest.slice(found.index + found[0].length)}`.replace(/\s+/g, ' ').trim() : '';
    if (!amount || !name) return [];
    const description = name[0].toUpperCase() + name.slice(1);
    return [{ description, amount, income, date: dayKey(day), category: income ? (/salary|বেতন/i.test(name) ? 'Salary' : /bonus/i.test(name) ? 'Bonus' : 'Freelance') : guessCategory(name, months) }];
  });
}
/** What is bought most often, with the last price. */
export function habitsOf(months: Month[]) {
  const map = new Map<string, { e: Expense; n: number }>();
  months.flatMap((m) => m.expenses).forEach((e) => { const k = e.description.trim().toLowerCase(); map.set(k, { e, n: (map.get(k)?.n ?? 0) + 1 }); });
  return [...map.values()].filter((x) => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 6).map((x) => x.e);
}

/* ---------- All months ---------- */

export function totalsOf(months: Month[]) {
  const last = months.at(-1);
  const income = sum(months, incomeOf), spent = sum(months, spentOf), n = Math.max(1, months.length);
  const balance = last ? balanceOf(last) : 0;
  return {
    last, income, spent, balance, gross: income - spent, lent: last ? lentOf(last) : 0, returned: sum(months, returnedOf),
    avgIncome: income / n, avgSpent: spent / n, avgSaved: (income - spent) / n, runway: spent > 0 ? balance / (spent / n) : Infinity,
  };
}
export const showMonths = (n: number) => (Number.isFinite(n) ? `${n.toFixed(1)} months` : 'No spending yet');

/** Value after some years with a monthly deposit, at a yearly growth of `yearly` (0.05 is 5%). */
export const grow = (start: number, monthly: number, yearly: number, years: number) => {
  const r = (1 + yearly) ** (1 / 12) - 1, n = years * 12;
  return start * (1 + r) ** n + monthly * (((1 + r) ** n - 1) / r);
};

export const byCategory = (expenses: Expense[]) => {
  const map = new Map<string, number>();
  expenses.forEach((e) => map.set(e.category || 'Other', (map.get(e.category || 'Other') ?? 0) + (e.amount || 0)));
  return [...map].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
};

/* ---------- Files ---------- */

function save(name: string, type: string, content: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
/** Quotes a cell, and stops a spreadsheet from running text that looks like a formula. */
const cell = (v: unknown) => { const s = String(v ?? ''); return typeof v === 'number' ? s : `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
const csv = (rows: unknown[][]) => `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\n')}`;
const fullDate = (d?: string) => (d ? new Date(d).toLocaleDateString('en-GB') : '');
const expenseRow = (e: Expense) => [fullDate(e.date), e.category, e.description, e.amount];
const loanRow = (l: Loan) => [l.personName, l.amount, fullDate(l.date), fullDate(l.dueDate), l.status, fullDate(l.returnedDate), l.notes];
const LOAN_HEAD = ['Person', 'Amount', 'Given', 'Due', 'Status', 'Returned', 'Notes'];

export const backup = (months: Month[]) => save(`Wallet_Backup_${dayKey()}.json`, 'application/json', JSON.stringify(months, null, 2));
export const monthCsv = (m: Month) => save(`Wallet_${m.monthName.replace(/\s+/g, '_')}.csv`, 'text/csv;charset=utf-8', csv([
  ['Month', m.monthName], ['Salary', salaryOf(m)], ['Add-on', addonOf(m)], ['Bonus', bonusOf(m)], ['Total income', incomeOf(m)], ['Total spent', spentOf(m)],
  ['Lent out', lentOf(m)], ['Returned', returnedOf(m)], ['Balance', balanceOf(m)], [],
  ['Date', 'Category', 'Description', 'Amount'], ...m.expenses.map(expenseRow), [], LOAN_HEAD, ...(m.loans ?? []).map(loanRow),
]));
export const allCsv = (months: Month[]) => save(`Wallet_All_Months_${dayKey()}.csv`, 'text/csv;charset=utf-8', csv([
  ['Month', 'Salary', 'Add-on', 'Bonus', 'Income', 'Spent', 'Balance', 'Savings rate %'],
  ...months.map((m) => [m.monthName, salaryOf(m), addonOf(m), bonusOf(m), incomeOf(m), spentOf(m), balanceOf(m), Number(rateOf(m).toFixed(1))]),
  [], ['Month', 'Date', 'Category', 'Description', 'Amount'], ...months.flatMap((m) => m.expenses.map((e) => [m.monthName, ...expenseRow(e)])),
  [], ['Month', ...LOAN_HEAD], ...months.flatMap((m) => (m.loans ?? []).map((l) => [m.monthName, ...loanRow(l)])),
]));

const safe = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const taka = (n: number) => `৳${Math.round(n || 0).toLocaleString()}`;
/** Opens the print window, where the statement can be saved as a PDF. */
function print(title: string, facts: [string, string][], tables: { title: string; head: string[]; rows: string[][] }[]) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  document.body.append(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(`<!doctype html><meta charset="utf-8"><title>${safe(title)}</title><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box;margin:0}body{color:#2a0716;font:12px/1.5 system-ui,sans-serif;print-color-adjust:exact;-webkit-print-color-adjust:exact}
    header{display:flex;justify-content:space-between;align-items:end;padding-bottom:14px;border-bottom:3px solid #b98a3e}h1{font-size:22px}h2{margin:26px 0 8px;font-size:14px}
    dl{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:18px}dl div{padding:10px 12px;border-radius:8px;background:#f5eef3}dt{color:#6d4658;font-size:10px}dd{font-size:15px;font-weight:700}
    table{width:100%;border-collapse:collapse}th{color:#6d4658;font-size:10px;text-align:left}td,th{padding:7px 8px 7px 0;border-bottom:1px solid #e4d8e0}tr{break-inside:avoid}:is(td,th):last-child{padding-right:0;text-align:right}footer{margin-top:28px;color:#6d4658;font-size:10px}
    </style><header><h1>${safe(title)}</h1><span>Rifat, personal wallet</span></header>
    <dl>${facts.map(([k, v]) => `<div><dt>${safe(k)}</dt><dd>${safe(v)}</dd></div>`).join('')}</dl>
    ${tables.map((t) => `<h2>${safe(t.title)}</h2>${t.rows.length ? `<table><tr>${t.head.map((h) => `<th>${safe(h)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${safe(c)}</td>`).join('')}</tr>`).join('')}</table>` : '<p>No records.</p>'}`).join('')}
    <footer>Made on ${fullDate(new Date().toISOString())}</footer>`);
  doc.close();
  setTimeout(() => { frame.contentWindow!.focus(); frame.contentWindow!.print(); setTimeout(() => frame.remove(), 1000); }, 250);
}
export const monthPdf = (m: Month) => print(`Statement, ${m.monthName}`, [
  ['Opening balance', taka(openingOf(m))], ['Income', taka(incomeOf(m))], ['Spent', taka(spentOf(m))], ['Balance', taka(balanceOf(m))],
  ['Salary', taka(salaryOf(m))], ['Add-on', taka(addonOf(m))], ['Lent out', taka(lentOf(m))], ['Returned', taka(returnedOf(m))],
], [
  { title: 'Spending', head: ['Date', 'Category', 'Description', 'Amount'], rows: m.expenses.map((e) => [fullDate(e.date), e.category, e.description, taka(e.amount)]) },
  { title: 'Money lent', head: ['Person', 'Given', 'Due', 'Status', 'Amount'], rows: (m.loans ?? []).map((l) => [l.personName, fullDate(l.date), fullDate(l.dueDate), l.status, taka(l.amount)]) },
]);
export function allPdf(months: Month[]) {
  const t = totalsOf(months);
  print('Statement, all months', [['Income', taka(t.income)], ['Spent', taka(t.spent)], ['Saved', taka(t.gross)], ['Savings rate', `${share(t.gross, t.income).toFixed(1)}%`]], [
    { title: 'Month by month', head: ['Month', 'Salary', 'Add-on', 'Bonus', 'Income', 'Spent', 'Balance'], rows: months.map((m) => [m.monthName, ...[salaryOf(m), addonOf(m), bonusOf(m), incomeOf(m), spentOf(m), balanceOf(m)].map(taka)]) },
  ]);
}
