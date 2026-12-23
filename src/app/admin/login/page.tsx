'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';

export default function AdminLogin() {
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      if (res.ok) return location.assign('/admin');
      setError((await res.json().catch(() => ({}))).error ?? 'Could not log in.');
    } catch {
      setError('No connection to the server.');
    }
    setBusy(false);
  };

  return (
    <main className="a-login">
      <form onSubmit={submit} className="a-card">
        <h1>Admin login</h1>
        <p className="a-muted">Manage projects, articles, messages and settings.</p>
        <div className="a-field"><label className="a-label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required autoFocus /></div>
        <div className="a-field">
          <label className="a-label" htmlFor="password">Password</label>
          <div className="a-password">
            <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required />
            <button type="button" className="a-icon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
        </div>
        {error && <p className="a-error" role="alert">{error}</p>}
        <button className="a-btn main" disabled={busy}>{busy ? 'Logging in' : 'Log in'} <ArrowRight size={18} /></button>
      </form>
    </main>
  );
}
