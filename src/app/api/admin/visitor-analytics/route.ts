import { adminRoute } from '@/lib/api';
import { ChatSession } from '@/models/Chat';
import ContactMessage from '@/models/ContactMessage';
import Subscriber from '@/models/Subscriber';
import VisitorLog from '@/models/VisitorLog';

const HOURS: Record<string, number> = { '24h': 24, '7d': 168, '30d': 720 };
const ACTIONS: Record<string, string> = {
  click_project: 'Opened a project', download_cv: 'Downloaded the CV', open_chat: 'Opened the chat', submit_contact: 'Sent a contact message',
  click_github: 'Opened GitHub', click_linkedin: 'Opened LinkedIn', click_service: 'Clicked a service',
};

type Group = { _id: string | null; count: number; visitors: string[] };
type Contact = { email?: string; userEmail?: string; name?: string; userName?: string; createdAt: Date };

const by = (field: string) => [
  { $group: { _id: `$${field}`, count: { $sum: 1 }, visitors: { $addToSet: '$ip' } } },
  { $sort: { count: -1 as const } },
];

export const GET = adminRoute(async (req) => {
  const hours = HOURS[req.nextUrl.searchParams.get('range') ?? ''];
  const match = hours ? { createdAt: { $gte: new Date(Date.now() - hours * 3_600_000) } } : {};
  const views = { $match: { action: 'pageview' } };
  const [[logs], messages, chats, subscribers] = await Promise.all([
    VisitorLog.aggregate<Record<'actions' | 'countries' | 'pages' | 'devices' | 'browsers' | 'all', Group[]>>([
      { $match: match },
      { $facet: { all: by('null'), actions: by('action'), countries: [views, ...by('country')], pages: [views, ...by('pageUrl'), { $limit: 10 }], devices: [views, ...by('device')], browsers: [views, ...by('browser')] } },
    ]),
    ContactMessage.find(match, { name: 1, email: 1, createdAt: 1 }).lean<Contact[]>(),
    ChatSession.find(match, { userName: 1, userEmail: 1, createdAt: 1 }).lean<Contact[]>(),
    Subscriber.find(match, { email: 1, createdAt: 1 }).lean<Contact[]>(),
  ]);

  // One row per address, keeping the most direct way the person got in touch.
  const leads = new Map<string, { email: string; name: string; source: string; date: Date }>();
  const add = (list: Contact[], source: string) => list.forEach((c) => {
    const email = (c.email ?? c.userEmail ?? '').trim();
    if (email && !leads.has(email.toLowerCase())) leads.set(email.toLowerCase(), { email, name: c.name ?? c.userName ?? '', source, date: c.createdAt });
  });
  add(messages, 'Contact form');
  add(chats, 'Chat');
  add(subscribers, 'Newsletter');

  const rows = (groups: Group[]) => groups.map((g) => ({ label: g._id || 'Unknown', count: g.count, visitors: g.visitors.length }));
  return {
    visitors: logs.all[0]?.visitors.length ?? 0,
    views: logs.actions.find((a) => a._id === 'pageview')?.count ?? 0,
    messages: messages.length, chats: chats.length, subscribers: subscribers.length,
    countries: rows(logs.countries), pages: rows(logs.pages), devices: rows(logs.devices), browsers: rows(logs.browsers),
    actions: rows(logs.actions.filter((a) => a._id !== 'pageview')).map((a) => ({ ...a, label: ACTIONS[a.label] ?? a.label })),
    leads: [...leads.values()].sort((a, b) => +new Date(b.date) - +new Date(a.date)),
  };
});
