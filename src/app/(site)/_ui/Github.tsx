import type { CSSProperties } from 'react';
import { Lock } from 'lucide-react';
import { getGithub } from '@/lib/github';
import type { Site } from '@/lib/site';
import { Go } from './bits';
import City from './City';
import Wide from './Wide';

const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** The year on GitHub: a flat calendar that turns into a city of gold bars, and the projects worked on last. */
export default async function Github({ site }: { site: Site }) {
  const { settings: { githubUser, githubHide, github: url }, content: { sections: c } } = site;
  const data = await getGithub(githubUser);
  if (!data) return null;

  const { days, start, repoCount } = data;
  const plain = (name: string) => name.toLowerCase().replace(/[-_\s]+/g, ' ').trim();
  const hidden = githubHide.map(plain);
  const repos = data.repos.filter((r) => !hidden.includes(plain(r.name))).slice(0, 4);
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7).reduce((a, b) => a + b, 0));
  const facts = [
    [days.reduce((a, b) => a + b, 0), 'contributions'], [days.filter(Boolean).length, 'active days'],
    [Math.max(...weeks), 'in the best week'], [repoCount, 'public repositories'],
  ].filter(([n]) => n) as [number, string][];

  return (
    <section id="github" className="git">
      <div className="git-scene" data-scene="pin">
        <div className="git-hold">
          <div className="wrap git-head">
            <div><Wide text={c.githubTitle} em={[5.6, 4.4]} /><p className="lede">{c.githubIntro}</p></div>
            <dl>{facts.map(([n, label]) => <div key={label}><dt>{label}</dt><dd style={{ '--of': n } as CSSProperties}><span>{n}</span></dd></div>)}</dl>
          </div>
          <City days={days} start={start} />
        </div>
      </div>
      <div className="wrap git-last">
        {repos.length > 0 && (
          <>
            <h3>Latest pushes</h3>
            <ul>
              {repos.map((r, i) => {
                const plate = <><strong>{r.name.replace(/[-_]+/g, ' ')}</strong><span>{!r.url && <Lock size={15} role="img" aria-label="Private" />}{r.language || (r.url ? '' : 'Private')}</span><time dateTime={r.pushedAt}>{date(r.pushedAt)}</time></>;
                return <li key={r.name} data-in style={{ '--i': i } as CSSProperties}>{r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="plate">{plate}</a> : <div className="plate">{plate}</div>}</li>;
              })}
            </ul>
          </>
        )}
        <a href={url} target="_blank" rel="noreferrer" className="btn btn-main"><Go>See my GitHub</Go></a>
      </div>
    </section>
  );
}
