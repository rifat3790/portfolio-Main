import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import WalletApp from './WalletApp';
import '../admin/admin.css';

export const metadata: Metadata = {
  title: 'Personal Wallet',
  robots: { index: false, follow: false },
  manifest: '/wallet-manifest.json',
  icons: { icon: '/wallet-icon.png', apple: '/wallet-icon.png' },
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Wallet' },
};

export default async function WalletPage() {
  const token = (await cookies()).get('admin_token')?.value;
  return <div className="admin a-dark w-page"><WalletApp unlocked={!!token && !!verifyToken(token)?.isAdmin} /></div>;
}
