/**
 * Code-level site constants. Editable *content* (name, links, bio, …) lives in /content and is
 * managed through the CMS; only change these when you change the site itself.
 */
export const SITE = {
  locale: 'en',
  /** Public repository of this site, linked from the footer. */
  repoUrl: 'https://github.com/your-username/your-username.github.io',
  /** Keep in sync with --bg in src/styles/global.css (used for <meta name="theme-color">). */
  themeColor: { dark: '#09090b', light: '#fafafa' },
} as const;

export const NAV_LINKS = [
  { href: '/projects/', label: 'projects' },
  { href: '/experience/', label: 'experience' },
  { href: '/skills/', label: 'skills' },
  { href: '/writing/', label: 'writing' },
  { href: '/about/', label: 'about' },
  { href: '/contact/', label: 'contact' },
] as const;

export const SOCIAL_ICONS = [
  'github',
  'linkedin',
  'x',
  'mastodon',
  'bluesky',
  'stackoverflow',
  'youtube',
  'website',
] as const;
export type SocialIcon = (typeof SOCIAL_ICONS)[number];

export const SKILL_LEVELS = ['expert', 'advanced', 'proficient'] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const SKILL_LEVEL_META: Record<SkillLevel, { label: string; score: 1 | 2 | 3 }> = {
  expert: { label: 'Expert', score: 3 },
  advanced: { label: 'Advanced', score: 2 },
  proficient: { label: 'Proficient', score: 1 },
};
