import type { Site } from '@/lib/site';

export function JsonLdScript({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

/** Structured data for the homepage, built only from what is on the page. */
export default function JsonLd({ site }: { site: Site }) {
  const { settings: s, siteUrl, alternateUrl, assetUrl, projects, posts, services, skills, experiences, content } = site;
  const person = `${siteUrl}/#person`;
  const current = experiences.find((e) => e.current);
  return (
    <JsonLdScript
      data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Person', '@id': person, name: s.name, alternateName: ['Refayet Hossen', 'Rifayet Hossen', 'Rifat'],
            url: siteUrl, image: `${assetUrl}/og.jpg`, jobTitle: s.role, description: s.seo.description || s.heroText,
            email: s.email || undefined, telephone: s.phone || undefined,
            address: s.location ? { '@type': 'PostalAddress', addressLocality: s.location, addressCountry: 'BD' } : undefined,
            alumniOf: { '@type': 'CollegeOrUniversity', name: 'Green University of Bangladesh' },
            worksFor: current ? { '@type': 'Organization', name: current.company } : undefined,
            sameAs: [alternateUrl, s.github, s.linkedin].filter(Boolean),
            knowsAbout: skills.map((k) => k.name),
            makesOffer: services.map((v) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: v.title, description: v.description } })),
          },
          { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: siteUrl, sameAs: alternateUrl || undefined, name: s.seo.title || s.name, publisher: { '@id': person } },
          { '@type': 'ProfilePage', url: siteUrl, mainEntity: { '@id': person } },
          {
            '@type': 'ItemList', name: 'Projects',
            itemListElement: projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: `${siteUrl}/work/${p.slug}` })),
          },
          {
            '@type': 'Blog', url: `${siteUrl}/blog`,
            blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${siteUrl}/blog/${p.slug}`, datePublished: p.createdAt, author: { '@id': person } })),
          },
          content.faqs.length > 0 && {
            '@type': 'FAQPage',
            mainEntity: content.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
          },
        ].filter(Boolean),
      }}
    />
  );
}
