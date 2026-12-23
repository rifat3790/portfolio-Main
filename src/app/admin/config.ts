import { BarChart3, BookOpen, Briefcase, FileText, FolderKanban, Gauge, Home, Layers, Mail, MessageSquare, Quote, Search, Send, Settings, User, Wallet, Wrench, type LucideIcon } from 'lucide-react';

export type Values = Record<string, unknown>;

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'textarea' | 'number' | 'date' | 'url' | 'email' | 'select' | 'checkbox' | 'image' | 'images' | 'file' | 'tags' | 'list';
  hint?: string;
  required?: boolean;
  half?: boolean;
  rows?: number;
  min?: number;
  max?: number;
  options?: string[];
  /** Read the choices from this comma-separated setting. */
  optionsFrom?: string;
  default?: unknown;
  /** Longest side for uploaded images, in pixels. */
  size?: number;
  /** For files: also store the original file name in this field. */
  nameField?: string;
  /** For lists: the fields of one row. */
  fields?: Field[];
}

export interface Resource {
  key: string;
  one: string;
  title: string;
  intro: string;
  image?: string;
  heading: string;
  line: (v: Values) => string;
  badge?: (v: Values) => string;
  view?: (v: Values) => string;
  fields: Field[];
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const joined = (...v: unknown[]) => v.map(str).filter(Boolean).join(', ');

export const RESOURCES: Record<string, Resource> = {
  projects: {
    key: 'projects', one: 'project', title: 'Projects', image: 'image', heading: 'title',
    intro: 'Featured projects come first on the homepage. Drag to change the order.',
    line: (v) => joined(v.category, v.duration),
    badge: (v) => (v.isFeatured ? 'Featured' : ''),
    fields: [
      { name: 'title', label: 'Title', required: true, half: true },
      { name: 'category', label: 'Category', type: 'select', optionsFrom: 'projectCategories', default: 'Web Applications', half: true, hint: 'Add categories under Branding.' },
      { name: 'description', label: 'Short description', type: 'textarea', rows: 3, required: true },
      { name: 'image', label: 'Main image', type: 'image', required: true, size: 1600, hint: 'Best at 1600 x 1067 pixels (3:2).' },
      { name: 'screenshots', label: 'More screenshots', type: 'images', size: 1600 },
      { name: 'techStack', label: 'Tech stack', type: 'tags', hint: 'Separate with commas.' },
      { name: 'liveLink', label: 'Live site', type: 'url', half: true },
      { name: 'githubLink', label: 'GitHub link', type: 'url', half: true },
      { name: 'role', label: 'Your role', default: 'Developer', half: true },
      { name: 'duration', label: 'When', half: true, hint: 'For example: June 2026 - July 2026' },
      { name: 'projectType', label: 'Project type', default: 'Web Application', half: true },
      { name: 'password', label: 'Store password', half: true, hint: 'Shown publicly on the project page so visitors can open the store.' },
      { name: 'keyFeatures', label: 'Key features', type: 'textarea', rows: 6, hint: 'One per line.' },
      { name: 'richText', label: 'Full description (HTML)', type: 'textarea', rows: 10 },
      { name: 'isFeatured', label: 'Feature on the homepage', type: 'checkbox' },
    ],
  },
  services: {
    key: 'services', one: 'service', title: 'Services', heading: 'title', intro: 'What visitors can hire you for.',
    line: (v) => str(v.description),
    fields: [
      { name: 'title', label: 'Title', required: true, half: true },
      { name: 'iconName', label: 'Icon', type: 'select', default: 'Code', half: true, options: ['Code', 'Layout', 'Globe', 'Layers', 'Database', 'Palette', 'Smartphone', 'Server', 'Shield', 'ShoppingBag', 'Gauge', 'TrendingUp'] },
      { name: 'description', label: 'Description', type: 'textarea', rows: 4, required: true },
    ],
  },
  experiences: {
    key: 'experiences', one: 'job', title: 'Experience', image: 'logo', heading: 'role', intro: 'Your work history.',
    line: (v) => joined(v.company, v.duration), badge: (v) => (v.isCurrent ? 'Current' : ''),
    fields: [
      { name: 'role', label: 'Role', required: true, half: true },
      { name: 'company', label: 'Company', required: true, half: true },
      { name: 'duration', label: 'When', required: true, half: true, hint: 'For example: August 2025 - Present' },
      { name: 'location', label: 'Location', required: true, half: true },
      { name: 'employmentType', label: 'Employment type', type: 'select', default: 'Full-time', half: true, options: ['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship'] },
      { name: 'isCurrent', label: 'I work here now', type: 'checkbox', half: true },
      { name: 'description', label: 'Summary', type: 'textarea', rows: 4, required: true },
      { name: 'responsibilities', label: 'Responsibilities', type: 'textarea', rows: 6, hint: 'One per line.' },
      { name: 'techStack', label: 'Tools used', type: 'tags', hint: 'Separate with commas.' },
      { name: 'logo', label: 'Company logo', type: 'image', size: 400 },
    ],
  },
  skills: {
    key: 'skills', one: 'skill', title: 'Skills', heading: 'name', intro: 'Grouped by category on the site.',
    line: (v) => `${str(v.category)}, ${Number(v.proficiency) || 0}%`,
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'category', label: 'Group', required: true, default: 'Frontend', half: true },
      { name: 'proficiency', label: 'Level (0 to 100)', type: 'number', min: 0, max: 100, default: 80, required: true, half: true },
    ],
  },
  testimonials: {
    key: 'testimonials', one: 'testimonial', title: 'Testimonials', image: 'avatar', heading: 'name',
    intro: 'Quotes from real clients. The section is hidden while this list is empty.',
    line: (v) => joined(v.role, v.company),
    fields: [
      { name: 'name', label: 'Client name', required: true, half: true },
      { name: 'company', label: 'Company', required: true, half: true },
      { name: 'role', label: 'Role', required: true, half: true },
      { name: 'rating', label: 'Rating (1 to 5)', type: 'number', min: 1, max: 5, default: 5, required: true, half: true },
      { name: 'reviewText', label: 'Quote', type: 'textarea', rows: 5, required: true },
      { name: 'avatar', label: 'Photo', type: 'image', size: 400 },
    ],
  },
  blogs: {
    key: 'blogs', one: 'article', title: 'Articles', image: 'image', heading: 'title', intro: 'Written in Markdown. Drafts are not visible on the site.',
    line: (v) => joined(v.readTime, Array.isArray(v.tags) ? v.tags.slice(0, 3).join(', ') : ''),
    badge: (v) => (v.published ? '' : 'Draft'),
    view: (v) => (v.published ? `/blog/${str(v.slug)}` : ''),
    fields: [
      { name: 'title', label: 'Title', required: true },
      { name: 'slug', label: 'Web address', half: true, hint: 'Leave empty to create it from the title.' },
      { name: 'readTime', label: 'Reading time', default: '5 min read', half: true },
      { name: 'excerpt', label: 'Summary', type: 'textarea', rows: 3, required: true },
      { name: 'content', label: 'Article (Markdown)', type: 'textarea', rows: 18, required: true },
      { name: 'tags', label: 'Tags', type: 'tags', hint: 'Separate with commas.' },
      { name: 'image', label: 'Cover image', type: 'image', size: 1600 },
      { name: 'published', label: 'Published', type: 'checkbox' },
    ],
  },
};

export interface SettingsPage { title: string; intro: string; groups: { title: string; fields: Field[] }[]; preview?: boolean }

const pairs = (prefix: string, count: number, a: [string, string], b: [string, string], long = false): Field[] =>
  Array.from({ length: count }, (_, i) => i + 1).flatMap((n) => [
    { name: `${prefix}${n}${a[0]}`, label: `${a[1]} ${n}`, half: true },
    { name: `${prefix}${n}${b[0]}`, label: `${b[1]} ${n}`, half: true, ...(long ? { type: 'textarea' as const, rows: 2 } : {}) },
  ]);

const copy = (name: string, label: string, long = false): Field => ({ name: `content.sections.${name}`, label, ...(long ? { type: 'textarea', rows: 2 } : { half: true }) });

export const SETTINGS: Record<string, SettingsPage> = {
  hero: {
    title: 'Hero', intro: 'The first screen of the homepage.',
    groups: [
      { title: 'Text', fields: [
        { name: 'heroTitle', label: 'Headline', required: true, half: true },
        { name: 'heroTitleCursive', label: 'Second line', half: true },
        { name: 'heroSubtitle', label: 'Introduction', type: 'textarea', rows: 3 },
        { name: 'typewriterRoles', label: 'Roles', hint: 'The first three are the stickers on the headline. Separate with commas.' },
        { name: 'heroShowFreelanceBadge', label: 'Show availability', type: 'checkbox', half: true },
        { name: 'heroFreelanceText', label: 'Availability text', half: true },
      ] },
      { title: 'Buttons', fields: [
        { name: 'heroBtn1Text', label: 'Main button', half: true }, { name: 'heroBtn1Url', label: 'Main button link', half: true },
        { name: 'heroBtn2Text', label: 'Second button', half: true, hint: 'Used when no CV is uploaded.' }, { name: 'heroBtn2Url', label: 'Second button link', half: true },
      ] },
      { title: 'Images', fields: [
        { name: 'logoImage', label: 'Portrait', type: 'image', size: 1000, hint: 'Square photo, at least 800 x 800 pixels.' },
        { name: 'heroBannerImage', label: 'Background image (optional)', type: 'image', size: 1600 },
      ] },
      { title: 'Numbers', fields: pairs('stat', 4, ['Value', 'Number'], ['Label', 'Label']) },
    ],
  },
  about: {
    title: 'About', intro: 'Your story, photo and CV.',
    groups: [
      { title: 'Story', fields: [
        { name: 'aboutTitle', label: 'Heading', half: true }, { name: 'aboutName', label: 'Full name', half: true },
        { name: 'aboutText', label: 'Text', type: 'textarea', rows: 7 },
        { name: 'aboutQuoteText', label: 'Quote', type: 'textarea', rows: 3 },
        { name: 'aboutLocation', label: 'Location', half: true },
        { name: 'aboutImage', label: 'Photo', type: 'image', size: 1600, hint: 'Portrait format works best (4:5).' },
      ] },
      { title: 'CV', fields: [
        { name: 'aboutCvText', label: 'Button text', half: true },
        { name: 'aboutCvUrl', label: 'Link instead of a file', half: true },
        { name: 'aboutCvFile', label: 'CV file (PDF)', type: 'file', nameField: 'aboutCvFileName' },
      ] },
      { title: 'Strengths', fields: pairs('aboutFeature', 3, ['Title', 'Title'], ['Desc', 'Description'], true) },
      { title: 'Values', fields: pairs('aboutValue', 4, ['Title', 'Title'], ['Desc', 'Description'], true) },
    ],
  },
  content: {
    title: 'Page content', intro: 'Section headings, the process and the questions on the homepage.',
    groups: [
      { title: 'Section headings', fields: [
        copy('workTitle', 'Projects heading'), copy('hireLabel', 'Hire button text'), copy('workIntro', 'Projects introduction', true),
        copy('servicesTitle', 'Services heading'), copy('processTitle', 'Process heading'), copy('servicesIntro', 'Services introduction', true),
        copy('githubTitle', 'GitHub heading'), copy('githubIntro', 'GitHub introduction', true),
        copy('experienceTitle', 'Experience heading'), copy('skillsTitle', 'Skills heading'), copy('experienceIntro', 'Experience introduction', true), copy('skillsIntro', 'Skills introduction', true),
        copy('testimonialsTitle', 'Testimonials heading'), copy('blogTitle', 'Articles heading'), copy('blogIntro', 'Articles introduction', true),
        copy('faqTitle', 'Questions heading'), copy('newsletterTitle', 'Newsletter heading'),
        copy('contactTitle', 'Contact heading'), copy('contactIntro', 'Contact introduction', true),
      ] },
      { title: 'Process', fields: [{ name: 'content.process', label: 'Step', type: 'list', fields: [{ name: 'title', label: 'Title', required: true }, { name: 'description', label: 'Description', type: 'textarea', rows: 2 }] }] },
      { title: 'Questions', fields: [{ name: 'content.faqs', label: 'Question', type: 'list', fields: [{ name: 'question', label: 'Question', required: true }, { name: 'answer', label: 'Answer', type: 'textarea', rows: 3, required: true }] }] },
    ],
  },
  brand: {
    title: 'Branding', intro: 'Name, menu, contact details and layout.',
    groups: [
      { title: 'Brand', fields: [
        { name: 'logoText', label: 'Name in the header', required: true, half: true }, { name: 'headerFooterRole', label: 'Role', half: true },
        { name: 'footerText', label: 'Footer text' },
        { name: 'favicon', label: 'Browser tab icon', type: 'image', size: 256 },
      ] },
      { title: 'Contact', fields: [
        { name: 'email', label: 'Email', type: 'email', half: true }, { name: 'phone', label: 'Phone', half: true },
        { name: 'whatsapp', label: 'WhatsApp number', half: true, hint: 'With country code.' },
        { name: 'githubUser', label: 'GitHub username', half: true, hint: 'Used for the link and the GitHub section. Leave empty to hide both.' },
        { name: 'githubHide', label: 'GitHub repositories to hide', half: true, hint: 'Names, separated with commas.' }, { name: 'linkedin', label: 'LinkedIn profile', type: 'url', half: true },
      ] },
      { title: 'Menu', fields: [{ name: 'navbarLinks', label: 'Link', type: 'list', fields: [{ name: 'label', label: 'Text', required: true, half: true }, { name: 'url', label: 'Link', required: true, half: true, hint: 'For example /about, /projects, /work or /blog' }] }] },
      { title: 'Projects', fields: [
        { name: 'projectCategories', label: 'Categories', hint: 'Separate with commas.' },
        { name: 'projectsPerRow', label: 'Columns on the projects page', type: 'number', min: 2, max: 4, half: true },
      ] },
    ],
  },
  seo: {
    title: 'Search (SEO)', intro: 'How the site appears on Google and when it is shared.', preview: true,
    groups: [
      { title: 'Search result', fields: [
        { name: 'seoTitle', label: 'Title', hint: 'About 60 characters.' },
        { name: 'seoDescription', label: 'Description', type: 'textarea', rows: 3, hint: 'About 155 characters.' },
        { name: 'seoKeywords', label: 'Keywords', type: 'textarea', rows: 4, hint: 'Separate with commas. Google ignores these.' },
      ] },
      { title: 'Site', fields: [
        { name: 'canonicalUrl', label: 'Main address (canonical)', type: 'url', half: true, hint: 'The address Google should show.' },
        { name: 'alternateUrl', label: 'Second address', type: 'url', half: true, hint: 'The same site on another address. Added to the sitemap and structured data.' },
        { name: 'ogImageUrl', label: 'Share image link', type: 'url', hint: 'Leave empty to use the default image.' },
        { name: 'googleSiteVerification', label: 'Google verification code' },
      ] },
    ],
  },
};

export const NAV: { title: string; items: { id: string; label: string; icon: LucideIcon }[] }[] = [
  { title: 'Inbox', items: [
    { id: 'overview', label: 'Overview', icon: Gauge }, { id: 'chat', label: 'Live chat', icon: MessageSquare },
    { id: 'messages', label: 'Messages', icon: Send }, { id: 'newsletter', label: 'Newsletter', icon: Mail }, { id: 'analytics', label: 'Visitors', icon: BarChart3 },
  ] },
  { title: 'Content', items: [
    { id: 'projects', label: 'Projects', icon: FolderKanban }, { id: 'services', label: 'Services', icon: Wrench }, { id: 'experiences', label: 'Experience', icon: Briefcase },
    { id: 'skills', label: 'Skills', icon: Layers }, { id: 'testimonials', label: 'Testimonials', icon: Quote }, { id: 'blogs', label: 'Articles', icon: BookOpen },
  ] },
  { title: 'Site', items: [
    { id: 'hero', label: 'Hero', icon: Home }, { id: 'about', label: 'About', icon: User }, { id: 'content', label: 'Page content', icon: FileText },
    { id: 'brand', label: 'Branding', icon: Settings }, { id: 'seo', label: 'Search (SEO)', icon: Search },
  ] },
  { title: 'Personal', items: [{ id: 'wallet', label: 'Wallet', icon: Wallet }] },
];
