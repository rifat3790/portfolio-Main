import { UserError, adminRoute } from '@/lib/api';
import Subscriber from '@/models/Subscriber';

export const GET = adminRoute(() => Subscriber.find({}).sort({ createdAt: -1 }).lean());

export const DELETE = adminRoute(async (req) => {
  const id = req.nextUrl.searchParams.get('id');
  if (!id || !(await Subscriber.findByIdAndDelete(id))) throw new UserError('This subscriber was already removed.', 404);
  return { success: true };
});
