import mongoose from 'mongoose';
import sharp from 'sharp';
import dbConnect from '@/lib/db';
import { MEDIA_FIELDS, MEDIA_WIDTHS, parseDataUri, widthsFor, type Asset, type MediaCollection } from '@/lib/media';
import { getSite } from '@/lib/site';

// Every URL contains a content hash, so each response is generated once and then
// served as a static file from the CDN.
export const dynamic = 'force-static';
export const revalidate = false;

export async function generateStaticParams() {
  const site = await getSite();
  const { portrait, photo, banner } = site.settings;
  const assets = [
    ...site.projects.flatMap((p) => [p.image, ...p.shots]),
    ...site.posts.map((p) => p.image),
    ...site.experiences.map((e) => e.logo),
    ...site.testimonials.map((t) => t.avatar),
    portrait, photo, banner,
  ].filter((a): a is Asset => !!a && !a.external);
  const urls = assets.flatMap((a) => widthsFor(a.width).map((w) => `${a.base}-${w}.webp`));
  for (const file of [site.settings.cv, site.settings.favicon]) if (file?.startsWith('/media/')) urls.push(file);
  return urls.map((url) => ({ key: url.split('/').slice(2) }));
}

const missing = () => new Response('Not found', { status: 404 });

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const [collection, id, fieldKey, file, ...rest] = (await params).key;
  const match = /^([0-9a-f]{12})(?:-(\d+)\.webp|\.([a-z]+))$/.exec(file ?? '');
  const [field, index] = (fieldKey ?? '').split('.');
  const fields = MEDIA_FIELDS[collection as MediaCollection] as readonly string[] | undefined;
  if (rest.length || !match || !fields?.includes(field) || !mongoose.isValidObjectId(id)) return missing();

  await dbConnect();
  const doc = await mongoose.connection
    .collection(collection)
    .findOne({ _id: new mongoose.Types.ObjectId(id) }, { projection: { [field]: 1 } });
  const stored = parseDataUri(index === undefined ? doc?.[field] : doc?.[field]?.[Number(index)]);
  if (!stored || stored.hash !== match[1]) return missing();

  const headers = { 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' };

  if (match[2]) {
    const width = Number(match[2]);
    if (!MEDIA_WIDTHS.includes(width)) return missing();
    const body = await sharp(stored.body).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    return new Response(new Uint8Array(body), { headers: { ...headers, 'Content-Type': 'image/webp' } });
  }
  if (match[3] !== stored.ext) return missing();
  return new Response(new Uint8Array(stored.body), {
    headers: { ...headers, 'Content-Type': stored.mime, 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" },
  });
}
