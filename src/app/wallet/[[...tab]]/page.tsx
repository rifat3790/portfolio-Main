import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { dataFor } from '@/lib/admin-data';
import { verifyToken } from '@/lib/auth';
import { isWalletTab } from '../../admin/wallet/tabs';
import WalletApp from '../WalletApp';
import '../../admin/admin.css';

export const metadata: Metadata = {
  title: 'Personal Wallet',
  robots: { index: false, follow: false },
  manifest: '/wallet-manifest.json',
  icons: { icon: '/wallet-icon.png', apple: '/wallet-icon.png' },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Wallet' },
};

export default async function WalletPage({ params }: { params: Promise<{ tab?: string[] }> }) {
  const [part, ...more] = (await params).tab ?? [];
  if (more.length || (part && !isWalletTab(part))) redirect('/wallet');
  const token = (await cookies()).get('admin_token')?.value;
  const unlocked = !!token && !!verifyToken(token)?.isAdmin;
  return <div className="admin w-standalone"><WalletApp unlocked={unlocked} data={unlocked ? dataFor('wallet', false) : {}} /></div>;
}
