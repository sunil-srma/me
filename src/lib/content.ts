import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;
export type Post = CollectionEntry<'posts'>;
export type Experience = CollectionEntry<'experience'>;
export type Page = CollectionEntry<'pages'>;
export type Profile = CollectionEntry<'profile'>['data'];
export type Skills = CollectionEntry<'skills'>['data'];

/** Drafts are visible while running `astro dev` and excluded from production builds. */
const showDrafts = import.meta.env.DEV;

export async function getProfile(): Promise<Profile> {
  const entry = await getEntry('profile', 'profile');
  if (!entry) throw new Error('content/profile.json is missing.');
  return entry.data;
}

export async function getSkills(): Promise<Skills> {
  const entry = await getEntry('skills', 'skills');
  if (!entry) throw new Error('content/skills.json is missing.');
  return entry.data;
}

/** Featured first, then newest, then alphabetical. */
export async function getProjects(): Promise<Project[]> {
  const projects = await getCollection('projects', ({ data }) => showDrafts || !data.draft);
  return projects.sort(
    (a, b) =>
      Number(b.data.featured) - Number(a.data.featured) ||
      b.data.year - a.data.year ||
      a.data.title.localeCompare(b.data.title),
  );
}

/** Newest first. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => showDrafts || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Current roles (no end date) first, then by start date, newest first. */
export async function getExperience(): Promise<Experience[]> {
  const entries = await getCollection('experience');
  return entries.sort(
    (a, b) =>
      Number(!a.data.end) * -1 - Number(!b.data.end) * -1 ||
      b.data.start.valueOf() - a.data.start.valueOf(),
  );
}

export async function getPage(id: 'about' | 'uses'): Promise<Page> {
  const entry = await getEntry('pages', id);
  if (!entry) throw new Error(`content/pages/${id}.md is missing.`);
  return entry;
}
