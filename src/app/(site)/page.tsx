import type { Metadata } from 'next';
import { getSite } from '@/lib/site';
import Github from './_ui/Github';
import JsonLd from './_ui/JsonLd';
import { About, Contact, Experience, Faq, Hero, Portrait, Posts, Process, Projects, Reviews, Services, Skills, Tapes } from './_ui/sections';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: { canonical: (await getSite()).siteUrl } };
}

const SECTIONS = [Hero, Tapes, About, Projects, Services, Process, Portrait, Github, Experience, Skills, Reviews, Posts, Faq, Contact];

export default async function Home() {
  const site = await getSite();
  return <><JsonLd site={site} />{SECTIONS.map((Section, i) => <Section key={i} site={site} />)}</>;
}
