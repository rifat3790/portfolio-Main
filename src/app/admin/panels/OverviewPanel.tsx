'use client';

/* The dashboard handles these links itself: it switches tabs without asking the server for a page. */
/* eslint-disable @next/next/no-html-link-for-pages */

import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, CircleAlert, Eye, FileDown, FolderKanban, MessageSquare, MousePointerClick, PenLine, Plus, Quote, RefreshCw, Send, Wallet, type LucideIcon } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { LoadState, PanelHead, useLoad } from '../ui';

interface Row { label: string; count: number }
interface Overview {
  projects: number; posts: number; drafts: number; subscribers: number; newSubscribers: number; unreadMessages: number; unreadChats: number; online: number;
  messages: { _id: string; name: string; subject: string; createdAt: string; read: boolean }[];
  traffic: { date: string; views: number; visitors: number }[];
  recent: { _id: string; action: string; pageUrl: string; country: string; device: string; createdAt: string; metadata?: { title?: string } }[];
  pages: Row[]; countries: Row[]; devices: Row[];
  checks: { ok: boolean; text: string; tab: string }[];
  wallet: { month: string; income: number; spent: number; balance: number } | null;
}

const ACTIONS: Record<string, [LucideIcon, string]> = {
  pageview: [Eye, 'Viewed'], click_project: [FolderKanban, 'Opened project'], download_cv: [FileDown, 'Downloaded the CV'], open_chat: [MessageSquare, 'Opened the chat'],
  submit_contact: [Send, 'Sent a message'], click_github: [ArrowUpRight, 'Opened GitHub'],
};
const QUICK: [string, string, LucideIcon][] = [['projects', 'Add project', Plus], ['blogs', 'Write article', PenLine], ['testimonials', 'Add testimonial', Quote], ['wallet', 'Open wallet', Wallet]];
const RANGES = [7, 14, 30];

const taka = (n: number) => `${n < 0 ? '-' : ''}৳${Math.abs(Math.round(n)).toLocaleString()}`;
const ago = (iso: string, now: number) => {
  const m = Math.max(0, Math.floor((now - +new Date(iso)) / 60_000));
  return m < 1 ? 'now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : m < 2880 ? 'yesterday' : formatDate(iso);
};

function Count({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let frame = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, start = performance.now();
    const step = (now: number) => {
      const p = calm ? 1 : Math.min(1, (now - start) / 900);
      setN(Math.round(to * (1 - (1 - p) ** 4)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <>{n.toLocaleString()}</>;
}

function Change({ now, before }: { now: number; before: number }) {
  if (!before) return <span className="o-change">{now ? 'New this period' : 'No visits yet'}</span>;
  const p = Math.round(((now - before) / before) * 100), Icon = p < 0 ? ArrowDownRight : ArrowUpRight;
  return <span className="o-change" data-up={p >= 0 || undefined}><Icon size={15} aria-hidden />{Math.abs(p)}% {p < 0 ? 'less' : 'more'} than before</span>;
}

function Share({ title, rows }: { title: string; rows: Row[] }) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  return (
    <section className="a-card">
      <h2>{title}</h2>
      {rows.length ? <ul className="a-ratio">{rows.map((r) => { const share = `${Math.round((r.count / total) * 100)}%`; return <li key={r.label}>{r.label === '/' ? 'Homepage' : r.label}<span>{r.count} ({share})</span><i style={{ '--w': share } as React.CSSProperties} /></li>; })}</ul> : <p className="a-muted">Nothing in the last 7 days.</p>}
    </section>
  );
}

export default function OverviewPanel({ active }: { active: boolean }) {
  const { data: d, error, reload } = useLoad<Overview>('overview');
  const [range, setRange] = useState(14);
  const [now, setNow] = useState(() => Date.now());

  // The numbers stay current while the panel is on screen.
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => { if (document.hidden) return; setNow(Date.now()); void reload(); }, 45_000);
    return () => clearInterval(timer);
  }, [active, reload]);

  const clock = new Date(now), hour = Number(clock.toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Dhaka' }));
  const title = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const head = (
    <PanelHead title={title} intro={clock.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' })}>
      {d && <span className="o-live" data-on={d.online > 0 || undefined}><i aria-hidden />{d.online} on the site now</span>}
      <button type="button" className="a-btn" onClick={() => { setNow(Date.now()); void reload(); }}><RefreshCw size={16} /> Refresh</button>
    </PanelHead>
  );
  if (!d) return <>{head}<LoadState error={error} retry={reload} /></>;

  const shown = d.traffic.slice(-range), before = d.traffic.slice(-range * 2, -range);
  const views = (list: Overview['traffic']) => list.reduce((n, t) => n + t.views, 0), max = Math.max(1, ...shown.map((t) => t.views));
  const today = d.traffic.at(-1)!, yesterday = d.traffic.at(-2)!;
  const open = d.checks.filter((c) => !c.ok), score = Math.round(((d.checks.length - open.length) / d.checks.length) * 100);
  const tiles = [
    { href: '/admin/messages', value: d.unreadMessages, label: 'Unread messages', hot: d.unreadMessages > 0 }, { href: '/admin/chat', value: d.unreadChats, label: 'Chats waiting', hot: d.unreadChats > 0 },
    { href: '/admin/analytics', value: today.visitors, label: `Visitors today, ${yesterday.visitors} yesterday` }, { href: '/admin/newsletter', value: d.subscribers, label: `Subscribers, ${d.newSubscribers} this month` },
    { href: '/admin/projects', value: d.projects, label: 'Projects' }, { href: '/admin/blogs', value: d.posts, label: d.drafts ? `Articles, ${d.drafts} drafts` : 'Articles' },
  ];
  return (
    <>
      {head}
      <div className="a-tiles">{tiles.map((t) => <a key={t.href} href={t.href} className={t.hot ? 'hot' : ''}><strong><Count to={t.value} /></strong><span>{t.label}</span></a>)}</div>
      <nav className="o-quick" aria-label="Shortcuts">{QUICK.map(([id, label, Icon]) => <a key={id} href={`/admin/${id}`}><Icon size={17} aria-hidden />{label}</a>)}</nav>

      <div className="o-grid">
        <section className="a-card o-wide">
          <div className="o-cardhead">
            <div><h2>Page views</h2><p><strong>{views(shown).toLocaleString()}</strong> <Change now={views(shown)} before={views(before)} /></p></div>
            <div className="a-tabs" role="group" aria-label="Period">{RANGES.map((r) => <button key={r} type="button" aria-pressed={r === range} onClick={() => setRange(r)}>{r} days</button>)}</div>
          </div>
          <div className="a-bars">
            {shown.map((t, i) => (
              <div key={t.date} tabIndex={0} aria-label={`${formatDate(t.date)}: ${t.views} views, ${t.visitors} visitors`}>
                <span className="a-tip">{formatDate(t.date)}<br />{t.views} views, {t.visitors} visitors</span>
                <i style={{ height: `${(t.views / max) * 100}%` }} />
                <small>{(shown.length - 1 - i) % (range > 14 ? 5 : range > 7 ? 2 : 1) ? '' : Number(t.date.slice(8))}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="a-card">
          <div className="o-cardhead"><div><h2>Site check</h2><p>{open.length ? `${open.length} things to improve` : 'Everything looks good'}</p></div><b className="o-score" style={{ '--w': `${score}%` } as React.CSSProperties}>{score}%</b></div>
          <ul className="o-checks">{[...open, ...d.checks.filter((c) => c.ok)].map((c) => <li key={c.text} data-ok={c.ok || undefined}><a href={`/admin/${c.tab}`}>{c.ok ? <Check size={16} aria-label="Done" /> : <CircleAlert size={16} aria-label="To do" />}{c.text}{!c.ok && <ArrowRight size={15} aria-hidden />}</a></li>)}</ul>
        </section>

        <section className="a-card">
          <h2>Latest messages</h2>
          {d.messages.length === 0 ? <p className="a-muted">No messages yet.</p> : (
            <ul className="a-latest">{d.messages.map((m) => <li key={m._id}><a href="/admin/messages"><strong>{m.name}{!m.read && <em>New</em>}</strong><span>{m.subject}</span><small>{ago(m.createdAt, now)}</small></a></li>)}</ul>
          )}
        </section>

        <section className="a-card">
          <h2>Happening on the site</h2>
          {d.recent.length === 0 ? <p className="a-muted">No visits yet.</p> : (
            <ul className="o-feed">{d.recent.map((r) => {
              const [Icon, text] = ACTIONS[r.action] ?? [MousePointerClick, r.action.replace(/_/g, ' ')];
              const what = r.action === 'pageview' ? (r.pageUrl === '/' ? 'the homepage' : r.pageUrl) : r.metadata?.title ?? '';
              return <li key={r._id}><Icon size={16} aria-hidden /><span><strong>{text} {what}</strong><small>{[r.country !== 'Unknown' && r.country, r.device].filter(Boolean).join(', ')}</small></span><small>{ago(r.createdAt, now)}</small></li>;
            })}</ul>
          )}
        </section>

        {d.wallet && (
          <a className="a-card o-wallet" href="/admin/wallet">
            <h2>Wallet, {d.wallet.month}</h2>
            <p><small>Available</small><strong>{taka(d.wallet.balance)}</strong></p>
            <dl><div><dt>Earned</dt><dd>{taka(d.wallet.income)}</dd></div><div><dt>Spent</dt><dd>{taka(d.wallet.spent)}</dd></div></dl>
            <span>Open wallet <ArrowRight size={16} aria-hidden /></span>
          </a>
        )}
        <Share title="Top pages, 7 days" rows={d.pages} /><Share title="Countries, 7 days" rows={d.countries} /><Share title="Devices, 7 days" rows={d.devices} />
      </div>
      <p className="o-foot"><RefreshCw size={14} aria-hidden /> Updates by itself every 45 seconds.</p>
    </>
  );
}
