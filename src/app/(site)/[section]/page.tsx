import { notFound } from 'next/navigation';
import { SECTIONS } from '@/lib/paths';
import Home, { generateMetadata } from '../page';

/** "/about" and the like are the homepage, which Motion.tsx then scrolls to that section. */
export { generateMetadata };
export const revalidate = 3600;
export const generateStaticParams = () => Object.keys(SECTIONS).map((section) => ({ section }));

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  if (!Object.hasOwn(SECTIONS, (await params).section)) notFound();
  return <Home />;
}
