import dbConnect from './db';
import { externalizeMedia } from './media';
import { DEFAULT_GITHUB_USER } from './github';
import { toPath } from './paths';
import { resolveContent } from './site-content';
import Setting from '@/models/Setting';

type Doc = Record<string, unknown>;

/** Settings as the admin sees them: files as links, page copy with its defaults filled in. */
export function settingsToClient(doc: Doc) {
  const link = (v: unknown) => (typeof v === 'string' ? toPath(v) : v);
  const nav = Array.isArray(doc.navbarLinks) ? doc.navbarLinks.map((l) => ({ ...l, url: link(l?.url) })) : doc.navbarLinks;
  return { ...externalizeMedia('settings', doc), navbarLinks: nav, githubUser: doc.githubUser ?? DEFAULT_GITHUB_USER, heroBtn1Url: link(doc.heroBtn1Url), heroBtn2Url: link(doc.heroBtn2Url), content: resolveContent(doc.content) };
}

export async function loadSettings() {
  await dbConnect();
  const doc = (await Setting.findOne().lean()) ?? (await Setting.create({})).toObject();
  return settingsToClient(doc as unknown as Doc);
}
