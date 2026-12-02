import type { PaletteItem } from '../components/CommandPalette';
import type { Post, Profile, Project } from './content';
import { formatDate } from './format';
import { NAV_LINKS } from './site';
import { isExternal, url } from './url';

/** Builds the static command-palette index (pages, projects, posts, links, actions) at build time. */
export function buildPaletteItems(
  profile: Profile,
  projects: Project[],
  posts: Post[],
): PaletteItem[] {
  const pages: PaletteItem[] = [
    { id: 'page-home', group: 'Pages', label: 'Home', hint: '/', href: url('/') },
    ...NAV_LINKS.map((link) => ({
      id: `page-${link.label}`,
      group: 'Pages' as const,
      label: link.label.charAt(0).toUpperCase() + link.label.slice(1),
      hint: link.href,
      href: url(link.href),
    })),
    { id: 'page-uses', group: 'Pages', label: 'Uses', hint: '/uses/', href: url('/uses/') },
  ];

  const projectItems: PaletteItem[] = projects.map((project) => ({
    id: `project-${project.id}`,
    group: 'Projects',
    label: project.data.title,
    hint: `${project.data.year} · ${project.data.role}`,
    href: url(`/projects/${project.id}/`),
    keywords: project.data.stack.join(' '),
  }));

  const postItems: PaletteItem[] = posts.map((post) => ({
    id: `post-${post.id}`,
    group: 'Writing',
    label: post.data.title,
    hint: formatDate(post.data.date),
    href: url(`/writing/${post.id}/`),
    keywords: post.data.tags.join(' '),
  }));

  const resumeHref = url(profile.resumeUrl);
  const links: PaletteItem[] = [
    {
      id: 'link-resume',
      group: 'Links',
      label: 'Résumé (PDF)',
      hint: 'resume.pdf',
      href: resumeHref,
      external: isExternal(resumeHref),
      keywords: 'cv resume pdf',
    },
    {
      id: 'link-rss',
      group: 'Links',
      label: 'RSS feed',
      hint: '/writing/rss.xml',
      href: url('/writing/rss.xml'),
      keywords: 'feed subscribe',
    },
    ...profile.socials.map((social) => ({
      id: `social-${social.icon}-${social.label}`,
      group: 'Links' as const,
      label: social.label,
      hint: social.url.replace(/^https?:\/\/(www\.)?/, ''),
      href: social.url,
      external: true,
    })),
  ];

  const actions: PaletteItem[] = [
    {
      id: 'action-theme',
      group: 'Actions',
      label: 'Toggle light / dark theme',
      action: 'toggle-theme',
      keywords: 'theme dark light mode color',
    },
    {
      id: 'action-email',
      group: 'Actions',
      label: 'Copy email address',
      hint: profile.email,
      action: 'copy-email',
      keywords: 'contact mail',
    },
  ];

  return [...pages, ...projectItems, ...postItems, ...links, ...actions];
}
