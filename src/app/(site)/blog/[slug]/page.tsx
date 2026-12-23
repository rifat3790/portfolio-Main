import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ViewTransition } from 'react';
import { ArrowLeft } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { getSite } from '@/lib/site';
import { JsonLdScript } from '../../_ui/JsonLd';
import Pic from '../../_ui/Pic';
import PostRow from '../../_ui/PostRow';
import { CopyButton } from '../../_ui/client';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getSite()).posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { posts, siteUrl } = await getSite();
  const post = posts.find((p) => p.slug === slug);
  if (!post) return {};
  const image = post.image && (post.image.external ? post.image.base : `${post.image.base}-800.webp`);
  return {
    title: post.title,
    description: post.excerpt,
    keywords: post.tags,
    alternates: { canonical: `${siteUrl}/blog/${slug}` },
    openGraph: { type: 'article', title: post.title, description: post.excerpt, url: `${siteUrl}/blog/${slug}`, publishedTime: post.createdAt, images: image ? [image] : undefined },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const { posts, settings, siteUrl } = await getSite();
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();
  const more = posts.filter((p) => p.id !== post.id).slice(0, 2);

  return (
    <article className="wrap page article">
      <JsonLdScript data={{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, datePublished: post.createdAt, dateModified: post.updatedAt, url: `${siteUrl}/blog/${post.slug}`, author: { '@type': 'Person', name: settings.name, url: siteUrl }, keywords: post.tags.join(', ') }} />
      <Link href="/blog" className="back"><ArrowLeft size={18} aria-hidden /> All articles</Link>
      <header>
        <h1>{post.title}</h1>
        <p className="lede">{post.excerpt}</p>
        <p className="muted">{[settings.name, formatDate(post.createdAt), post.readTime].filter(Boolean).join(', ')}</p>
      </header>
      {post.image && (
        <ViewTransition name={`post-${post.id}`} share="morph">
          <Pic asset={post.image} alt="" sizes="(max-width: 1100px) 92vw, 1000px" eager priority="high" className="article-img" />
        </ViewTransition>
      )}
      <div className="article-body">
        {post.headings.length > 1 && (
          <nav aria-label="On this page"><h2>On this page</h2>{post.headings.filter((h) => h.level === 2).map((h) => <a key={h.id} href={`#${h.id}`}>{h.text}</a>)}</nav>
        )}
        <div>
          <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
          {post.tags.length > 0 && <ul className="tags">{post.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
          <CopyButton done="Link copied">Copy link</CopyButton>
        </div>
      </div>
      {more.length > 0 && <section className="more"><h2>Read next</h2><div className="posts">{more.map((p) => <PostRow key={p.id} post={p} />)}</div></section>}
    </article>
  );
}
