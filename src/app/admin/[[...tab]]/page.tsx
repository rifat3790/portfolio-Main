import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { dataFor } from '@/lib/admin-data';
import { verifyToken } from '@/lib/auth';
import { NAV, SETTINGS } from '../config';
import Dashboard from '../Dashboard';
import { isWalletTab } from '../wallet/tabs';

type Props = { params: Promise<{ tab?: string[] }> };
const TABS = NAV.flatMap((g) => g.items);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).tab?.[0] ?? 'overview';
  return { title: `${TABS.find((t) => t.id === id)?.label ?? 'Admin'}, admin` };
}

/** Every tab has its own address: /admin, /admin/projects, /admin/wallet/analytics. */
export default async function AdminPage({ params }: Props) {
  const token = (await cookies()).get('admin_token')?.value;
  if (!token || !verifyToken(token)?.isAdmin) redirect('/admin/login');
  const [tab = 'overview', part, ...more] = (await params).tab ?? [];
  if (!TABS.some((t) => t.id === tab) || more.length || (part && !(tab === 'wallet' && isWalletTab(part)))) redirect(tab === 'wallet' ? '/admin/wallet' : '/admin');
  return <Dashboard data={dataFor(tab, tab in SETTINGS)} />;
}
