import Link from 'next/link';
import { ViewTransition } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { SiteProject } from '@/lib/site';
import Pic from './Pic';

export default function WorkCard({ project: p, sizes, lead }: { project: SiteProject; sizes: string; lead?: boolean }) {
  return (
    <Link href={`/work/${p.slug}`} className={`work-card${lead ? ' is-lead' : ''}`}>
      <span className="work-shot">
        {p.image && (
          <ViewTransition name={`work-${p.id}`} share="morph">
            <Pic asset={p.image} alt={`${p.title} shown on desktop, tablet and phone`} sizes={sizes} />
          </ViewTransition>
        )}
      </span>
      <span className="work-meta">
        <span className="work-title">{p.title}</span>
        <ArrowUpRight size={22} aria-hidden className="work-arrow" />
        {lead && <span className="work-desc">{p.description}</span>}
        <span className="work-tags">{[p.category, ...p.tech.slice(0, 2)].join(', ')}</span>
      </span>
    </Link>
  );
}
