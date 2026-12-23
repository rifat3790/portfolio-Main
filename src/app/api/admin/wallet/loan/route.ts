import { adminRoute, UserError } from '@/lib/api';
import { syncAndCascadeWalletMonths } from '@/lib/walletAutoMonth';
import WalletMonth from '@/models/WalletMonth';

interface Loan { personName: string; amount: number; date: string | Date; dueDate?: string | Date; notes?: string }
const keyOf = (l: Loan) => `${String(l.personName).trim().toLowerCase()}|${Number(l.amount)}|${+new Date(l.date)}`;

/** An open loan is copied into every later month, so an edit or a removal has to reach all copies at once. */
export const POST = adminRoute(async (req) => {
  const { loan, change } = (await req.json()) as { loan: Loan; change: Partial<Loan> | null };
  if (!loan?.personName || !loan.date) throw new UserError('That loan was not found.');
  if (change && (!change.personName || !(Number(change.amount) >= 0) || isNaN(+new Date(change.date ?? '')))) throw new UserError('Fill in the person, amount and date.');
  const key = keyOf(loan);
  const months = await WalletMonth.find({ 'loans.0': { $exists: true } });
  await Promise.all(months.filter((m) => m.loans.some((l: Loan) => keyOf(l) === key)).map((m) => {
    if (change) m.loans.forEach((l: Loan) => { if (keyOf(l) === key) Object.assign(l, { personName: change.personName, amount: Number(change.amount), date: change.date, dueDate: change.dueDate || undefined, notes: change.notes ?? '' }); });
    else m.loans = m.loans.filter((l: Loan) => keyOf(l) !== key);
    return m.save();
  }));
  return syncAndCascadeWalletMonths();
});
