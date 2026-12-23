'use client';

import { useEffect, useState } from 'react';
import { formatDate } from '@/lib/format';
import { LoadState, PanelHead, useLoad } from '../ui';

interface Overview {
  projects: number; posts: number; subscribers: number; unreadMessages: number; unreadChats: number;
  messages: { _id: string; name: string; subject: string; createdAt: string; read: boolean }[];
  traffic: { date: string; views: number; visitors: number }[];
}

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
  return <>{n}</>;
}

export default function OverviewPanel() {
  const { data: d, error, reload } = useLoad<Overview>('overview');
  if (!d) return <><PanelHead title="Overview" /><LoadState error={error} retry={reload} /></>;
  const max = Math.max(1, ...d.traffic.map((t) => t.views));
  const total = d.traffic.reduce((n, t) => n + t.views, 0);
  const tiles = [
    { href: '#messages', value: d.unreadMessages, label: 'Unread messages', hot: d.unreadMessages > 0 },
    { href: '#chat', value: d.unreadChats, label: 'Chats waiting', hot: d.unreadChats > 0 },
    { href: '#projects', value: d.projects, label: 'Projects' },
    { href: '#blogs', value: d.posts, label: 'Published articles' },
    { href: '#newsletter', value: d.subscribers, label: 'Subscribers' },
  ];
  return (
    <>
      <PanelHead title="Overview" intro="What needs your attention, and how the site is doing." />
      <div className="a-tiles">{tiles.map((t) => <a key={t.label} href={t.href} className={t.hot ? 'hot' : ''}><strong><Count to={t.value} /></strong><span>{t.label}</span></a>)}</div>
      <div className="a-split">
        <section className="a-card">
          <h2>Page views, last 14 days</h2>
          <p className="a-muted">{total} in total</p>
          <div className="a-bars">
            {d.traffic.map((t, i) => (
              <div key={t.date} tabIndex={0} aria-label={`${formatDate(t.date)}: ${t.views} views, ${t.visitors} visitors`}>
                <span className="a-tip">{formatDate(t.date)}<br />{t.views} views, {t.visitors} visitors</span>
                <i style={{ height: `${(t.views / max) * 100}%` }} />
                <small>{i % 2 ? '' : Number(t.date.slice(8))}</small>
              </div>
            ))}
          </div>
        </section>
        <section className="a-card">
          <h2>Latest messages</h2>
          {d.messages.length === 0 ? <p className="a-muted">No messages yet.</p> : (
            <ul className="a-latest">{d.messages.map((m) => <li key={m._id}><a href="#messages"><strong>{m.name}{!m.read && <em>New</em>}</strong><span>{m.subject}</span><small>{formatDate(m.createdAt)}</small></a></li>)}</ul>
          )}
        </section>
      </div>
    </>
  );
}
