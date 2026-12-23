import { adminRoute } from '@/lib/api';
import Blog from '@/models/Blog';
import { ChatSession } from '@/models/Chat';
import ContactMessage from '@/models/ContactMessage';
import Project from '@/models/Project';
import Subscriber from '@/models/Subscriber';
import VisitorLog from '@/models/VisitorLog';

const DAY = 86_400_000;
const DHAKA = 6 * 3_600_000;

export const GET = adminRoute(async () => {
  // Midnight in Dhaka, 13 days ago: gives 14 full calendar days including today.
  const today = Math.floor((Date.now() + DHAKA) / DAY) * DAY - DHAKA;
  const since = new Date(today - 13 * DAY);
  const [projects, posts, subscribers, unreadMessages, unreadChats, messages, views] = await Promise.all([
    Project.countDocuments(),
    Blog.countDocuments({ published: true }),
    Subscriber.countDocuments(),
    ContactMessage.countDocuments({ read: { $ne: true } }),
    ChatSession.countDocuments({ unreadCount: { $gt: 0 } }),
    ContactMessage.find({}, { name: 1, subject: 1, createdAt: 1, read: 1 }).sort({ createdAt: -1 }).limit(5).lean(),
    VisitorLog.aggregate<{ _id: string; views: number; visitors: string[] }>([
      { $match: { action: 'pageview', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Dhaka' } }, views: { $sum: 1 }, visitors: { $addToSet: '$ip' } } },
    ]),
  ]);
  const byDay = new Map(views.map((v) => [v._id, v]));
  const traffic = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(since.getTime() + i * DAY + DHAKA).toISOString().slice(0, 10);
    const day = byDay.get(date);
    return { date, views: day?.views ?? 0, visitors: day?.visitors.length ?? 0 };
  });
  return { projects, posts, subscribers, unreadMessages, unreadChats, messages, traffic };
});
