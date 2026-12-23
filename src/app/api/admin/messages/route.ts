import { UserError, adminRoute } from '@/lib/api';
import ContactMessage from '@/models/ContactMessage';

export const GET = adminRoute(() => ContactMessage.find({}).sort({ createdAt: -1 }).lean());

export const PATCH = adminRoute(async (req) => {
  const { id, read } = await req.json();
  const message = await ContactMessage.findByIdAndUpdate(id, { read: !!read }, { returnDocument: 'after' });
  if (!message) throw new UserError('This message no longer exists.', 404);
  return message;
});
