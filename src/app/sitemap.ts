import type { MetadataRoute } from 'next';
import { getSite } from '@/lib/site';

/** Lists every page under the canonical address and, if set, the second address. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { siteUrl, alternateUrl, projects, posts } = await getSite();
  return [siteUrl, alternateUrl].filter(Boolean).flatMap((base) => [
    { url: base, priority: 1 },
    { url: `${base}/work`, priority: 0.9 },
    { url: `${base}/blog`, priority: 0.8 },
    ...projects.map((p) => ({ url: `${base}/work/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updatedAt, priority: 0.7 })),
  ]);
}
