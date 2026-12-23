'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useLayoutEffect, type CSSProperties, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { ArrowRight, Check, Copy, LoaderCircle, Menu, MessageCircle, Moon, Sun, X } from 'lucide-react';
import { Go } from './bits';

/* ---------- Visitor analytics ---------- */

function track(payload: Record<string, unknown>) {
  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}

export function PageviewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    // Wait until the page has settled so tracking never competes with loading.
    const timer = setTimeout(() => {
      track({ action: 'pageview', pageUrl: pathname });
      if (pathname.startsWith('/work/')) {
        const title = document.querySelector('h1 .sr')?.textContent ?? pathname;
        track({ action: 'click_project', pageUrl: pathname, metadata: { title } });
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [pathname]);
  return null;
}

/* ---------- Header ---------- */

export function ThemeToggle() {
  // Error pages are drawn in the browser without the script in the head, so set the theme here too.
  useLayoutEffect(() => {
    const root = document.documentElement;
    try { root.dataset.theme ??= localStorage.getItem('mode') === 'dark' ? 'dark' : 'light'; } catch {}
  }, []);
  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem('mode', next); } catch {}
    };
    if (!document.startViewTransition || !('motion' in root.dataset)) return apply();
    // The new colours spread out from the button.
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    root.style.setProperty('--from', `${left + width / 2}px ${top + height / 2}px`);
    root.dataset.spread = '';
    document.startViewTransition(apply).finished.finally(() => { delete root.dataset.spread; });
  };
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label="Switch between light and dark theme">
      <Sun size={18} className="when-dark" aria-hidden />
      <Moon size={18} className="when-light" aria-hidden />
    </button>
  );
}

export function MobileMenu({ links, children }: { links: { label: string; url: string }[]; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" className="icon-btn menu-btn" onClick={() => ref.current?.showModal()} aria-label="Open menu">
        <Menu size={20} aria-hidden />
      </button>
      <dialog ref={ref} className="menu" aria-label="Menu">
        <button type="button" className="icon-btn menu-close" onClick={close} aria-label="Close menu">
          <X size={20} aria-hidden />
        </button>
        <nav onClick={(e) => (e.target as HTMLElement).closest('a') && close()}>
          {links.map((l, i) => <Link key={l.url + l.label} href={l.url} style={{ '--i': i } as CSSProperties}>{l.label}</Link>)}
          <div className="menu-foot">{children}</div>
        </nav>
      </dialog>
    </>
  );
}

/* ---------- Work page: category filter ---------- */

export function WorkFilter({ categories, children }: { categories: { name: string; count: number }[]; children: ReactNode }) {
  const [active, setActive] = useState('');
  const total = categories.reduce((n, c) => n + c.count, 0);
  return (
    <div className="filterable">
      <div className="filters" role="group" aria-label="Filter projects by category">
        {[{ name: '', count: total }, ...categories].map((c) => (
          <button key={c.name} type="button" className="chip" aria-pressed={active === c.name} onClick={() => setActive(c.name)}>
            {c.name || 'All'} <small>{c.count}</small>
          </button>
        ))}
      </div>
      {active && <style>{`.filterable [data-category]:not([data-category=${JSON.stringify(active).replace(/</g, '\\3c ')}]){display:none}`}</style>}
      {children}
    </div>
  );
}

/* ---------- Copy button ---------- */

export function CopyButton({ value, children, done = 'Copied' }: { value?: string; children: ReactNode; done?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value ?? location.href);
      setCopied(true);
    } catch {}
  };
  return (
    <button type="button" className="btn btn-quiet" onClick={copy}>
      {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
      <span aria-live="polite">{copied ? done : children}</span>
    </button>
  );
}

/* ---------- Forms ---------- */

type Status = 'idle' | 'sending' | 'done' | 'already' | 'failed';

async function post(url: string, form: HTMLFormElement) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.fromEntries(new FormData(form))),
  });
}

export function ContactForm({ email }: { email: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      const res = await post('/api/contact', form);
      setStatus(res.ok ? 'done' : 'failed');
      if (res.ok) form.reset();
    } catch {
      setStatus('failed');
    }
  };
  return (
    <form className="form" onSubmit={submit}>
      <label>Your name<input name="name" autoComplete="name" required maxLength={120} /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
      <label className="wide">Subject<input name="subject" required maxLength={200} /></label>
      <label className="wide">Message<textarea name="message" rows={5} required maxLength={5000} /></label>
      <button className="btn btn-main wide" disabled={status === 'sending'}>
        <Go icon={status === 'sending' ? <LoaderCircle size={18} className="spin" /> : <ArrowRight size={18} />}>{status === 'sending' ? 'Sending' : 'Send message'}</Go>
      </button>
      {status === 'done' && <span className="stamp" aria-hidden>Sent</span>}
      <p className="form-note wide" role="status">
        {status === 'done' && 'Message sent. I will get back to you by email.'}
        {status === 'failed' && <>The message could not be sent. {email && <>Please write to <a href={`mailto:${email}`}>{email}</a> instead.</>}</>}
      </p>
    </form>
  );
}

export function NewsletterForm() {
  const [status, setStatus] = useState<Status>('idle');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      const res = await post('/api/newsletter', form);
      setStatus(res.ok ? 'done' : res.status === 409 ? 'already' : 'failed');
      if (res.ok) form.reset();
    } catch {
      setStatus('failed');
    }
  };
  return (
    <form onSubmit={submit}>
      <div className="inline-form">
        <input name="email" type="email" required placeholder="you@example.com" aria-label="Email address" autoComplete="email" maxLength={200} />
        <button className="btn btn-main" disabled={status === 'sending'}>Subscribe</button>
      </div>
      <p className="form-note" role="status">
        {status === 'done' && 'You are subscribed.'}
        {status === 'already' && 'This address is already subscribed.'}
        {status === 'failed' && 'That did not work. Please try again.'}
      </p>
    </form>
  );
}

/* ---------- Live chat: only the button ships with the page ---------- */

const ChatPanel = dynamic(() => import('./ChatPanel'), { ssr: false });

export function ChatLauncher({ whatsapp, phone }: { whatsapp: string; phone: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && <ChatPanel whatsapp={whatsapp} phone={phone} onClose={() => setOpen(false)} />}
      <button type="button" className="chat-btn" aria-expanded={open} aria-label={open ? 'Close live chat' : 'Open live chat'} onClick={() => setOpen(!open)}>
        {open ? <X size={24} aria-hidden /> : <MessageCircle size={24} aria-hidden />}
      </button>
    </>
  );
}
