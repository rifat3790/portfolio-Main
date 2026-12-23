import Link from 'next/link';
import { ViewTransition } from 'react';
import type { SitePost } from '@/lib/site';
import { formatDate } from '@/lib/format';
import Pic from './Pic';

export default function PostRow({ post: p }: { post: SitePost }) {
  return (
    <Link href={`/blog/${p.slug}`} className="post">
      {p.image && (
        <span className="post-img">
          <ViewTransition name={`post-${p.id}`} share="morph"><Pic asset={p.image} alt="" sizes="(max-width: 760px) 92vw, 380px" /></ViewTransition>
        </span>
      )}
      <span>
        <span className="muted">{[formatDate(p.createdAt), p.readTime].filter(Boolean).join(', ')}</span>
        <strong>{p.title}</strong>
        <span className="post-text">{p.excerpt}</span>
      </span>
    </Link>
  );
}
