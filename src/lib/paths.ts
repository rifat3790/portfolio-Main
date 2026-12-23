/** Addresses that open the homepage at one of its sections: the path, and the id of the section. */
export const SECTIONS: Record<string, string> = {
  about: 'about', projects: 'projects', services: 'services', process: 'process', github: 'github', experience: 'experience',
  skills: 'skills', testimonials: 'testimonials', articles: 'blogs', faq: 'faq', contact: 'contact',
};

/** The id of the section an address leads to, "top" for the homepage itself. */
export const sectionOf = (path: string) => (path === '/' ? 'top' : Object.hasOwn(SECTIONS, path.slice(1)) ? SECTIONS[path.slice(1)] : undefined);

/** Links saved as "#about" get a real address, so no address on the site carries a "#". */
export function toPath(url: string) {
  const id = /^\/?#(.*)$/.exec(url)?.[1];
  if (id === undefined) return url;
  return `/${Object.keys(SECTIONS).find((path) => SECTIONS[path] === id) ?? ''}`;
}
