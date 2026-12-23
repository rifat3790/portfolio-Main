import { widthsFor, type Asset } from '@/lib/media';
import { getSite } from '@/lib/site';

export const dynamic = 'force-static';

/** What the GitHub profile shows. Only fields that the public pages already show belong here. */
export async function GET() {
  const { assetUrl, projects, services, skills, settings: s } = await getSite();
  const image = (a: Asset | null) => a && (a.external ? { url: a.base, width: a.width, height: a.height } : { url: `${assetUrl}${a.base}-${widthsFor(a.width)[0]}.webp`, width: a.width, height: a.height });
  return Response.json({
    url: assetUrl, name: s.name, roles: s.roles, available: s.available, location: s.location, photo: image(s.portrait ?? s.photo),
    services: services.map((v) => v.title), skills: skills.map((v) => v.name), projectCount: projects.length,
    projects: projects.slice(0, 8).map((p) => ({ title: p.title, category: p.category, tech: p.tech.slice(0, 3), url: `${assetUrl}/work/${p.slug}`, image: image(p.image) })),
  });
}
