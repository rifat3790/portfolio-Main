import { adminRoute } from '@/lib/api';
import { externalizeMedia, restoreMedia } from '@/lib/media';
import { refreshSite } from '@/lib/site';
import { resolveContent } from '@/lib/site-content';
import Setting from '@/models/Setting';

type Doc = Record<string, unknown>;

/** Settings as the admin sees them: files as links, page copy with its defaults filled in. */
const toClient = (doc: Doc) => ({ ...externalizeMedia('settings', doc), content: resolveContent(doc.content) });

export const GET = adminRoute(async () => {
  const doc = (await Setting.findOne().lean()) ?? (await Setting.create({})).toObject();
  return toClient(doc as unknown as Doc);
});

export const POST = adminRoute(async (req) => {
  const { _id, __v, createdAt, updatedAt, ...input } = (await req.json()) as Doc;
  void _id; void __v; void createdAt; void updatedAt;
  const stored = (await Setting.findOne().lean()) as unknown as Doc | null;
  const data = restoreMedia('settings', input, stored ?? {});
  const doc = await Setting.findOneAndUpdate({}, { $set: data }, { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }).lean();
  refreshSite();
  return toClient(doc as unknown as Doc);
});
