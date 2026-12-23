import { cache } from 'react';
import { after } from 'next/server';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { marked } from 'marked';
import dbConnect from './db';
import Project from '@/models/Project';
import Skill from '@/models/Skill';
import Testimonial from '@/models/Testimonial';
import Blog from '@/models/Blog';
import Setting from '@/models/Setting';
import Service from '@/models/Service';
import Experience from '@/models/Experience';
import { DEFAULT_GITHUB_USER, githubUserOf } from './github';
import { fileUrl, toAsset, type Asset } from './media';
import { SECTIONS, toPath } from './paths';
import { resolveContent } from './site-content';

/** Canonical address, and the second address the same site is served from. Both editable under Search (SEO). */
const DEFAULT_SITE_URL = 'https://rifat-portfolio-brown.vercel.app';
const DEFAULT_ALTERNATE_URL = 'https://rifatportfolio-beige.vercel.app';
const SITE_TAG = 'site';

/* eslint-disable @typescript-eslint/no-explicit-any -- lean() documents are untyped */

const text = (v: unknown, fallback = '') => (typeof v === 'string' && v.trim() ? v.trim() : fallback);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : []);
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : new Date(0).toISOString());
const webUrl = (v: unknown) => (/^https?:\/\//.test(text(v)) ? text(v) : '');

export function slugify(value: string) {
  return value
    .replace(/[™®©]/g, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Project descriptions are HTML written in the admin; keep the structure, drop styling and scripts. */
function cleanHtml(html: string) {
  return html
    .replace(/<(script|style|iframe|object|embed)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?(script|style|iframe|object|embed|link|meta)\b[^>]*>/gi, '')
    .replace(/\s(?:on\w+|style|class|id)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '')
    .replace(/<(\/?)h1\b/gi, '<$1h2')
    .trim();
}

export interface Heading { id: string; text: string; level: number }

function renderMarkdown(source: string) {
  const headings: Heading[] = [];
  const used = new Set<string>();
  const renderer = new marked.Renderer();
  renderer.heading = function ({ tokens, depth }) {
    const inner = this.parser.parseInline(tokens);
    const plain = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
    let id = slugify(plain) || 'section';
    while (used.has(id)) id += '-1';
    used.add(id);
    const level = Math.max(2, depth);
    if (level <= 3) headings.push({ id, text: plain, level });
    return `<h${level} id="${id}">${inner}</h${level}>`;
  };
  // The title is already the page heading, so a leading "# Title" is dropped.
  const html = marked.parse(source.replace(/^\s*#\s+[^\n]*\n/, ''), { renderer, async: false }) as string;
  return { html, headings };
}

export interface SiteProject {
  id: string; slug: string; title: string; description: string; html: string;
  image: Asset | null; shots: Asset[]; tech: string[]; features: string[];
  category: string; type: string; role: string; duration: string;
  liveLink: string; githubLink: string; password: string; featured: boolean; updatedAt: string;
}

async function loadSite() {
  await dbConnect();
  const order = { order: 1, createdAt: -1 } as const;
  const [projects, skills, testimonials, blogs, settings, services, experiences] = await Promise.all([
    Project.find({}).sort(order).lean<any[]>(),
    Skill.find({}).sort(order).lean<any[]>(),
    Testimonial.find({}).sort(order).lean<any[]>(),
    Blog.find({ published: true }).sort(order).lean<any[]>(),
    Setting.findOne().lean<any>(),
    Service.find({}).sort(order).lean<any[]>(),
    Experience.find({}).sort(order).lean<any[]>(),
  ]);

  const s = settings ?? {};
  const sid = String(s._id ?? '');
  const githubUser = githubUserOf(s.githubUser ?? DEFAULT_GITHUB_USER);
  const slugs = new Set<string>();

  const siteProjects: SiteProject[] = await Promise.all(
    projects.map(async (p) => {
      const id = String(p._id);
      let slug = slugify(text(p.title)) || id;
      if (slugs.has(slug)) slug = `${slug}-${id.slice(-4)}`;
      slugs.add(slug);
      return {
        id, slug,
        title: text(p.title),
        description: text(p.description),
        html: cleanHtml(text(p.richText)),
        image: await toAsset('projects', id, 'image', p.image),
        shots: (await Promise.all((p.screenshots ?? []).map((v: unknown, i: number) => toAsset('projects', id, `screenshots.${i}`, v)))).filter((a): a is Asset => !!a),
        tech: list(p.techStack),
        features: text(p.keyFeatures).split('\n').map((f) => f.trim()).filter(Boolean),
        category: text(p.category, 'Other'),
        type: text(p.projectType),
        role: text(p.role),
        duration: text(p.duration),
        liveLink: webUrl(p.liveLink),
        githubLink: webUrl(p.githubLink),
        password: text(p.password),
        featured: !!p.isFeatured,
        updatedAt: iso(p.updatedAt),
      };
    })
  );

  const cv = fileUrl('settings', sid, 'aboutCvFile', s.aboutCvFile) ?? webUrl(s.aboutCvUrl);
  const siteUrl = (webUrl(s.canonicalUrl) || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const alternate = webUrl(s.alternateUrl ?? DEFAULT_ALTERNATE_URL).replace(/\/+$/, '');
  const alternateUrl = alternate === siteUrl ? '' : alternate;
  // Share images need an address that answers today, which the canonical one may not.
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const assetUrl = host ? `https://${host}` : alternateUrl || siteUrl;

  return {
    siteUrl, alternateUrl, assetUrl,
    projects: siteProjects,
    services: services.map((v) => ({ id: String(v._id), title: text(v.title), description: text(v.description), icon: text(v.iconName) })),
    skills: skills.map((v) => ({ id: String(v._id), name: text(v.name), category: text(v.category, 'Other'), level: Math.min(100, Math.max(0, Number(v.proficiency) || 0)) })),
    testimonials: await Promise.all(
      testimonials.map(async (v) => ({
        id: String(v._id), name: text(v.name), role: text(v.role), company: text(v.company), quote: text(v.reviewText),
        rating: Math.min(5, Math.max(1, Number(v.rating) || 5)),
        avatar: await toAsset('testimonials', String(v._id), 'avatar', v.avatar),
      }))
    ),
    experiences: await Promise.all(
      experiences.map(async (v) => ({
        id: String(v._id), company: text(v.company), role: text(v.role), location: text(v.location), duration: text(v.duration),
        type: text(v.employmentType), description: text(v.description), tech: list(v.techStack), current: !!v.isCurrent,
        duties: text(v.responsibilities).split('\n').map((r) => r.replace(/^[-*\u2022]\s*/, '').trim()).filter(Boolean),
        logo: await toAsset('experiences', String(v._id), 'logo', v.logo),
      }))
    ),
    posts: await Promise.all(
      blogs.map(async (v) => ({
        id: String(v._id), slug: text(v.slug, String(v._id)), title: text(v.title), excerpt: text(v.excerpt), tags: list(v.tags),
        readTime: text(v.readTime), createdAt: iso(v.createdAt), updatedAt: iso(v.updatedAt ?? v.createdAt),
        image: await toAsset('blogs', String(v._id), 'image', v.image),
        ...renderMarkdown(text(v.content)),
      }))
    ),
    content: resolveContent(s.content),
    settings: {
      brand: text(s.logoText, 'Rifat'),
      role: text(s.headerFooterRole, 'Full Stack Developer'),
      name: text(s.aboutName, 'Refayet Hossen'),
      heroTitle: text(s.heroTitle, "I'm Refayet Hossen"),
      heroLine: text(s.heroTitleCursive),
      heroText: text(s.heroSubtitle),
      heroStack: text(s.heroSpecializationText),
      roles: text(s.typewriterRoles).split(',').map((r) => r.trim()).filter(Boolean),
      button1: { label: text(s.heroBtn1Text, 'See my work'), href: toPath(text(s.heroBtn1Url, '/projects')) },
      button2: { label: text(s.heroBtn2Text, 'Contact me'), href: toPath(text(s.heroBtn2Url, '/contact')) },
      available: s.heroShowFreelanceBadge !== false ? text(s.heroFreelanceText, text(s.aboutAvailability)) : '',
      portrait: await toAsset('settings', sid, 'logoImage', s.logoImage),
      photo: await toAsset('settings', sid, 'aboutImage', s.aboutImage),
      banner: await toAsset('settings', sid, 'heroBannerImage', s.heroBannerImage),
      favicon: fileUrl('settings', sid, 'favicon', s.favicon),
      cv, cvLabel: text(s.aboutCvText, 'Download CV'), cvName: text(s.aboutCvFileName, 'CV.pdf'),
      stats: [1, 2, 3, 4].map((n) => ({ value: text(s[`stat${n}Value`]), label: text(s[`stat${n}Label`]) })).filter((x) => x.value && x.label),
      aboutTitle: text(s.aboutTitle, 'About me'),
      aboutText: text(s.aboutText),
      aboutQuote: text(s.aboutQuoteText),
      features: [1, 2, 3].map((n) => ({ title: text(s[`aboutFeature${n}Title`]), description: text(s[`aboutFeature${n}Desc`]) })).filter((x) => x.title),
      values: [1, 2, 3, 4].map((n) => ({ title: text(s[`aboutValue${n}Title`]), description: text(s[`aboutValue${n}Desc`]) })).filter((x) => x.title),
      location: text(s.aboutLocation),
      email: text(s.email, text(s.aboutEmail)),
      phone: text(s.phone),
      whatsapp: text(s.whatsapp).replace(/\D/g, ''),
      githubUser, githubHide: text(s.githubHide).split(',').map((n) => n.trim()).filter(Boolean), github: githubUser && `https://github.com/${githubUser}`,
      linkedin: webUrl(s.linkedin),
      footer: text(s.footerText, `© ${new Date().getFullYear()} Refayet Hossen`),
      nav: (Array.isArray(s.navbarLinks) ? s.navbarLinks : []).map((l: any) => ({ label: text(l?.label), url: toPath(text(l?.url)) })).filter((l: any) => l.label && l.url) as { label: string; url: string }[],
      categories: text(s.projectCategories).split(',').map((c) => c.trim()).filter(Boolean),
      perRow: Math.min(4, Math.max(2, Number(s.projectsPerRow) || 3)),
      seo: {
        title: text(s.seoTitle), description: text(s.seoDescription), image: webUrl(s.ogImageUrl), verification: text(s.googleSiteVerification),
        keywords: [...new Set(text(s.seoKeywords).split(',').map((k) => k.trim()).filter(Boolean))],
      },
    },
  };
}

export type Site = Awaited<ReturnType<typeof loadSite>>;
export type SitePost = Site['posts'][number];

const cachedSite = unstable_cache(loadSite, ['site-v6'], { tags: [SITE_TAG], revalidate: 3600 });

let buildCopy: Promise<Site> | undefined;

/**
 * Everything the public pages need, straight from MongoDB.
 * If the database is unreachable this throws on purpose: Next.js then keeps
 * serving the last good page (or the build fails) instead of publishing made-up content.
 */
export const getSite = cache((): Promise<Site> => {
  // During a build, skip the persistent cache: it can be restored from an older deployment.
  if (process.env.NEXT_PHASE === 'phase-production-build') return (buildCopy ??= loadSite());
  return cachedSite();
});

/** Call after any admin change so the public pages pick it up on the next visit. */
export function refreshSite() {
  revalidateTag(SITE_TAG, { expire: 0 });
  for (const path of ['/', '/work', '/blog', '/sitemap.xml', '/robots.txt', '/profile.json', ...Object.keys(SECTIONS).map((p) => `/${p}`)]) revalidatePath(path);
  revalidatePath('/(site)/work/[slug]', 'page');
  revalidatePath('/(site)/blog/[slug]', 'page');

  after(async () => {
    // A page that was being rendered during the save can store the old content, so clear once more.
    // Next.js drops a repeated tag within one request unless its profile differs, hence `stale`.
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const again = { stale: 0, expire: 0 };
    revalidateTag(SITE_TAG, again);
  });
}
