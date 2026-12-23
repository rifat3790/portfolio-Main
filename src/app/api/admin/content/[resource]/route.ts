import { adminRoute } from '@/lib/api';
import { checkId, modelFor, toClient, toStorage } from '@/lib/resources';
import { refreshSite } from '@/lib/site';

type Ctx = { params: Promise<{ resource: string }> };

export const GET = adminRoute<Ctx>(async (_req, { params }) => {
  const { resource } = await params;
  const docs = await modelFor(resource).find({}).sort({ order: 1, createdAt: -1 }).lean();
  return docs.map((doc) => toClient(resource, doc as Record<string, unknown>));
});

export const POST = adminRoute<Ctx>(async (req, { params }) => {
  const { resource } = await params;
  const doc = await modelFor(resource).create(await toStorage(resource, await req.json()));
  refreshSite();
  return toClient(resource, doc.toObject());
});

/** Save a new order: the list of ids in the order they should appear. */
export const PATCH = adminRoute<Ctx>(async (req, { params }) => {
  const { resource } = await params;
  const { ids } = (await req.json()) as { ids: string[] };
  ids.forEach(checkId);
  await modelFor(resource).bulkWrite(ids.map((_id, order) => ({ updateOne: { filter: { _id }, update: { $set: { order } } } })));
  refreshSite();
  return { success: true };
});
