import { UserError, adminRoute } from '@/lib/api';
import { checkId, modelFor, toClient, toStorage } from '@/lib/resources';
import { refreshSite } from '@/lib/site';

type Ctx = { params: Promise<{ resource: string; id: string }> };

export const PUT = adminRoute<Ctx>(async (req, { params }) => {
  const { resource, id } = await params;
  checkId(id);
  const model = modelFor(resource);
  const stored = await model.findById(id).lean();
  if (!stored) throw new UserError('This item was already deleted.', 404);
  const data = await toStorage(resource, await req.json(), stored as Record<string, unknown>);
  const doc = await model.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after', runValidators: true }).lean();
  refreshSite();
  return toClient(resource, doc as Record<string, unknown>);
});

export const DELETE = adminRoute<Ctx>(async (_req, { params }) => {
  const { resource, id } = await params;
  checkId(id);
  if (!(await modelFor(resource).findByIdAndDelete(id))) throw new UserError('This item was already deleted.', 404);
  refreshSite();
  return { success: true };
});
