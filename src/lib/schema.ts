import type { Profile, Skills } from './content';
import { url } from './url';

/** Home page URL including the configured base path, e.g. https://example.github.io/portfolio/. */
const homeUrl = (site: URL) => new URL(url('/'), site);

/** schema.org Person, shared by the home and about pages. */
export function personSchema(
  profile: Profile,
  site: URL,
  skills?: Skills,
): Record<string, unknown> {
  const home = homeUrl(site);
  return {
    '@type': 'Person',
    '@id': new URL('#person', home).href,
    name: profile.name,
    alternateName: profile.handle,
    jobTitle: profile.role,
    description: profile.description,
    url: home.href,
    email: `mailto:${profile.email}`,
    address: { '@type': 'PostalAddress', addressLocality: profile.location },
    sameAs: profile.socials.map((social) => social.url),
    ...(skills && {
      knowsAbout: skills.groups.flatMap((group) => group.items.map((item) => item.name)),
    }),
  };
}

export function websiteSchema(profile: Profile, site: URL): Record<string, unknown> {
  const home = homeUrl(site);
  return {
    '@type': 'WebSite',
    '@id': new URL('#website', home).href,
    name: profile.name,
    description: profile.description,
    url: home.href,
    inLanguage: 'en',
    author: { '@id': new URL('#person', home).href },
  };
}
