import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowRight, Code, Database, Download, Gauge, Globe, Layers, LayoutTemplate, Palette, Plus, Search, Server, Shield, ShoppingBag, Smartphone, Star, type LucideIcon } from 'lucide-react';
import type { Site, SiteProject } from '@/lib/site';
import { Barcode, Go } from './bits';
import Pic from './Pic';
import PostRow from './PostRow';
import Silk from './Silk';
import SkillBin, { type Pill } from './SkillBin';
import Wide from './Wide';
import WorkCard from './WorkCard';
import { ContactForm } from './client';

/** The sections of the homepage, in the order page.tsx gives them. */
interface Props { site: Site }

const SERVICE_ICONS: Record<string, LucideIcon> = {
  code: Code, layout: LayoutTemplate, globe: Globe, layers: Layers, database: Database, palette: Palette, smartphone: Smartphone,
  cpu: Server, server: Server, shield: Shield, shoppingbag: ShoppingBag, shopify: ShoppingBag, gauge: Gauge, trendingup: Search,
};

const iconOf = (name: string) => SERVICE_ICONS[name.toLowerCase()] ?? Code;

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** Featured projects first, then the order set in the admin. */
const featuredFirst = (projects: SiteProject[]) => [...projects].sort((a, b) => Number(b.featured) - Number(a.featured));

export function Hero({ site }: Props) {
  const s = site.settings;
  return (
    <section className="hero">
      <Silk />
      {s.banner && <Pic asset={s.banner} alt="" sizes="100vw" eager className="hero-banner" />}
      <div className="wrap hero-in">
        <div className="hero-title">
          <Wide as="h1" text={s.heroTitle} lines={[2, 3]} em={[4.9, 2.4]} live />
          <ul className="stickers" aria-label="What I do">{s.roles.slice(0, 3).map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        {s.heroLine && <p className="hero-line">{s.heroLine}</p>}
        {s.portrait && (
          <div className="hang" data-swing="17">
            <figure className="tag" data-grab>
              <Pic asset={s.portrait} alt={`Portrait of ${s.name}`} sizes="300px" eager />
              <figcaption>
                <strong>{s.name}</strong>
                {s.available && <span className="status"><i aria-hidden />{s.available}</span>}
                <Barcode text={s.name} />
              </figcaption>
            </figure>
          </div>
        )}
        <div className="hero-side">
          <p className="lede">{s.heroText}</p>
          <div className="actions">
            <Link href={s.button1.href} className="btn btn-main"><Go>{s.button1.label}</Go></Link>
            {s.cv
              ? <a href={s.cv} download={s.cvName} className="btn btn-quiet"><Download size={17} aria-hidden /> {s.cvLabel}</a>
              : <Link href={s.button2.href} className="btn btn-quiet">{s.button2.label}</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}

function Tape({ items, back }: { items: string[]; back?: boolean }) {
  return (
    <div className={`tape${back ? ' back' : ''}`} data-tape style={vars({ '--time': `${items.join('').length * 0.22 + 12}s` })} aria-hidden={back}>
      {[0, 1].map((n) => <p key={n} aria-hidden={n === 1}>{items.map((t) => <span key={t}>{t}</span>)}</p>)}
    </div>
  );
}

export function Tapes({ site }: Props) {
  const { projects, services } = site;
  if (!projects.length) return null;
  return (
    <div className="tapes" aria-label="Projects I have shipped">
      <Tape items={projects.slice(0, 14).map((p) => p.title)} />
      <Tape items={services.length ? services.map((v) => v.title) : projects.slice(14, 28).map((p) => p.title)} back />
    </div>
  );
}

export function About({ site }: Props) {
  const s = site.settings;
  const about = s.aboutText.split(/\s+/);
  return (
    <section id="about" className="about" data-scene="pin">
      <div className="about-hold">
        <div className="wrap">
          <h2 className="small-title">{s.aboutTitle}</h2>
          <p className={`fill${about.length > 48 ? ' long' : ''}`} style={vars({ '--n': about.length })}>
            {about.map((w, i) => <span key={i} style={vars({ '--i': i })}>{w} </span>)}
          </p>
          {s.features.length > 0 && <ul className="about-stickers">{s.features.map((f, i) => <li key={f.title} style={vars({ '--i': i })}><strong>{f.title}</strong><span>{f.description}</span></li>)}</ul>}
        </div>
      </div>
    </section>
  );
}

export function Projects({ site }: Props) {
  const { projects, content: { sections: c } } = site;
  const work = featuredFirst(projects).slice(0, 8);
  if (!work.length) return null;
  return (
    <section id="projects" className="rail" data-scene="pin" style={vars({ '--n': work.length })}>
      <div className="rail-hold">
        <div className="rail-track" data-swing tabIndex={0} role="group" aria-label={c.workTitle}>
          <div className="rail-head"><Wide text={c.workTitle} em={[4.6, 3.4]} /><p className="lede">{c.workIntro}</p></div>
          {work.map((p, i) => (
            <div className="hanger" key={p.id} data-in style={vars({ '--m': [1, 0.72, 1.2, 0.85][i % 4], '--rest': `${[-1.6, 1.1, -0.7, 1.8][i % 4]}deg` })}>
              <WorkCard project={p} sizes="(max-width: 900px) 88vw, 64vh" />
            </div>
          ))}
          <Link href="/work" className="rail-end"><Wide as="span" text={`See all ${projects.length} projects`} lines={[3, 3]} em={[3, 3]} /><span className="go-dot" aria-hidden><ArrowRight size={34} /></span></Link>
        </div>
      </div>
    </section>
  );
}

export function Services({ site }: Props) {
  const { services, content: { sections: c } } = site;
  if (!services.length) return null;
  return (
    <section id="services" className="dial" data-scene="step" data-steps={services.length} style={vars({ '--n': services.length, '--step': `${Math.min(45, 360 / services.length)}deg` })}>
      <div className="dial-hold">
        <div className="dial-face" aria-hidden><span className="dial-hub">{services.map((v, i) => { const Icon = iconOf(v.icon); return <Icon key={v.id} data-step={i} strokeWidth={1.1} />; })}</span></div>
        <ol className="dial-names" aria-hidden>{services.map((v, i) => <li key={v.id} data-step={i} style={vars({ '--i': i })}>{v.title}</li>)}</ol>
        <div className="dial-side">
          <Wide text={c.servicesTitle} em={[5, 3.6]} />
          <p className="lede dial-intro">{c.servicesIntro}</p>
          <ul className="dial-list">{services.map((v, i) => <li key={v.id} data-step={i}><h3>{v.title}</h3><p>{v.description}</p></li>)}</ul>
          <Link href="/contact" className="btn btn-main"><Go>{c.hireLabel}</Go></Link>
        </div>
      </div>
    </section>
  );
}

export function Process({ site }: Props) {
  const { settings: s, content } = site;
  const c = content.sections;
  if (!content.process.length) return null;
  return (
    <section id="process" className="till">
      <div className="wrap till-in">
        <div className="till-side">
          <Wide text={c.processTitle} em={[4.2, 3.4]} />
          <Link href="/contact" className="btn btn-main"><Go>{c.hireLabel}</Go></Link>
        </div>
        <div className="printer" data-scene="enter">
          <div className="receipt">
            <p className="receipt-top"><strong>{s.brand}</strong>{s.location}</p>
            <ol>{content.process.map((x) => <li key={x.title}><h3>{x.title}</h3><p>{x.description}</p></li>)}</ol>
            {s.stats.length > 0 && <dl>{s.stats.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>}
            <Barcode text={s.brand + s.email} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function Portrait({ site }: Props) {
  const s = site.settings;
  const quote = s.aboutQuote.split(/\s+/);
  if (!s.photo && !s.aboutQuote && !s.values.length) return null;
  return (
    <section className="room" data-scene="pin">
      <div className="room-hold">
        <div className="wrap room-in">
          {s.photo && (
            <div className="stage">
              <figure className="mirror" data-tilt>
                {[1, 2, 3, 4, 5, 6].map((i) => <i key={i} className="ring" aria-hidden style={vars({ '--i': i })} />)}
                <div className="frame"><span className="glass"><Pic asset={s.photo} alt={s.name} sizes="(max-width: 900px) 76vw, 540px" /></span></div>
              </figure>
            </div>
          )}
          <div className="room-side">
            {s.aboutQuote && <blockquote style={vars({ '--n': quote.length })}>{quote.map((w, i) => <span key={i} style={vars({ '--i': i })}>{w} </span>)}</blockquote>}
            {s.values.length > 0 && <ul className="cards">{s.values.map((v, i) => <li key={v.title} style={vars({ '--i': i, '--n': s.values.length })}><h3>{v.title}</h3><p>{v.description}</p></li>)}</ul>}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Experience({ site }: Props) {
  const { experiences, content: { sections: c } } = site;
  if (!experiences.length) return null;
  return (
    <section id="experience" className="wrap block jobs">
      <div className="head"><Wide text={c.experienceTitle} /><p className="lede">{c.experienceIntro}</p></div>
      {experiences.map((e, i) => (
        <details key={e.id} name="experience" open={i === 0} className="job">
          <summary>
            <span className="logo">{e.logo ? <Pic asset={e.logo} alt="" sizes="64px" /> : e.company.charAt(0)}</span>
            <span className="job-name">{e.company}</span>
            <span className="job-role">{e.role}</span>
            <span className="job-when">{e.duration}</span>
            <Plus size={26} aria-hidden className="fold-icon" />
          </summary>
          <div className="job-body">
            <div><p>{e.description}</p><p className="muted">{[e.type, e.location].filter(Boolean).join(', ')}</p><Tags items={e.tech} /></div>
            {e.duties.length > 0 && <ul>{e.duties.map((d) => <li key={d}>{d}</li>)}</ul>}
          </div>
        </details>
      ))}
    </section>
  );
}

export function Skills({ site }: Props) {
  const { projects, skills, content: { sections: c } } = site;
  const groups = [...new Set(skills.map((k) => k.category))];
  const uses = Object.entries(projects.flatMap((p) => p.tech).reduce<Record<string, number>>((n, t) => ({ ...n, [t]: (n[t] ?? 0) + 1 }), {}))
    .filter(([name]) => !skills.some((k) => k.name === name)).sort((a, b) => b[1] - a[1]).slice(0, 14);
  const pills: Pill[] = [
    ...skills.map((k) => ({ name: k.name, note: `${k.level}%`, group: groups.indexOf(k.category) % 4, size: 0.8 + k.level / 220 })),
    ...uses.map(([name, n]) => ({ name, note: `${n} project${n === 1 ? '' : 's'}`, group: 4, size: 0.85 + Math.min(n, 30) / 110 })),
  ];
  if (!pills.length) return null;
  return (
    <section id="skills" className="skills">
      <div className="wrap">
        <div className="head"><Wide text={c.skillsTitle} /><p className="lede">{c.skillsIntro}</p></div>
        <ul className="key">{groups.map((g, i) => <li key={g} data-group={i % 4}>{g}</li>)}{uses.length > 0 && <li data-group={4}>Used in projects</li>}</ul>
      </div>
      <SkillBin pills={pills} />
    </section>
  );
}

export function Reviews({ site }: Props) {
  const { testimonials, content: { sections: c } } = site;
  if (!testimonials.length) return null;
  return (
    <section id="testimonials" className="reviews" data-scene="pin" style={vars({ '--n': testimonials.length })}>
      <div className="reviews-hold wrap">
        <Wide text={c.testimonialsTitle} em={[6.4, 3.4]} />
        <div className="reviews-stack">
          {testimonials.map((t, i) => (
            <figure key={t.id} style={vars({ '--i': i, '--side': i % 2 ? 1 : -1 })}>
              <div className="stars" role="img" aria-label={`${t.rating} out of 5 stars`}>{Array.from({ length: t.rating }, (_, n) => <Star key={n} size={24} fill="currentColor" aria-hidden />)}</div>
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                <span className="logo">{t.avatar ? <Pic asset={t.avatar} alt="" sizes="56px" /> : t.name.charAt(0)}</span>
                <span><strong>{t.name}</strong>{[t.role, t.company].filter(Boolean).join(', ')}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Posts({ site }: Props) {
  const { posts, content: { sections: c } } = site;
  if (!posts.length) return null;
  return (
    <section id="blogs" className="wrap block">
      <div className="head"><Wide text={c.blogTitle} /><p className="lede">{c.blogIntro}</p></div>
      <div className="posts">{posts.slice(0, 3).map((p) => <PostRow key={p.id} post={p} />)}</div>
      {posts.length > 3 && <Link href="/blog" className="btn btn-main center"><Go>Read all {posts.length} articles</Go></Link>}
    </section>
  );
}

export function Faq({ site }: Props) {
  const { faqs, sections: c } = site.content;
  if (!faqs.length) return null;
  return (
    <section id="faq" className="wrap block faq">
      <div className="faq-side"><Wide text={c.faqTitle} em={[4.6, 3.4]} /></div>
      <div>
        {faqs.map((f, i) => (
          <details key={f.question} name="faq" open={i === 0}>
            <summary>{f.question}</summary>
            <div className="answer"><p>{f.answer}</p></div>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Contact({ site }: Props) {
  const { settings: s, content: { sections: c } } = site;
  return (
    <section id="contact" className="contact">
      <div className="wrap contact-in">
        <div className="contact-side"><Wide text={c.contactTitle} em={[4.4, 3.4]} /><p className="lede">{c.contactIntro}</p></div>
        <div className="parcel">
          <div className="parcel-to">
            <div><span>To</span><strong>{s.name}</strong>{s.location && <p>{s.location}</p>}</div>
            <ul>
              {s.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
              {s.phone && <li><a href={`tel:${s.phone}`}>{s.phone}</a></li>}
              {s.whatsapp && <li><a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a></li>}
            </ul>
          </div>
          <ContactForm email={s.email} />
          <div className="parcel-end"><Barcode text={s.email || s.name} /></div>
        </div>
      </div>
    </section>
  );
}

function Tags({ items }: { items: string[] }) {
  return items.length ? <ul className="tags">{items.map((t) => <li key={t}>{t}</li>)}</ul> : null;
}
