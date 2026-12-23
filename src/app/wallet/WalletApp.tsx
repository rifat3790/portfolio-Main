'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState, type FormEvent } from 'react';
import { Download, Lock } from 'lucide-react';
import { FeedbackProvider, LoadState, offer, useFeedback } from '../admin/ui';

const WalletPanel = dynamic(() => import('../admin/wallet/Wallet'), { loading: () => <LoadState error="" retry={() => {}} /> });

interface InstallEvent extends Event { prompt: () => Promise<void> }

function Wallet({ unlocked }: { unlocked: boolean }) {
  const { toast } = useFeedback();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    // Earlier versions kept the password in the browser; remove it.
    localStorage.removeItem('wallet_mobile_pin');
    localStorage.removeItem('wallet_mobile_auth');
    const keep = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    addEventListener('beforeinstallprompt', keep);
    return () => removeEventListener('beforeinstallprompt', keep);
  }, []);

  const unlock = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const password = new FormData(e.currentTarget).get('password');
    const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }).catch(() => null);
    if (res?.ok) return location.reload();
    setError(res?.status === 401 ? 'That password is wrong.' : 'No connection to the server.');
    setBusy(false);
  };
  const lock = async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (res?.ok) location.reload();
    else toast('Could not lock the wallet. Check your connection.', 'error');
  };
  const installButton = install && <button type="button" className="a-btn" onClick={() => { void install.prompt(); setInstall(null); }}><Download size={17} /> Install app</button>;
  // eslint-disable-next-line @next/next/no-img-element
  const logo = <img src="/wallet-icon.png" alt="" width={64} height={64} />;

  if (!unlocked) {
    return (
      <main className="a-login">
        <form onSubmit={unlock} className="a-card">
          {logo}
          <h1>Personal Wallet</h1>
          <p className="a-muted">Enter your admin password to open it.</p>
          <div className="a-field"><label className="a-label" htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required autoFocus /></div>
          {error && <p className="a-error" role="alert">{error}</p>}
          <button className="a-btn main" disabled={busy}>{busy ? 'Opening' : 'Open wallet'}</button>
          {installButton}
        </form>
      </main>
    );
  }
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
