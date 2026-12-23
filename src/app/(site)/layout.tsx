import Link from 'next/link';
import { getSite } from '@/lib/site';
import { ChatLauncher, MobileMenu, NewsletterForm, PageviewTracker, ThemeToggle } from './_ui/client';
import { Go } from './_ui/bits';
import Motion from './_ui/Motion';
import Silk from './_ui/Silk';
import Wide from './_ui/Wide';
import './site.css';

/** "#projects" style links from the admin also have to work on inner pages. */
const toHref = (url: string) => (url.startsWith('#') ? `/${url}` : url);

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { settings: s, content, services } = await getSite();
  const links = s.nav.map((l) => ({ ...l, url: toHref(l.url) }));
  const socials = [
    s.github && { label: 'GitHub', href: s.github },
    s.linkedin && { label: 'LinkedIn', href: s.linkedin },
    s.whatsapp && { label: 'WhatsApp', href: `https://wa.me/${s.whatsapp}` },
  ].filter((x): x is { label: string; href: string } => !!x);
  const socialLinks = socials.map((x) => <a key={x.label} href={x.href} target="_blank" rel="noreferrer">{x.label}</a>);

  return (
    <div className="site" id="top">
      <a href="#main" className="skip">Skip to content</a>
      <div className="shutter" aria-hidden><span>{s.brand}</span></div>
      <header className="nav">
        <Link href="/" className="brand">{s.brand}</Link>
        <nav aria-label="Main">{links.map((l) => <Link key={l.url + l.label} href={l.url} data-text={l.label}><span>{l.label}</span></Link>)}</nav>
        <ThemeToggle />
        <Link href="/#contact" className="btn btn-sun nav-cta"><Go>{content.sections.hireLabel}</Go></Link>
        <MobileMenu links={[...links, { label: content.sections.hireLabel, url: '/#contact' }]}>
          {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
          {socialLinks}
        </MobileMenu>
      </header>

      <main id="main">{children}</main>

      <footer className="footer">
        <Silk />
        <div className="wrap">
          <div className="footer-grid">
            <div className="footer-news">
              <h2>{content.sections.newsletterTitle}</h2>
              <NewsletterForm />
            </div>
            <div>
              <h3>Pages</h3>
              {links.map((l) => <Link key={l.url + l.label} href={l.url}>{l.label}</Link>)}
              <Link href="/work">All projects</Link>
            </div>
            <div>
              <h3>Services</h3>
              {services.slice(0, 6).map((v) => <Link key={v.id} href="/#services">{v.title}</Link>)}
            </div>
            <div>
              <h3>Contact</h3>
              {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
              {s.phone && <a href={`tel:${s.phone}`}>{s.phone}</a>}
              {socialLinks}
              {s.location && <p>{s.location}</p>}
            </div>
          </div>
          <Wide as="p" text={s.name.replace(/^Md\.?\s+/i, '')} lines={[1, 2]} em={[4, 2.4]} live className="footer-name" />
          <div className="footer-end">
            <p>{s.footer}</p>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the admin has its own styles, so load it fresh */}
            <a href="/admin" rel="nofollow">Admin</a>
            <a href="#top">Back to top</a>
          </div>
        </div>
      </footer>

      <ChatLauncher whatsapp={s.whatsapp} phone={s.phone} />
      <PageviewTracker />
      <Motion />
    </div>
  );
}
