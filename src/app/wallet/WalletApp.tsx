'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Download, Lock } from 'lucide-react';
import LoginForm from '../admin/LoginForm';
import { FeedbackProvider, LoadState, offer, useFeedback } from '../admin/ui';

const WalletPanel = dynamic(() => import('../admin/wallet/Wallet'), { loading: () => <LoadState error="" retry={() => {}} /> });

interface InstallEvent extends Event { prompt: () => Promise<void> }

function Wallet({ unlocked }: { unlocked: boolean }) {
  const { toast } = useFeedback();
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    // Earlier versions kept the password in the browser; remove it.
    localStorage.removeItem('wallet_mobile_pin');
    localStorage.removeItem('wallet_mobile_auth');
    const keep = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    addEventListener('beforeinstallprompt', keep);
    return () => removeEventListener('beforeinstallprompt', keep);
  }, []);

  const lock = async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (res?.ok) location.reload();
    else toast('Could not lock the wallet. Check your connection.', 'error');
  };
  const installButton = install && <button type="button" className="a-btn" onClick={() => { void install.prompt(); setInstall(null); }}><Download size={17} /> Install app</button>;
  // eslint-disable-next-line @next/next/no-img-element
  const logo = <img src="/wallet-icon.png" alt="" width={64} height={64} />;

  if (!unlocked) return <LoginForm logo={logo} title="Personal Wallet" intro="Enter your admin password to open it." extra={installButton} onDone={() => location.reload()} />;
  return (
    <>
      <header className="w-top">{logo}<strong>Personal Wallet</strong>{installButton}<button type="button" className="a-icon" onClick={lock} aria-label="Lock wallet"><Lock size={18} /></button></header>
      <main className="w-body"><WalletPanel base="/wallet" /></main>
    </>
  );
}

export default function WalletApp({ data, ...props }: { unlocked: boolean; data: Record<string, Promise<unknown>> }) {
  useState(() => Object.entries(data).forEach(([path, d]) => offer(path, d)));
  return <FeedbackProvider><Wallet {...props} /></FeedbackProvider>;
}
