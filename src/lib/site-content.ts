/**
 * Page copy that is edited in Admin > Page content and stored on the settings
 * document under `content`. The values here only fill fields that were never saved.
 */
export interface FaqItem { question: string; answer: string }
export interface ProcessStep { title: string; description: string }

export interface SectionCopy {
  hireLabel: string;
  workTitle: string;
  workIntro: string;
  servicesTitle: string;
  servicesIntro: string;
  processTitle: string;
  githubTitle: string;
  githubIntro: string;
  experienceTitle: string;
  experienceIntro: string;
  skillsTitle: string;
  skillsIntro: string;
  testimonialsTitle: string;
  blogTitle: string;
  blogIntro: string;
  faqTitle: string;
  contactTitle: string;
  contactIntro: string;
  newsletterTitle: string;
}

export interface SiteContent { sections: SectionCopy; process: ProcessStep[]; faqs: FaqItem[] }

export const DEFAULT_CONTENT: SiteContent = {
  sections: {
    hireLabel: 'Hire me',
    workTitle: 'Selected work',
    workIntro: 'Shopify stores and web apps I have built, from first layout to launch.',
    servicesTitle: 'What I can build for you',
    servicesIntro: 'Pick one piece or hand me the whole project. The same person designs the structure, writes the code and answers your messages.',
    processTitle: 'How a project runs',
    githubTitle: 'My year on GitHub',
    githubIntro: 'Every tile is a day, and every bar is a day I pushed code. The taller it stands, the more I shipped.',
    experienceTitle: 'Where I have worked',
    experienceIntro: 'Teams I have been part of and what I was responsible for.',
    skillsTitle: 'What I work with',
    skillsIntro: 'The tools I use every week, and how often they show up in the projects on this site.',
    testimonialsTitle: 'What clients say',
    blogTitle: 'Writing',
    blogIntro: 'Notes on building for the web, working in teams and staying sane while doing it.',
    faqTitle: 'Common questions',
    contactTitle: 'Tell me about your project',
    contactIntro: 'A few lines about what you need is enough. I usually reply within a day.',
    newsletterTitle: 'New articles by email',
  },
  process: [
    { title: 'Discover', description: 'We talk through your goals, your customers and what the site has to do.' },
    { title: 'Plan', description: 'I map the pages, features and timeline, and we agree on the scope.' },
    { title: 'Build', description: 'I develop in small steps and share a preview link so you can follow along.' },
    { title: 'Deliver', description: 'I test on real devices, tune the speed, launch and hand everything over.' },
  ],
  faqs: [
    { question: 'What kind of Shopify work do you do?', answer: 'Custom themes and Online Store 2.0 sections in Liquid, theme changes on existing stores, custom Shopify apps and speed improvements.' },
    { question: 'Do you build sites that are not on Shopify?', answer: 'Yes. I build full stack web applications with Next.js, React, Node.js and MongoDB, and I also work with WordPress, Wix, Webflow and Framer.' },
    { question: 'How does a new website get built?', answer: 'In four steps: we discuss your goals, agree on a plan and scope, I build with a preview link you can check at any time, and then I test, launch and hand over.' },
    { question: 'Can you make my existing store faster?', answer: 'Yes. I look at images, scripts, apps and theme code, fix what slows the store down and show you the numbers before and after.' },
    { question: 'How do we start?', answer: 'Send a message with the contact form, or write to me on WhatsApp or live chat. Tell me what you need and when you need it, and I will reply with questions and a proposal.' },
  ],
};

const filled = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

export function resolveContent(saved: unknown): SiteContent {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<SiteContent>;
  const sections = { ...DEFAULT_CONTENT.sections };
  for (const key of Object.keys(sections) as (keyof SectionCopy)[]) {
    const value = s.sections?.[key];
    if (filled(value)) sections[key] = value;
  }
  // A saved empty list is respected (the section is hidden); a missing one falls back.
  return {
    sections,
    process: Array.isArray(s.process) ? s.process.filter((p) => filled(p?.title)) : DEFAULT_CONTENT.process,
    faqs: Array.isArray(s.faqs) ? s.faqs.filter((f) => filled(f?.question) && filled(f?.answer)) : DEFAULT_CONTENT.faqs,
  };
}
