import type { Field, Values } from '../config';
import { CATEGORIES, INCOME_TYPES, budgetsOf, dayKey, type Asset, type Debt, type Expected, type Expense, type Goal, type Loan } from './lib';
import type { WalletState } from './parts';

/** Every form of the wallet. Pass the stored item to edit it, or leave it out to add one. */

const amount: Field = { name: 'amount', label: 'Amount (৳)', type: 'number', min: 0, required: true, half: true };
const notes: Field = { name: 'notes', label: 'Note' };
const day = (name: string, label: string, required = false): Field => ({ name, label, type: 'date', required, half: true });
const text = (v: unknown) => String(v ?? '').trim();
const num = (v: unknown) => Number(v) || 0;
const asDay = (v?: string) => (v ? dayKey(v) : '');

/** Replaces the item with the same id, or adds it at the end. */
const put = <T extends { _id?: string }>(list: T[] | undefined, item: T, old?: T) => (old ? (list ?? []).map((x) => (x === old || (x._id && x._id === old._id) ? item : x)) : [...(list ?? []), item]);
export const without = <T extends { _id?: string }>(list: T[] | undefined, item: T) => (list ?? []).filter((x) => x !== item && (!x._id || x._id !== item._id));

function entry(w: WalletState, kind: 'expenses' | 'incomes', old?: Expense, start?: Partial<Expense>) {
  const known = kind === 'expenses' ? CATEGORIES : INCOME_TYPES;
  const one = kind === 'expenses' ? 'spending' : 'income';
  const from = old ?? start;
  const listed = !from?.category || known.includes(from.category);
  w.form({
    title: old ? `Edit ${one}` : `Add ${one}`, action: old ? 'Save changes' : `Add ${one}`,
    values: { description: from?.description, amount: from?.amount, category: listed ? from?.category ?? (kind === 'expenses' ? 'Food' : 'Freelance') : 'Other', custom: listed ? '' : from?.category, date: asDay(from?.date) || dayKey() },
    fields: (v) => [
      { name: 'description', label: 'Description', required: true }, amount, day('date', 'Date', true),
      { name: 'category', label: 'Category', type: 'select', options: known, half: true },
      ...(v.category === 'Other' ? [{ name: 'custom', label: 'Own category name', half: true, hint: 'Leave empty to use Other.' } satisfies Field] : []),
    ],
    save: (v) => w.update({ [kind]: put(w.month[kind], { ...old, description: text(v.description), amount: num(v.amount), category: v.category === 'Other' ? text(v.custom) || 'Other' : text(v.category), date: text(v.date) || dayKey() }, old) }, old ? 'Changes saved.' : 'Added.'),
  });
}
export const expenseForm = (w: WalletState, old?: Expense, start?: Partial<Expense>) => entry(w, 'expenses', old, start);
export const incomeForm = (w: WalletState, old?: Expense) => entry(w, 'incomes', old);

export const loanForm = (w: WalletState, old?: Loan) => w.form({
  title: old ? 'Edit money lent' : 'Lend money (ধার দিন)', action: old ? 'Save changes' : 'Save loan',
  note: 'The amount leaves your balance until the person returns it.',
  values: { personName: old?.personName, amount: old?.amount, date: asDay(old?.date) || dayKey(), dueDate: asDay(old?.dueDate), notes: old?.notes },
  fields: () => [{ name: 'personName', label: 'Person', required: true, half: true }, amount, day('date', 'Given on', true), day('dueDate', 'Due on'), notes],
  save: (v) => {
    const next = { personName: text(v.personName), amount: num(v.amount), date: text(v.date), dueDate: text(v.dueDate) || undefined, notes: text(v.notes) };
    return old ? w.loan(old, next, 'Loan saved.') : w.update({ loans: [...(w.month.loans ?? []), { ...next, status: 'Pending' }] }, 'Loan saved.');
  },
});

export const debtForm = (w: WalletState) => w.form({
  title: 'Borrow money (ধার নিন)', action: 'Save and add to balance', note: 'এই টাকা সাথে সাথে আপনার মেইন ব্যালেন্সে যোগ হবে।',
  values: { borrowedDate: dayKey() },
  fields: () => [{ name: 'personName', label: 'Borrowed from', required: true, half: true }, amount, day('borrowedDate', 'Borrowed on', true), day('dueDate', 'Pay back by'), notes],
  save: (v) => w.update({ borrowedDebts: [...(w.month.borrowedDebts ?? []), { personName: text(v.personName), amount: num(v.amount), borrowedDate: text(v.borrowedDate), dueDate: text(v.dueDate) || undefined, status: 'Active', notes: text(v.notes) } satisfies Debt] }, 'Saved. The money is in your balance.'),
});

export const expectedForm = (w: WalletState) => w.form({
  title: 'Expected income (সম্ভাব্য ইনকাম)', action: 'Save', note: 'টাকা না আসা পর্যন্ত মেইন ব্যালেন্সে কোনো প্রভাব পড়বে না।',
  values: { expectedDate: dayKey() },
  fields: () => [{ name: 'source', label: 'Source', required: true }, amount, day('expectedDate', 'Expected on'), notes],
  save: (v) => w.update({ potentialAddons: [...(w.month.potentialAddons ?? []), { source: text(v.source), amount: num(v.amount), expectedDate: text(v.expectedDate) || dayKey(), status: 'Pending', notes: text(v.notes) } satisfies Expected] }, 'Saved. Your balance did not change.'),
});

export const arrivedForm = (w: WalletState, item: Expected) => w.form({
  title: `${item.source}: money arrived`, action: 'Add to balance', note: 'যত টাকা সত্যি পেয়েছেন ঠিক তত লিখুন। কম বা বেশি দুটোই হতে পারে।',
  values: { amount: item.amount },
  fields: () => [{ ...amount, label: 'Amount received (৳)' }],
  save: (v) => {
    const got = num(v.amount) || item.amount;
    return w.update({
      incomes: [...(w.month.incomes ?? []), { description: `Add-on Arrived: ${item.source}`, amount: got, category: 'Freelance', date: dayKey() }],
      potentialAddons: put(w.month.potentialAddons, { ...item, amount: got, status: 'Realized' }, item),
    }, 'Added to your income and balance.');
  },
});

export const goalForm = (w: WalletState, old?: Goal) => w.form({
  title: old ? 'Edit goal' : 'New savings goal', action: old ? 'Save changes' : 'Create goal',
  values: { name: old?.name, target: old?.target, current: old?.current ?? 0, deadline: asDay(old?.deadline) },
  fields: () => [{ name: 'name', label: 'Saving for', required: true }, { name: 'target', label: 'Target (৳)', type: 'number', min: 1, required: true, half: true }, { name: 'current', label: 'Saved so far (৳)', type: 'number', min: 0, half: true }, day('deadline', 'Needed by')],
  save: (v) => w.update({ savingsGoals: put(w.month.savingsGoals, { ...old, id: old?.id ?? crypto.randomUUID(), category: old?.category ?? 'Gadgets', name: text(v.name), target: num(v.target), current: num(v.current), deadline: text(v.deadline) || undefined }, old) }, 'Goal saved.'),
});

export const fundForm = (w: WalletState, goal: Goal) => w.form({
  title: `Add money to ${goal.name}`, action: 'Add money', note: 'This marks part of your balance as saved for the goal. The balance itself stays the same.',
  values: {}, fields: () => [amount],
  save: (v) => w.update({ savingsGoals: put(w.month.savingsGoals, { ...goal, current: goal.current + num(v.amount) }, goal) }, `Added to ${goal.name}.`),
});

export const assetForm = (w: WalletState, old?: Asset) => w.form({
  title: old ? 'Edit asset' : 'Add an asset', action: old ? 'Save changes' : 'Add asset',
  values: { name: old?.name, category: old?.category ?? 'Bank', value: old?.value, growthRate: old?.growthRate ?? 0 },
  fields: () => [
    { name: 'name', label: 'Name', required: true }, { name: 'category', label: 'Type', type: 'select', options: ['Bank', 'Cash', 'Gadget', 'Investment', 'Crypto', 'Other'], half: true },
    { name: 'value', label: 'Value (৳)', type: 'number', min: 0, required: true, half: true }, { name: 'growthRate', label: 'Growth in a year (%)', type: 'number', half: true, hint: 'Use a minus for things that lose value.' },
  ],
  save: (v) => w.update({ assets: put(w.month.assets, { ...old, id: old?.id ?? crypto.randomUUID(), name: text(v.name), category: text(v.category), value: num(v.value), growthRate: num(v.growthRate) }, old) }, 'Asset saved.'),
});

export const budgetForm = (w: WalletState) => w.form({
  title: 'Monthly limits', action: 'Save limits', note: 'You get a warning when a category passes its limit.',
  values: { cap: w.month.targetDailyCap || 2000, ...Object.fromEntries(CATEGORIES.map((c, i) => [`c${i}`, budgetsOf(w.month)[c] ?? 5000])) },
  fields: () => [...CATEGORIES.map((c, i): Field => ({ name: `c${i}`, label: `${c} (৳)`, type: 'number', min: 0, half: true })), { name: 'cap', label: 'Daily limit (৳)', type: 'number', min: 0, half: true, hint: 'Used in the Telegram reports.' }],
  save: (v) => w.update({ targetDailyCap: num(v.cap), categoryBudgets: { ...budgetsOf(w.month), ...Object.fromEntries(CATEGORIES.map((c, i) => [c, num(v[`c${i}`])])) } }, 'Limits saved.'),
});

export const billsForm = (w: WalletState) => w.form({
  title: 'Fixed monthly bills', action: 'Save bills', note: 'A bill counts as spending once you press Pay, or add spending with the same name.',
  values: { bills: (w.month.recurringBills ?? []).map((b) => ({ ...b })) },
  fields: () => [{ name: 'bills', label: 'Bill', type: 'list', fields: [{ name: 'name', label: 'Name', required: true, half: true }, { name: 'amount', label: 'Amount (৳)', type: 'number', min: 0, required: true, half: true }, { name: 'category', label: 'Category', type: 'select', options: CATEGORIES, half: true }, { name: 'dueDay', label: 'Due on day', type: 'number', min: 1, half: true, hint: '1 to 31. Leave empty if it has no fixed day.' }] }],
  save: (v) => w.update({ recurringBills: (v.bills as Values[]).map((b) => ({ ...b, name: text(b.name), amount: num(b.amount), category: text(b.category) || 'Utility', dueDay: num(b.dueDay) ? Math.min(31, Math.max(1, Math.round(num(b.dueDay)))) : undefined })) }, 'Bills saved.'),
});

export const settingsForm = (w: WalletState) => w.form({
  title: 'Edit month', action: 'Save changes', note: 'Base amounts are added to the income entries of the month.',
  values: { monthName: w.month.monthName, salary: w.month.salary, addon: w.month.addon, bonus: w.month.bonus },
  fields: () => [{ name: 'monthName', label: 'Month', required: true, hint: 'For example January 2027' }, ...(['salary', 'addon', 'bonus'] as const).map((name): Field => ({ name, label: `Base ${name === 'addon' ? 'add-on' : name} (৳)`, type: 'number', min: 0, half: true }))],
  save: (v) => w.update({ monthName: text(v.monthName), salary: num(v.salary), addon: num(v.addon), bonus: num(v.bonus) }, 'Month saved.'),
});
