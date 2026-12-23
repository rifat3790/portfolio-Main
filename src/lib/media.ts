import { createHash } from 'crypto';
import sharp from 'sharp';

/**
 * Images and files are stored in MongoDB as base64 data URIs. Sending those
 * inline made the homepage several megabytes, so every stored file is exposed
 * at an immutable URL instead:
 *
 *   /media/<collection>/<id>/<field>/<hash>-<width>.webp   resized image
 *   /media/<collection>/<id>/<field>/<hash>.<ext>          original file
 *
 * The hash comes from the content, so a new upload always gets a new URL.
 */
export const MEDIA_FIELDS = {
  projects: ['image', 'screenshots'],
  blogs: ['image'],
  experiences: ['logo'],
  testimonials: ['avatar'],
  settings: ['logoImage', 'aboutImage', 'heroBannerImage', 'favicon', 'aboutCvFile'],
} as const;

export type MediaCollection = keyof typeof MEDIA_FIELDS;

export const MEDIA_WIDTHS = [480, 800, 1600];

export interface Asset {
  /** URL without width suffix, or a complete external URL when `external` is set. */
  base: string;
  external?: boolean;
  width: number;
  height: number;
  /** Average colour, painted behind the image while it loads. */
  tint: string;
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'application/pdf': 'pdf',
};

export function parseDataUri(value: unknown): { mime: string; ext: string; body: Buffer; hash: string } | null {
  if (typeof value !== 'string' || !value.startsWith('data:')) return null;
  const comma = value.indexOf(',');
  if (comma < 0) return null;
  const meta = value.slice(5, comma);
  const mime = meta.split(';')[0].toLowerCase();
  const ext = EXTENSIONS[mime];
  if (!ext) return null;
  const raw = value.slice(comma + 1);
  const body = meta.includes('base64') ? Buffer.from(raw, 'base64') : Buffer.from(decodeURIComponent(raw));
  return { mime, ext, body, hash: createHash('sha1').update(value).digest('hex').slice(0, 12) };
}

export function mediaBase(collection: MediaCollection, id: string, field: string, hash: string) {
  return `/media/${collection}/${id}/${field}/${hash}`;
}

/** Link to the untouched original (used for the CV, the favicon and admin previews). */
export function fileUrl(collection: MediaCollection, id: string, field: string, value: unknown): string | null {
  const file = parseDataUri(value);
  if (file) return `${mediaBase(collection, id, field, file.hash)}.${file.ext}`;
  return typeof value === 'string' && /^(https?:\/\/|\/)/.test(value) ? value : null;
}

/** The widths generated for a source image: each step up to the first that covers it. */
export function widthsFor(sourceWidth: number): number[] {
  const last = MEDIA_WIDTHS.findIndex((w) => w >= sourceWidth);
  return last === -1 ? MEDIA_WIDTHS : MEDIA_WIDTHS.slice(0, last + 1);
}

export async function toAsset(
  collection: MediaCollection,
  id: string,
  field: string,
  value: unknown
): Promise<Asset | null> {
  const file = parseDataUri(value);
  if (!file) {
    if (typeof value === 'string' && /^(https?:\/\/|\/)/.test(value)) {
      return { base: value, external: true, width: 1200, height: 800, tint: '#1a2436' };
    }
    return null;
  }
  try {
    const image = sharp(file.body);
    const { width = 0, height = 0 } = await image.metadata();
    // The seed script stored 1x1 pixels as stand-ins; treat those as "no image".
    if (width < 8 || height < 8) return null;
    const { data } = await image.resize(1, 1, { fit: 'cover' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
    const tint = `#${[data[0], data[1] ?? data[0], data[2] ?? data[0]].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    return { base: mediaBase(collection, id, field, file.hash), width, height, tint };
  } catch {
    return null;
  }
}

/* ---------- Admin helpers ---------- */

type Doc = Record<string, unknown>;

/** Swap stored data URIs for media URLs so admin lists stay small. */
export function externalizeMedia<T extends Doc>(collection: MediaCollection, doc: T): T {
  const out: Doc = { ...doc };
  const id = String(doc._id);
  for (const field of MEDIA_FIELDS[collection]) {
    const value = out[field];
    if (Array.isArray(value)) {
      out[field] = value.map((item, i) => fileUrl(collection, id, `${field}.${i}`, item) ?? item);
    } else if (value) {
      out[field] = fileUrl(collection, id, field, value) ?? value;
    }
  }
  return out as T;
}

/**
 * Reverse of externalizeMedia for saves: a value that is still a media URL was
 * not changed in the form, so the stored original is kept.
 */
export function restoreMedia(collection: MediaCollection, incoming: Doc, stored: Doc): Doc {
  const out: Doc = { ...incoming };
  const original = (url: string): unknown => {
    const field = url.split('/')[4] ?? '';
    const [name, index] = field.split('.');
    if (!(MEDIA_FIELDS[collection] as readonly string[]).includes(name)) return undefined;
    const value = stored[name];
    return index === undefined ? value : Array.isArray(value) ? value[Number(index)] : undefined;
  };
  for (const field of MEDIA_FIELDS[collection]) {
    const value = out[field];
    if (typeof value === 'string' && value.startsWith('/media/')) {
      delete out[field];
    } else if (Array.isArray(value)) {
      out[field] = value
        .map((item) => (typeof item === 'string' && item.startsWith('/media/') ? original(item) : item))
        .filter(Boolean);
    }
  }
  return out;
}
