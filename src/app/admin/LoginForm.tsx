'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Copy, Eye, EyeOff, Smartphone } from 'lucide-react';

type Step = { step: 'password' } | { step: 'code' } | { step: 'setup'; key: string; uri: string; qr: string; setup: string };

/** Password, then the code of the authenticator app. The first time it shows the QR code that connects the app. */
export default function LoginForm({ title, intro, email, logo, extra, onDone }: { title: string; intro: string; email?: boolean; logo?: ReactNode; extra?: ReactNode; onDone: () => void }) {
  const [at, setAt] = useState<Step>({ step: 'password' });
  const [account, setAccount] = useState<Record<string, string>>({});
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false), [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (body: Record<string, string>) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (data.success) return onDone();
      if (res.ok && data.step) setAt(data); else setError(data.error ?? 'Could not log in.');
    } catch {
      setError('No connection to the server.');
    }
    setCode('');
    setBusy(false);
  };
  const enter = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (at.step !== 'password') return void send({ ...account, code, ...(at.step === 'setup' && { setup: at.setup }) });
    const typed = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setAccount(typed);
    void send(typed);
  };
  const type = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 6);
    setCode(digits);
    if (digits.length === 6 && !busy) void send({ ...account, code: digits, ...(at.step === 'setup' && { setup: at.setup }) });
  };
  const back = () => { setAt({ step: 'password' }); setAccount({}); setCode(''); setError(''); };
  const copy = async (key: string) => { try { await navigator.clipboard.writeText(key); setCopied(true); } catch { setError('Could not copy. Select the key and copy it.'); } };

  return (
    <main className="a-login">
      <form onSubmit={enter} className="a-card">
        {logo}
        {at.step === 'password' ? (
          <>
            <h1>{title}</h1>
            <p className="a-muted">{intro}</p>
            {email && <div className="a-field"><label className="a-label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required autoFocus /></div>}
            <div className="a-field">
              <label className="a-label" htmlFor="password">Password</label>
              <div className="a-password">
                <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required autoFocus={!email} />
                <button type="button" className="a-icon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </div>
            </div>
          </>
        ) : (
          <>
            <h1>{at.step === 'setup' ? 'Connect your app' : 'Enter the code'}</h1>
            <p className="a-muted">{at.step === 'setup' ? 'Scan this with your authenticator app, then type the 6 digits it shows. Every login will ask for a code.' : 'Open your authenticator app and type the 6 digits for Rifat Admin.'}</p>
            {at.step === 'setup' && (
              <div className="a-setup">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={at.qr} alt="QR code for your authenticator app" width={196} height={196} />
                <a className="a-btn" href={at.uri}><Smartphone size={17} aria-hidden /> Open in the app on this phone</a>
                <p className="a-muted">Or type this key into the app:</p>
                <div><code>{at.key.match(/.{1,4}/g)!.join(' ')}</code><button type="button" className="a-icon" onClick={() => copy(at.key)} aria-label={copied ? 'Key copied' : 'Copy key'} title={copied ? 'Copied' : 'Copy key'}><Copy size={16} /></button></div>
              </div>
            )}
            <div className="a-field"><label className="a-label" htmlFor="code">6-digit code</label><input key={at.step} id="code" className="a-code" value={code} onChange={(e) => type(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="000000" required minLength={6} readOnly={busy} autoFocus /></div>
          </>
        )}
        {error && <p className="a-error" role="alert">{error}</p>}
        <button className="a-btn main" disabled={busy}>{busy ? 'Checking' : at.step === 'password' ? 'Continue' : 'Log in'} <ArrowRight size={18} /></button>
        {at.step === 'password' ? extra : <button type="button" className="a-btn" onClick={back}><ArrowLeft size={17} /> Back</button>}
      </form>
    </main>
  );
}
