import type { Metadata, Viewport } from 'next';
import { Geologica } from 'next/font/google';
import { getSite } from '@/lib/site';
import './globals.css';

const font = Geologica({ subsets: ['latin'], axes: ['SHRP'], variable: '--font', display: 'swap' });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f6f8fc' }, { color: '#0a101d' }],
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

// Runs before the first paint, so the page never flashes in the wrong theme.
const themeScript = `try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t==='light'||t==='dark'?t:'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
