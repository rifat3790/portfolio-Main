'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { NAV, RESOURCES, SETTINGS } from './config';
import { FeedbackProvider, LoadState, offer, prefetch, useFeedback } from './ui';
import OverviewPanel from './panels/OverviewPanel';

const loading = () => <LoadState error="" retry={() => {}} />;
const ResourcePanel = dynamic(() => import('./panels/ResourcePanel'), { loading });
const SettingsPanel = dynamic(() => import('./panels/SettingsPanel'), { loading });
const ChatPanel = dynamic(() => import('./panels/InboxPanels').then((m) => m.ChatPanel), { loading });
const MessagesPanel = dynamic(() => import('./panels/InboxPanels').then((m) => m.MessagesPanel), { loading });
const NewsletterPanel = dynamic(() => import('./panels/InboxPanels').then((m) => m.NewsletterPanel), { loading });
const Wallet = dynamic(() => import('./wallet/Wallet'), { loading });
const AnalyticsPanel = dynamic(() => import('./panels/AnalyticsPanel'), { loading });

const TABS = NAV.flatMap((g) => g.items);
const hrefOf = (id: string) => (id === 'overview' ? '/admin' : `/admin/${id}`);
/** What a tab will ask the server for. */
const pathOf = (id: string) => (id in RESOURCES ? `content/${id}` : id in SETTINGS ? 'settings' : id === 'analytics' ? 'visitor-analytics?range=30d' : id);

function Panel({ id, active }: { id: string; active: boolean }) {
  if (id in RESOURCES) return <ResourcePanel resource={id} />;
  if (id in SETTINGS) return <SettingsPanel page={id} />;
  switch (id) {
    case 'chat': return <ChatPanel active={active} />;
    case 'messages': return <MessagesPanel />;
    case 'newsletter': return <NewsletterPanel />;
    case 'analytics': return <AnalyticsPanel />;
    case 'wallet': return <Wallet base="/admin/wallet" />;
    default: return <OverviewPanel active={active} />;
  }
}

function Shell() {
  // The open tab lives in the address, so reload and the back button work.
  const tab = usePathname().split('/')[2] ?? 'overview';
  const [visited, setVisited] = useState<string[]>([tab]);
  const [menu, setMenu] = useState(false);
  const { toast } = useFeedback();
  if (!visited.includes(tab)) setVisited([...visited, tab]);

  useEffect(() => { document.querySelector('.a-main')?.scrollTo(0, 0); }, [tab]);
  // Fetch the code of the other panels once this one had time to load.
  useEffect(() => {
    if (location.hash.length > 1 && TABS.some((t) => t.id === location.hash.slice(1))) history.replaceState(null, '', hrefOf(location.hash.slice(1)));
    const timer = setTimeout(() => { void import('./panels/ResourcePanel'); void import('./panels/SettingsPanel'); void import('./panels/InboxPanels'); void import('./panels/AnalyticsPanel'); void import('./wallet/Wallet'); }, 1500);
    return () => clearTimeout(timer);
  }, []);
  // Links to other tabs change the address without asking the server for a new page.
  const follow = (e: MouseEvent) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="/admin"]');
    if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    setMenu(false);
    if (link.pathname !== location.pathname) history.pushState(null, '', link.pathname);
  };
  const warm = (id: string) => { if (!visited.includes(id)) prefetch(pathOf(id)); };
  // The marker slides to the open tab.
  const marker = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const link = document.querySelector<HTMLElement>('.a-side a[aria-current]');
    if (!link || !marker.current) return;
    marker.current.style.translate = `0 ${link.offsetTop}px`;
    marker.current.style.height = `${link.offsetHeight}px`;
    link.scrollIntoView({ block: 'nearest' });
  }, [tab]);

  const logout = async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (res?.ok) location.assign('/admin/login');
    else toast('Could not log out. Check your connection.', 'error');
  };

  return (
    <div className="a-shell" onClick={follow}>
      <header className="a-top">
        <button type="button" className="a-icon" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu">{menu ? <X size={20} /> : <Menu size={20} />}</button>
        <strong>{TABS.find((t) => t.id === tab)?.label}</strong>
      </header>
      {menu && <div className="a-shade" onClick={() => setMenu(false)} />}
      <aside className={`a-side${menu ? ' open' : ''}`}>
        <div className="a-brand">Rifat <span>Admin</span></div>
        <nav aria-label="Admin">
          <i ref={marker} className="a-here" aria-hidden />
          {NAV.map((g) => (
            <div key={g.title}>
              <h2>{g.title}</h2>
              {g.items.map(({ id, label, icon: Icon }) => (
                <a key={id} href={hrefOf(id)} aria-current={tab === id ? 'page' : undefined} onPointerEnter={() => warm(id)} onPointerDown={() => warm(id)} onFocus={() => warm(id)}><Icon size={18} aria-hidden />{label}</a>
              ))}
            </div>
          ))}
        </nav>
        <div className="a-side-end">
          <a href="/" target="_blank" rel="noreferrer"><ExternalLink size={18} aria-hidden />View site</a>
          <button type="button" onClick={logout}><LogOut size={18} aria-hidden />Log out</button>
        </div>
      </aside>
      <main className="a-main">
        {/* A panel loads on first visit and then stays, so unsaved work survives switching tabs. */}
        {visited.map((id) => <div key={id} className="a-panel" hidden={id !== tab}><Panel id={id} active={id === tab} /></div>)}
      </main>
    </div>
  );
}

export default function Dashboard({ data }: { data: Record<string, Promise<unknown>> }) {
  useState(() => Object.entries(data).forEach(([path, d]) => offer(path, d)));
  return <FeedbackProvider><Shell /></FeedbackProvider>;
}
