import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ViewTransition } from 'react';
import { ArrowLeft, ArrowRight, Code } from 'lucide-react';
import { getSite } from '@/lib/site';
import { JsonLdScript } from '../../_ui/JsonLd';
import Pic from '../../_ui/Pic';
import { Go } from '../../_ui/bits';
import Wide from '../../_ui/Wide';
import { CopyButton } from '../../_ui/client';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSite()).projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { projects, siteUrl } = await getSite();
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  const image = project.image && (project.image.external ? project.image.base : `${project.image.base}-800.webp`);
  return {
    title: project.title,
    description: project.description,
    alternates: { canonical: `${siteUrl}/work/${slug}` },
    openGraph: { title: project.title, description: project.description, url: `${siteUrl}/work/${slug}`, images: image ? [image] : undefined },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const { projects, siteUrl, settings } = await getSite();
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const p = projects[index];
  const next = projects[(index + 1) % projects.length];
  const facts = [['Role', p.role], ['Type', p.type], ['Category', p.category], ['When', p.duration]].filter(([, v]) => v);

  return (
    <article className="wrap page project">
      <JsonLdScript data={{ '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.title, description: p.description, url: `${siteUrl}/work/${p.slug}`, creator: { '@type': 'Person', name: settings.name, url: siteUrl }, keywords: p.tech.join(', ') }} />
      <Link href="/work" className="back"><ArrowLeft size={18} aria-hidden /> All projects</Link>
      <header>
        <Wide as="h1" text={p.title} lines={[2, 3]} em={[4.4, 2.8]} live />
        <div>
          <p className="lede">{p.description}</p>
          <div className="actions">
            {p.liveLink && <a href={p.liveLink} target="_blank" rel="noopener noreferrer" className="btn btn-main"><Go>Visit site</Go></a>}
            {p.githubLink && <a href={p.githubLink} target="_blank" rel="noopener noreferrer" className="btn btn-quiet"><Code size={17} aria-hidden /> Source code</a>}
            {p.password && <CopyButton value={p.password} done="Password copied">Store password: {p.password}</CopyButton>}
          </div>
        </div>
      </header>
      {p.image && (
        <div className="project-shot" style={{ '--tint': p.image.tint } as React.CSSProperties}>
          <ViewTransition name={`work-${p.id}`} share="morph">
            <Pic asset={p.image} alt={`${p.title} shown on desktop, tablet and phone`} sizes="(max-width: 1100px) 92vw, 1000px" eager priority="low" />
          </ViewTransition>
        </div>
      )}
      <div className="project-body">
        <aside>
          <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {p.tech.length > 0 && <><h2>Built with</h2><ul className="tags">{p.tech.map((t) => <li key={t}>{t}</li>)}</ul></>}
        </aside>
        <div>
          {p.html && <div className="prose" dangerouslySetInnerHTML={{ __html: p.html }} />}
          {p.features.length > 0 && <div className="prose"><h2>What it does</h2><ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul></div>}
        </div>
      </div>
      {p.shots.length > 0 && <div className="shots">{p.shots.map((a, i) => <Pic key={a.base} asset={a} alt={`${p.title} screenshot ${i + 1}`} sizes="(max-width: 760px) 92vw, 620px" />)}</div>}
      {next.id !== p.id && (
        <Link href={`/work/${next.slug}`} className="next">
          <span>Next project <ArrowRight size={22} aria-hidden /></span>
          <Wide as="p" text={next.title} lines={[2, 3]} em={[5, 3]} live />
        </Link>
      )}
    </article>
  );
}
