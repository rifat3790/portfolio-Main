import Link from 'next/link';
import { ViewTransition } from 'react';
import type { SiteProject } from '@/lib/site';
import Pic from './Pic';

/** A project printed on a swing tag. */
export default function WorkCard({ project: p, sizes }: { project: SiteProject; sizes: string }) {
  return (
    <Link href={`/work/${p.slug}`} className="work-card">
      <span className="work-shot">
        {p.image && (
          <ViewTransition name={`work-${p.id}`} share="morph">
            <Pic asset={p.image} alt={`${p.title} shown on desktop, tablet and phone`} sizes={sizes} />
          </ViewTransition>
        )}
      </span>
      <span className="work-title">{p.title}</span>
      <span className="work-tags"><span>{p.category}</span><span>{p.tech.slice(0, 2).join(', ')}</span></span>
    </Link>
  );
}
