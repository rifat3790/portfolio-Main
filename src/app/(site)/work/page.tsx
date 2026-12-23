import type { Metadata } from 'next';
import { getSite } from '@/lib/site';
import Wide from '../_ui/Wide';
import WorkCard from '../_ui/WorkCard';
import { WorkFilter } from '../_ui/client';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { siteUrl, projects, content } = await getSite();
  return { title: 'All projects', description: `${projects.length} projects. ${content.sections.workIntro}`, alternates: { canonical: `${siteUrl}/work` } };
}

export default async function WorkPage() {
  const { projects, settings, content } = await getSite();
  const names = [...new Set([...settings.categories, ...projects.map((p) => p.category)])];
  const categories = names.map((name) => ({ name, count: projects.filter((p) => p.category === name).length })).filter((c) => c.count > 0);
  return (
    <section className="wrap page">
      <div className="head"><Wide as="h1" text={content.sections.workTitle} em={[4.6, 3]} live /><p className="lede">{content.sections.workIntro}</p></div>
      <WorkFilter categories={categories}>
        <div className="work-all" style={{ '--cols': settings.perRow } as React.CSSProperties}>
          {projects.map((p) => (
            <div key={p.id} data-category={p.category}><WorkCard project={p} sizes="(max-width: 640px) 92vw, (max-width: 1000px) 46vw, 420px" /></div>
          ))}
        </div>
      </WorkFilter>
    </section>
  );
}
