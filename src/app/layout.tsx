import type { Metadata, Viewport } from 'next';
import { Instrument_Sans } from 'next/font/google';
import localFont from 'next/font/local';
import { getSite } from '@/lib/site';
import './globals.css';

const font = Instrument_Sans({ subsets: ['latin'], variable: '--font', display: 'swap' });
// Anybody Medium with only its width axis (lib/wide.ts knows its letter widths).
const display = localFont({ src: '../fonts/anybody-medium.woff2', weight: '500', variable: '--display', display: 'swap' });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2a0716',
};

export async function generateMetadata(): Promise<Metadata> {
  const { settings: s, siteUrl, assetUrl } = await getSite();
  const title = s.seo.title || `${s.name} | ${s.role}`;
  const description = s.seo.description || s.heroText;
  const images = [s.seo.image || '/og.jpg'];
  return {
    metadataBase: new URL(assetUrl),
    title: { default: title, template: `%s | ${s.name}` },
    description,
    keywords: s.seo.keywords,
    authors: [{ name: s.name, url: siteUrl }],
    creator: s.name,
    icons: s.favicon ? { icon: s.favicon, apple: '/apple-icon.png' } : { icon: ['/favicon.ico', '/icon.png'], apple: '/apple-icon.png' },
    manifest: '/manifest.json',
    openGraph: { type: 'website', locale: 'en_US', siteName: s.name, url: siteUrl, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
    robots: { googleBot: { 'max-image-preview': 'large', 'max-snippet': -1 } },
    verification: {
      google: ['SS7ibWZJLzqWLymSqKjIvm_BLRj6aJ_dv9FNqugK-P4', 'JnoN5vpptN87OgIZvo0pMIZdXebRaXO8rtE1a4wguic', s.seo.verification].filter(Boolean),
    },
  };
}

// Runs before the first paint: the saved theme, whether to animate, and the opening shutter (once per visit).
const startScript = `(function(d){d.theme='light';try{if(localStorage.getItem('mode')==='dark')d.theme='dark';if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.motion='';if(location.pathname==='/'&&!sessionStorage.getItem('open')){d.intro='';sessionStorage.setItem('open','1')}}}catch(e){}})(document.documentElement.dataset)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${font.variable} ${display.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: startScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
