import { unstable_cache } from 'next/cache';
import GithubCopy from '@/models/GithubCopy';
import dbConnect from './db';

export const DEFAULT_GITHUB_USER = 'rifat3790';

/** A private repository has no url. */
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

interface ApiRepo { name: string; html_url: string; language: string | null; pushed_at: string; fork: boolean; archived: boolean; private: boolean; owner: { login: string } }

const askApi = async (path: string, key?: string) => (await ask(`https://api.github.com${path}`, key ? { Authorization: `Bearer ${key}` } : {})).json();

/** With a GITHUB_TOKEN of the same account the private repositories are listed too: by name only, never with a link. */
async function readRepos(user: string) {
  const same = (login: string) => login.toLowerCase() === user.toLowerCase();
  const key = process.env.GITHUB_TOKEN;
  const own = key ? await askApi('/user/repos?affiliation=owner&sort=pushed&per_page=30', key).catch((e) => { console.error('GITHUB_TOKEN does not work, showing public repositories only.', e); }) : undefined;
  const mine = (own as ApiRepo[] | undefined)?.filter((r) => same(r.owner.login));
  const [profile, list] = await Promise.all([askApi(`/users/${user}`, mine && key), mine?.length ? mine : askApi(`/users/${user}/repos?sort=pushed&per_page=30`) as Promise<ApiRepo[]>]);
  return {
    repoCount: Number(profile.public_repos) || 0,
    repos: list.filter((r) => !r.fork && !r.archived && !same(r.name)).slice(0, 20)
      .map((r) => ({ name: r.name, url: r.private ? '' : r.html_url, language: r.language ?? '', pushedAt: r.pushed_at })),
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

const cached = unstable_cache(load, ['github-v2', process.env.GITHUB_TOKEN ? 'all' : 'public'], { revalidate: 1800 });

let buildCopy: Promise<Github> | undefined;

/** The visitor never waits for GitHub: the answer is stored with the page. Without any answer the section is left out. */
export async function getGithub(user: string): Promise<Github | null> {
  if (!user) return null;
  // Many pages are built at once; they share one answer, because GitHub limits the questions per hour.
  return (process.env.NEXT_PHASE === 'phase-production-build' ? (buildCopy ??= cached(user)) : cached(user)).catch(() => null);
}
