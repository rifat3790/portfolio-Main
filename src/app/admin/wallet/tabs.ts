import { ArrowLeftRight, BarChart3, Bell, CalendarDays, CalendarRange, HandCoins, PiggyBank, ReceiptText, Rocket, Sliders, type LucideIcon } from 'lucide-react';

/** `latest` tabs always show the newest month: what they hold is carried along from month to month. */
export const WALLET_TABS: { id: string; label: string; icon: LucideIcon; intro: string; latest?: boolean }[] = [
  { id: 'month', label: 'Month', icon: CalendarDays, intro: 'Money in, money out, and what you can still spend.' },
  { id: 'months', label: 'All months', icon: CalendarRange, intro: 'What each month cost, and your highest and lowest ones.', latest: true },
  { id: 'budget', label: 'Budget', icon: Sliders, intro: 'Limits, pace and how you divide your income.' },
  { id: 'bills', label: 'Bills', icon: ReceiptText, intro: 'What has to be paid each month, and when.', latest: true },
  { id: 'people', label: 'Loans', icon: HandCoins, intro: 'Who owes you, and whom you owe.', latest: true },
  { id: 'savings', label: 'Savings', icon: PiggyBank, intro: 'Goals, emergency fund and everything you own.', latest: true },
  { id: 'reports', label: 'Reports', icon: BarChart3, intro: 'Totals, averages and where your money comes from and goes.', latest: true },
  { id: 'records', label: 'Records', icon: ArrowLeftRight, intro: 'Search every entry you ever made.', latest: true },
  { id: 'planner', label: 'Planner', icon: Rocket, intro: 'Change a number and see your future money.', latest: true },
  { id: 'alerts', label: 'Notifications', icon: Bell, intro: 'Reports by email and Telegram.', latest: true },
];
export const isWalletTab = (id: string) => WALLET_TABS.some((t) => t.id === id);
