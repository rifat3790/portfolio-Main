import dbConnect from './db';
import { getSite } from './site';
import { incomeOf, spentOf, balanceOf, type Month } from '@/app/admin/wallet/lib';
import { ensureCurrentMonthCreated } from './walletAutoMonth';
import { listContent, isResource } from './resources';
import { loadSettings } from './settings';
import Blog from '@/models/Blog';
import { ChatSession } from '@/models/Chat';
import ContactMessage from '@/models/ContactMessage';
import Project from '@/models/Project';
import Subscriber from '@/models/Subscriber';
import VisitorLog from '@/models/VisitorLog';
import WalletMonth from '@/models/WalletMonth';

const DAY = 86_400_000;
const DHAKA = 6 * 3_600_000;
const HISTORY = 60;

type Group = { _id: string; count: number };
const top = (field: string) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 as const } }, { $limit: 5 }];

/** Things worth fixing on the public site, each with the admin tab where that is done. */
async function siteChecks(drafts: number) {
  const { settings: s, projects, testimonials, posts } = await getSite();
  const noLink = projects.filter((p) => !p.liveLink && !p.githubLink).length, noTech = projects.filter((p) => !p.tech.length).length;
  const about = s.seo.description.length;
  const last = posts.reduce((d, p) => Math.max(d, +new Date(p.createdAt)), 0);
  return [
    { ok: !!s.portrait, text: s.portrait ? 'Portrait is set' : 'Add a portrait photo', tab: 'brand' },
    { ok: !!s.cv, text: s.cv ? 'CV can be downloaded' : 'Upload your CV', tab: 'about' },
    { ok: !!(s.email && s.whatsapp), text: s.email && s.whatsapp ? 'Email and WhatsApp are set' : 'Add your email and WhatsApp number', tab: 'brand' },
    { ok: about >= 70 && about <= 165, text: about >= 70 && about <= 165 ? 'Google description has a good length' : `Google description is ${about} characters, best is 70 to 165`, tab: 'seo' },
    { ok: noLink === 0, text: noLink ? `${noLink} ${noLink === 1 ? 'project has' : 'projects have'} no link` : 'Every project has a link', tab: 'projects' },
    { ok: noTech === 0, text: noTech ? `${noTech} ${noTech === 1 ? 'project has' : 'projects have'} no tech stack` : 'Every project lists its tech', tab: 'projects' },
    { ok: testimonials.length >= 3, text: testimonials.length >= 3 ? `${testimonials.length} testimonials are live` : 'Add at least 3 testimonials', tab: 'testimonials' },
    { ok: drafts === 0, text: drafts ? `${drafts} ${drafts === 1 ? 'article is' : 'articles are'} still a draft` : 'All articles are published', tab: 'blogs' },
    { ok: Date.now() - last < 60 * DAY, text: Date.now() - last < 60 * DAY ? 'New article in the last two months' : 'No new article for two months', tab: 'blogs' },
  ];
}

export async function loadOverview() {
  await dbConnect();
  // Midnight in Dhaka: whole calendar days, today included.
  const today = Math.floor((Date.now() + DHAKA) / DAY) * DAY - DHAKA;
  const since = new Date(today - (HISTORY - 1) * DAY), week = new Date(today - 6 * DAY), month = new Date(today - 29 * DAY);
  const views = { action: 'pageview', createdAt: { $gte: week } };
  const monthName = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'Asia/Dhaka' });
  const [projects, posts, drafts, subscribers, newSubscribers, unreadMessages, unreadChats, messages, days, online, recent, [groups], sheet] = await Promise.all([
    Project.countDocuments(), Blog.countDocuments({ published: true }), Blog.countDocuments({ published: { $ne: true } }),
    Subscriber.countDocuments(), Subscriber.countDocuments({ createdAt: { $gte: month } }),
    ContactMessage.countDocuments({ read: { $ne: true } }), ChatSession.countDocuments({ unreadCount: { $gt: 0 } }),
    ContactMessage.find({}, { name: 1, subject: 1, createdAt: 1, read: 1 }).sort({ createdAt: -1 }).limit(5).lean(),
    VisitorLog.aggregate<{ _id: string; views: number; visitors: string[] }>([
      { $match: { action: 'pageview', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Dhaka' } }, views: { $sum: 1 }, visitors: { $addToSet: '$ip' } } },
    ]),
    VisitorLog.distinct('ip', { createdAt: { $gte: new Date(Date.now() - 5 * 60_000) } }),
    VisitorLog.find({}, { action: 1, pageUrl: 1, country: 1, device: 1, createdAt: 1, 'metadata.title': 1 }).sort({ createdAt: -1 }).limit(6).lean(),
    VisitorLog.aggregate<Record<'pages' | 'countries' | 'devices', Group[]>>([{ $match: views }, { $facet: { pages: top('pageUrl'), countries: top('country'), devices: top('device') } }]),
    WalletMonth.findOne({ monthName }).lean(),
  ]);
  const byDay = new Map(days.map((v) => [v._id, v]));
  const traffic = Array.from({ length: HISTORY }, (_, i) => {
    const date = new Date(since.getTime() + i * DAY + DHAKA).toISOString().slice(0, 10);
    const day = byDay.get(date);
    return { date, views: day?.views ?? 0, visitors: day?.visitors.length ?? 0 };
  });
  const rows = (g: Group[]) => g.map((x) => ({ label: x._id || 'Unknown', count: x.count }));
  const m = sheet as unknown as Month | null;
  return {
    projects, posts, drafts, subscribers, newSubscribers, unreadMessages, unreadChats, messages, traffic, online: online.length, recent,
    pages: rows(groups.pages), countries: rows(groups.countries), devices: rows(groups.devices), checks: await siteChecks(drafts),
    wallet: m && { month: m.monthName, income: incomeOf(m), spent: spentOf(m), balance: balanceOf(m) },
  };
}

export const loadWallet = async () => (await ensureCurrentMonthCreated()).months;

/** Starts loading what a tab shows while its page is still being sent, so the browser need not ask again. */
export function dataFor(tab: string, settingsTab: boolean): Record<string, Promise<unknown>> {
  const start = (load: () => Promise<unknown>) => load().then((d) => JSON.parse(JSON.stringify(d)), () => null);
  if (tab === 'overview') return { overview: start(loadOverview) };
  if (tab === 'wallet') return { wallet: start(loadWallet) };
  if (isResource(tab)) return { [`content/${tab}`]: start(() => listContent(tab)), settings: start(loadSettings) };
  return settingsTab ? { settings: start(loadSettings) } : {};
}
