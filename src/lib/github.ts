import { unstable_cache } from 'next/cache';
import GithubCopy from '@/models/GithubCopy';
import dbConnect from './db';

export const DEFAULT_GITHUB_USER = 'rifat3790';

export interface Repo { name: string; url: string; language: string; pushedAt: string }
export interface Github {
  /** The first day of the calendar (a Sunday) and the contributions of every day since. */
  start: string; days: number[];
  repoCount: number; repos: Repo[];
}

/** Accepts "name", "@name" or a pasted profile link. */
export function githubUserOf(value: unknown) {
  const name = String(value ?? '').trim().replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
  return /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(name) ? name : '';
}

async function ask(url: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers: { 'User-Agent': 'portfolio-site', ...headers }, cache: 'no-store', signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${url}`);
  return res;
}

/** GitHub has no open API for the calendar without a key, so it is read from the public calendar page. */
async function readCalendar(user: string) {
  const html = await (await ask(`https://github.com/users/${user}/contributions`, { 'Accept-Language': 'en' })).text();
  const dates = new Map<string, string>();
  for (const [cell] of html.matchAll(/<td\b[^>]*data-date[^>]*>/g)) {
    const id = /\bid="([^"]+)"/.exec(cell)?.[1], date = /data-date="(\d{4}-\d\d-\d\d)"/.exec(cell)?.[1];
    if (id && date) dates.set(id, date);
  }
  const counts: [string, number][] = [];
  for (const [, id, n] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+|No) contribution/g)) {
    const date = dates.get(id);
    if (date) counts.push([date, n === 'No' ? 0 : Number(n.replace(/,/g, ''))]);
  }
  if (counts.length < 300) throw new Error('The GitHub calendar could not be read.');
  counts.sort(([a], [b]) => (a < b ? -1 : 1));
  return { start: counts[0][0], days: counts.map(([, n]) => n) };
}

async function readRepos(user: string) {
  // Works without a key; a GITHUB_TOKEN only raises the number of questions GitHub allows per hour.
  const headers: Record<string, string> = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const [profile, repos] = await Promise.all([`/users/${user}`, `/users/${user}/repos?sort=pushed&per_page=20`].map(async (path) => (await ask(`https://api.github.com${path}`, headers)).json()));
  return {
    repoCount: Number(profile.public_repos) || 0,
    repos: (repos as { name: string; html_url: string; language: string | null; pushed_at: string; fork: boolean; archived: boolean; private: boolean }[])
      .filter((r) => !r.private && !r.fork && !r.archived && r.name.toLowerCase() !== user.toLowerCase())
      .slice(0, 4).map((r) => ({ name: r.name, url: r.html_url, language: r.language ?? '', pushedAt: r.pushed_at })),
  };
}

async function load(user: string): Promise<Github> {
  const [calendar, repos] = await Promise.allSettled([readCalendar(user), readRepos(user)]);
  await dbConnect();
  if (calendar.status === 'fulfilled' && repos.status === 'fulfilled') {
    const data = { ...calendar.value, ...repos.value };
    await GithubCopy.updateOne({ _id: user }, { $set: { data } }, { upsert: true }).catch(() => {});
    return data;
  }
  const saved = (await GithubCopy.findById(user).lean())?.data as Github | undefined;
  const days = calendar.status === 'fulfilled' ? calendar.value : saved;
  if (!days) throw new Error('GitHub did not answer and there is no saved copy.');
  const list = repos.status === 'fulfilled' ? repos.value : saved;
  return { start: days.start, days: days.days, repoCount: list?.repoCount ?? 0, repos: list?.repos ?? [] };
}

const cached = unstable_cache(load, ['github-v1'], { revalidate: 1800 });

/** The visitor never waits for GitHub: the answer is stored with the page. Without any answer the section is left out. */
export const getGithub = (user: string): Promise<Github | null> => (user ? cached(user).catch(() => null) : Promise.resolve(null));
