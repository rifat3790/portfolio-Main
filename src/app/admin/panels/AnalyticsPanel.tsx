'use client';

import { useState } from 'react';
import { formatDate } from '@/lib/format';
import { LoadState, PanelHead, useLoad } from '../ui';

interface Row { label: string; count: number; visitors: number }
interface Analytics {
  visitors: number; views: number; messages: number; chats: number; subscribers: number;
  countries: Row[]; pages: Row[]; devices: Row[]; browsers: Row[]; actions: Row[];
  leads: { email: string; name: string; source: string; date: string }[];
}

const RANGES = { '24h': '24 hours', '7d': '7 days', '30d': '30 days', all: 'All time' };

function Ratio({ title, rows }: { title: string; rows: Row[] }) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  return (
    <section className="a-card">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="a-muted">Nothing in this period.</p> : (
        <ul className="a-ratio">
          {rows.map((r) => {
            const share = `${Math.round((r.count / total) * 100)}%`;
            return <li key={r.label}>{r.label}<span>{r.count} ({share})</span><i style={{ '--w': share } as React.CSSProperties} /></li>;
          })}
        </ul>
      )}
    </section>
  );
}

export default function AnalyticsPanel() {
  const [range, setRange] = useState<keyof typeof RANGES>('30d');
  const [query, setQuery] = useState('');
  const { data: d, error, reload } = useLoad<Analytics>(`visitor-analytics?range=${range}`);
  const needle = query.toLowerCase();
  const leads = d?.leads.filter((l) => `${l.email} ${l.name} ${l.source}`.toLowerCase().includes(needle)) ?? [];

  return (
    <>
      <PanelHead title="Visitors" intro="Counted on your own site. No outside tracking service.">
        <div className="a-tabs" role="group" aria-label="Period">
          {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((r) => <button key={r} type="button" aria-pressed={r === range} onClick={() => setRange(r)}>{RANGES[r]}</button>)}
        </div>
      </PanelHead>
      {!d ? <LoadState error={error} retry={reload} /> : (
        <>
          <div className="a-tiles">
            {([[d.visitors, 'Visitors'], [d.views, 'Page views'], [d.messages, 'Messages'], [d.chats, 'Chats'], [d.subscribers, 'New subscribers']] as const).map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}
          </div>
          <div className="a-split">
            <Ratio title="Pages" rows={d.pages} /><Ratio title="Actions" rows={d.actions} />
            <Ratio title="Countries" rows={d.countries} /><Ratio title="Devices" rows={d.devices} /><Ratio title="Browsers" rows={d.browsers} />
          </div>
          <section className="a-card">
            <PanelHeadSmall count={d.leads.length} query={query} setQuery={setQuery} />
            {leads.length === 0 ? <p className="a-muted">No contacts found.</p> : (
              <div className="a-table"><table>
                <thead><tr><th>Email</th><th>Name</th><th>Came from</th><th>Date</th></tr></thead>
                <tbody>{leads.map((l) => <tr key={l.email}><td>{l.email}</td><td>{l.name}</td><td>{l.source}</td><td>{formatDate(l.date)}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}
    </>
  );
}

function PanelHeadSmall({ count, query, setQuery }: { count: number; query: string; setQuery: (v: string) => void }) {
  return (
    <div className="a-head">
      <div><h2>People who got in touch</h2><p>{count} addresses</p></div>
      <input type="search" placeholder="Search contacts" aria-label="Search contacts" value={query} onChange={(e) => setQuery(e.target.value)} />
    </div>
  );
}
