import type { Metadata } from 'next';
import { getSite } from '@/lib/site';
import PostRow from '../_ui/PostRow';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const { siteUrl, content } = await getSite();
  return { title: content.sections.blogTitle, description: content.sections.blogIntro, alternates: { canonical: `${siteUrl}/blog` } };
}

export default async function BlogPage() {
  const { posts, content } = await getSite();
  return (
    <section className="wrap page">
      <div className="head"><h1>{content.sections.blogTitle}</h1><p>{content.sections.blogIntro}</p></div>
      {posts.length ? <div className="posts">{posts.map((p) => <PostRow key={p.id} post={p} />)}</div> : <p className="lede">No articles yet.</p>}
    </section>
  );
}
