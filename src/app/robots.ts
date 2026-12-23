import type { MetadataRoute } from 'next';
import { getSite } from '@/lib/site';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { siteUrl, alternateUrl } = await getSite();
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/wallet', '/api/'] },
    sitemap: [siteUrl, alternateUrl].filter(Boolean).map((url) => `${url}/sitemap.xml`),
  };
}
