import { adminRoute } from '@/lib/api';
import { restoreMedia } from '@/lib/media';
import { refreshSite } from '@/lib/site';
import { loadSettings, settingsToClient } from '@/lib/settings';
import Setting from '@/models/Setting';

type Doc = Record<string, unknown>;

export const GET = adminRoute(loadSettings);

export const POST = adminRoute(async (req) => {
  const { _id, __v, createdAt, updatedAt, ...input } = (await req.json()) as Doc;
  void _id; void __v; void createdAt; void updatedAt;
  const stored = (await Setting.findOne().lean()) as unknown as Doc | null;
  const data = restoreMedia('settings', input, stored ?? {});
  const doc = await Setting.findOneAndUpdate({}, { $set: data }, { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }).lean();
  refreshSite();
  return settingsToClient(doc as unknown as Doc);
});
