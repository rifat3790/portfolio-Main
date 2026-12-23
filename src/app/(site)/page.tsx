import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Code, Database, Download, Gauge, Globe, Layers, LayoutTemplate, Mail, MapPin, MessageCircle, Palette, Phone, Plus, Search, Server, Shield, ShoppingBag, Smartphone, Star, type LucideIcon } from 'lucide-react';
import { getSite, type Site, type SiteProject } from '@/lib/site';
import JsonLd from './_ui/JsonLd';
import Pic from './_ui/Pic';
import PostRow from './_ui/PostRow';
import WorkCard from './_ui/WorkCard';
import { ContactForm, TiltStage } from './_ui/client';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: { canonical: (await getSite()).siteUrl } };
}

const SERVICE_ICONS: Record<string, LucideIcon> = {
  code: Code, layout: LayoutTemplate, globe: Globe, layers: Layers, database: Database, palette: Palette, smartphone: Smartphone,
  cpu: Server, server: Server, shield: Shield, shoppingbag: ShoppingBag, shopify: ShoppingBag, gauge: Gauge, trendingup: Search,
};

/** Featured projects first, then the order set in the admin. */
const featuredFirst = (projects: SiteProject[]) => [...projects].sort((a, b) => Number(b.featured) - Number(a.featured));

function Hero({ site }: { site: Site }) {
  const s = site.settings;
  const shots = featuredFirst(site.projects).filter((p) => p.image).slice(0, 12);
  const columns = [0, 1, 2].map((c) => shots.filter((_, i) => i % 3 === c));
  return (
    <section className="hero">
      {s.banner && <Pic asset={s.banner} alt="" sizes="100vw" eager className="hero-banner" />}
      <div className="wrap hero-grid">
        <div className="hero-text">
          {s.available && <p className="status"><i aria-hidden />{s.available}</p>}
          <h1>
            <span>{s.heroTitle}</span>
            {s.heroLine && <span className="soft">{s.heroLine}</span>}
          </h1>
          <p className="lede">{s.heroText}</p>
          <div className="actions">
            <a href={s.button1.href} className="btn btn-main">{s.button1.label} <ArrowRight size={18} aria-hidden /></a>
            {s.cv
              ? <a href={s.cv} download={s.cvName} className="btn btn-quiet"><Download size={17} aria-hidden /> {s.cvLabel}</a>
              : <a href={s.button2.href} className="btn btn-quiet">{s.button2.label}</a>}
          </div>
        </div>
        <TiltStage>
          <div className="wall" aria-hidden>
            {columns.map((column, c) => (
              <div className="wall-col" key={c}>
                {[...column, ...column].map((p, i) => p.image && <Pic key={i} asset={p.image} alt="" sizes="320px" eager priority="low" />)}
              </div>
            ))}
          </div>
          {s.portrait && (
            <figure className="portrait">
              <Pic asset={s.portrait} alt={`Portrait of ${s.name}`} sizes="300px" eager priority="high" />
              <figcaption>
                <strong>{s.name}</strong>
                {s.roles.length > 1
                  ? <span className="roles" style={{ '--n': s.roles.length } as React.CSSProperties}><span>{[...s.roles, s.roles[0]].map((r, i) => <span key={i} aria-hidden={i === s.roles.length}>{r}</span>)}</span></span>
                  : <span>{s.role}</span>}
              </figcaption>
            </figure>
          )}
        </TiltStage>
      </div>
    </section>
  );
}

export default async function Home() {
  const site = await getSite();
  const { settings: s, content, projects, services, skills, experiences, testimonials, posts } = site;
  const c = content.sections;
  const work = featuredFirst(projects).slice(0, 7);
  const techUse = Object.entries(
    projects.flatMap((p) => p.tech).reduce<Record<string, number>>((n, t) => ({ ...n, [t]: (n[t] ?? 0) + 1 }), {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 14);
  const skillGroups = [...new Set(skills.map((k) => k.category))];

  return (
    <>
      <JsonLd site={site} />
      <Hero site={site} />

      {projects.length > 0 && (
        <div className="names" aria-label="Projects I have shipped">
          {[0, 1].map((n) => <p key={n} aria-hidden={n === 1}>{projects.map((p) => <span key={p.id}>{p.title}</span>)}</p>)}
        </div>
      )}

      {s.stats.length > 0 && (
        <dl className="wrap stats">
          {s.stats.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}
        </dl>
      )}

      {work.length > 0 && (
        <section id="projects" className="wrap block">
          <div className="head"><h2>{c.workTitle}</h2><p>{c.workIntro}</p></div>
          <div className="work-grid">
            {work.map((p, i) => <WorkCard key={p.id} project={p} lead={i === 0} sizes={i === 0 ? '(max-width: 1100px) 92vw, 800px' : '(max-width: 760px) 92vw, 640px'} />)}
          </div>
          <Link href="/work" className="btn btn-quiet center">See all {projects.length} projects <ArrowRight size={18} aria-hidden /></Link>
        </section>
      )}

      {services.length > 0 && (
        <section id="services" className="band">
          <div className="wrap block split">
            <div className="split-side"><h2>{c.servicesTitle}</h2><p>{c.servicesIntro}</p><a href="#contact" className="btn btn-main">{c.hireLabel}</a></div>
            <ul className="services">
              {services.map((v) => {
                const Icon = SERVICE_ICONS[v.icon.toLowerCase()] ?? Code;
                return <li key={v.id}><Icon size={24} strokeWidth={1.6} aria-hidden /><h3>{v.title}</h3><p>{v.description}</p></li>;
              })}
            </ul>
          </div>
        </section>
      )}

      {content.process.length > 0 && (
        <section id="process" className="wrap block">
          <div className="head"><h2>{c.processTitle}</h2></div>
          <ol className="process">{content.process.map((x) => <li key={x.title}><h3>{x.title}</h3><p>{x.description}</p></li>)}</ol>
        </section>
      )}

      <section id="about" className="wrap block about">
        {s.photo && <Pic asset={s.photo} alt={s.name} sizes="(max-width: 900px) 92vw, 440px" className="about-photo" />}
        <div>
          <h2>{s.aboutTitle}</h2>
          <p className="about-text"><span>{s.aboutText}</span></p>
          {s.features.length > 0 && <ul className="points">{s.features.map((f) => <li key={f.title}><h3>{f.title}</h3><p>{f.description}</p></li>)}</ul>}
          {s.aboutQuote && <blockquote>{s.aboutQuote}</blockquote>}
        </div>
        {s.values.length > 0 && <ul className="values">{s.values.map((v) => <li key={v.title}><h3>{v.title}</h3><p>{v.description}</p></li>)}</ul>}
      </section>

      {experiences.length > 0 && (
        <section id="experience" className="band">
          <div className="wrap block split">
            <div className="split-side"><h2>{c.experienceTitle}</h2><p>{c.experienceIntro}</p></div>
            <div>
              {experiences.map((e, i) => (
                <details key={e.id} name="experience" open={i === 0} className="fold job">
                  <summary>
                    <span className="logo">{e.logo ? <Pic asset={e.logo} alt="" sizes="56px" /> : e.company.charAt(0)}</span>
                    <span><strong>{e.role}</strong><span>{e.company}</span></span>
                    <span className="job-when">{e.duration}</span>
                    <Plus size={20} aria-hidden className="fold-icon" />
                  </summary>
                  <div className="fold-body">
                    <p className="muted">{[e.type, e.location].filter(Boolean).join(', ')}</p>
                    <p>{e.description}</p>
                    {e.duties.length > 0 && <ul>{e.duties.map((d) => <li key={d}>{d}</li>)}</ul>}
                    <Tags items={e.tech} />
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <section id="skills" className="wrap block">
          <div className="head"><h2>{c.skillsTitle}</h2><p>{c.skillsIntro}</p></div>
          <div className="skills">
            {skillGroups.map((g) => (
              <div key={g}>
                <h3>{g}</h3>
                {skills.filter((k) => k.category === g).map((k) => (
                  <div className="skill" key={k.id}>
                    <span>{k.name}</span><span>{k.level}%</span>
                    <i style={{ '--v': k.level / 100 } as React.CSSProperties} aria-hidden />
                  </div>
                ))}
              </div>
            ))}
          </div>
          {techUse.length > 0 && <ul className="tech-use" aria-label="Number of projects using each technology">{techUse.map(([name, n]) => <li key={name}>{name} <b>{n}</b></li>)}</ul>}
        </section>
      )}

      {testimonials.length > 0 && (
        <section id="testimonials" className="band">
          <div className="wrap block">
            <div className="head"><h2>{c.testimonialsTitle}</h2></div>
            <div className="quotes" tabIndex={0} role="group" aria-label={c.testimonialsTitle}>
              {testimonials.map((t) => (
                <figure key={t.id}>
                  <div className="stars" role="img" aria-label={`${t.rating} out of 5 stars`}>{Array.from({ length: t.rating }, (_, i) => <Star key={i} size={17} fill="currentColor" aria-hidden />)}</div>
                  <blockquote>{t.quote}</blockquote>
                  <figcaption>
                    <span className="logo">{t.avatar ? <Pic asset={t.avatar} alt="" sizes="48px" /> : t.name.charAt(0)}</span>
                    <span><strong>{t.name}</strong><span>{[t.role, t.company].filter(Boolean).join(', ')}</span></span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <section id="blogs" className="wrap block">
          <div className="head"><h2>{c.blogTitle}</h2><p>{c.blogIntro}</p></div>
          <div className="posts">{posts.slice(0, 3).map((p) => <PostRow key={p.id} post={p} />)}</div>
          {posts.length > 3 && <Link href="/blog" className="btn btn-quiet center">Read all {posts.length} articles <ArrowRight size={18} aria-hidden /></Link>}
        </section>
      )}

      {content.faqs.length > 0 && (
        <section id="faq" className="band">
          <div className="wrap block split">
            <div className="split-side"><h2>{c.faqTitle}</h2></div>
            <div>
              {content.faqs.map((f) => (
                <details key={f.question} name="faq" className="fold">
                  <summary><strong>{f.question}</strong><Plus size={20} aria-hidden className="fold-icon" /></summary>
                  <div className="fold-body"><p>{f.answer}</p></div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="contact" className="wrap block contact">
        <div>
          <h2>{c.contactTitle}</h2>
          <p className="lede">{c.contactIntro}</p>
          <ul className="channels">
            {s.email && <li><a href={`mailto:${s.email}`}><Mail size={20} aria-hidden />{s.email}<ArrowUpRight size={18} aria-hidden /></a></li>}
            {s.whatsapp && <li><a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle size={20} aria-hidden />WhatsApp<ArrowUpRight size={18} aria-hidden /></a></li>}
            {s.phone && <li><a href={`tel:${s.phone}`}><Phone size={20} aria-hidden />{s.phone}<ArrowUpRight size={18} aria-hidden /></a></li>}
            {s.location && <li><span><MapPin size={20} aria-hidden />{s.location}</span></li>}
          </ul>
        </div>
        <ContactForm email={s.email} />
      </section>
    </>
  );
}

function Tags({ items }: { items: string[] }) {
  return items.length ? <ul className="tags">{items.map((t) => <li key={t}>{t}</li>)}</ul> : null;
}
