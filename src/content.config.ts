import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { jsonDocument } from './lib/loaders';
import { SKILL_LEVELS, SOCIAL_ICONS } from './lib/site';

/*
 * Every content file is validated here. Any mismatch (missing field, wrong type, bad URL, end
 * date before start date, …) aborts `astro build` with the file name and the offending field.
 */

/** The CMS and hand-edited YAML can produce `""` or `null` for "no value". Treat both as absent. */
const blankToUndefined = (value: unknown) => (value === '' || value === null ? undefined : value);

const nonEmpty = () => z.string().trim().min(1);
const optionalText = () => z.preprocess(blankToUndefined, nonEmpty().optional());
const stringList = () => z.preprocess((value) => value ?? [], z.array(nonEmpty()));

/** Absolute URL, mailto: link, or a root-relative path such as `/resume.pdf`. */
const href = () =>
  nonEmpty().refine((value) => /^(https?:\/\/|mailto:|\/(?!\/))/.test(value), {
    message: 'Must be an https:// URL, a mailto: link, or a path starting with "/"',
  });

/** Files from `public/` (what the CMS stores as `/uploads/...`) or a remote image URL. */
const imagePath = () =>
  nonEmpty().refine((value) => /^(https?:\/\/|\/(?!\/))/.test(value), {
    message: 'Must be a path starting with "/" (e.g. /uploads/cover.png) or an https:// URL',
  });

const link = z.object({ label: nonEmpty(), url: href() });

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/projects' }),
  schema: z.object({
    title: nonEmpty(),
    summary: nonEmpty().max(280),
    role: nonEmpty(),
    // Accepts 2024 or "2024"; anything else is reported as the wrong type instead of NaN.
    year: z.preprocess(
      (value) => (typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value) : value),
      z.number().int().min(1990).max(2100),
    ),
    stack: z.array(nonEmpty()).min(1, 'List at least one technology in `stack`'),
    links: z.preprocess((value) => value ?? [], z.array(link)),
    featured: z.boolean().default(false),
    cover: z.preprocess(blankToUndefined, imagePath().optional()),
    coverAlt: optionalText(),
    draft: z.boolean().default(false),
  }),
});

const experience = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/experience' }),
  schema: z
    .object({
      company: nonEmpty(),
      role: nonEmpty(),
      start: z.coerce.date(),
      end: z.preprocess(blankToUndefined, z.coerce.date().optional()),
      location: nonEmpty(),
      url: z.preprocess(blankToUndefined, href().optional()),
      highlights: stringList(),
      stack: stringList(),
    })
    .superRefine((entry, ctx) => {
      if (entry.end && entry.end < entry.start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['end'],
          message: '`end` must be on or after `start`',
        });
      }
    }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/posts' }),
  schema: z.object({
    title: nonEmpty(),
    description: nonEmpty().max(300),
    date: z.coerce.date(),
    updated: z.preprocess(blankToUndefined, z.coerce.date().optional()),
    tags: stringList(),
    draft: z.boolean().default(false),
    cover: z.preprocess(blankToUndefined, imagePath().optional()),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/pages' }),
  schema: z.object({
    title: nonEmpty(),
    description: nonEmpty().max(300),
  }),
});

const profile = defineCollection({
  loader: jsonDocument('content/profile.json'),
  schema: z.object({
    name: nonEmpty(),
    handle: nonEmpty().regex(/^[a-z0-9._-]+$/i, 'Use letters, numbers, ".", "_" or "-" only'),
    role: nonEmpty(),
    tagline: nonEmpty(),
    headline: nonEmpty(),
    description: nonEmpty().max(300),
    location: nonEmpty(),
    email: z.string().trim().email(),
    resumeUrl: href(),
    availability: optionalText(),
    twitterHandle: z.preprocess(
      blankToUndefined,
      z
        .string()
        .regex(/^@?\w{1,15}$/, 'Twitter/X handle like @yourname')
        .transform((handle) => (handle.startsWith('@') ? handle : `@${handle}`))
        .optional(),
    ),
    socials: z.preprocess(
      (value) => value ?? [],
      z.array(
        z.object({
          label: nonEmpty(),
          url: z.string().trim().url(),
          icon: z.enum(SOCIAL_ICONS),
        }),
      ),
    ),
  }),
});

const skillLevel = z.enum(SKILL_LEVELS);

const skills = defineCollection({
  loader: jsonDocument('content/skills.json'),
  schema: z.object({
    groups: z
      .array(
        z.object({
          title: nonEmpty(),
          description: optionalText(),
          items: z
            .array(
              z.object({
                name: nonEmpty(),
                level: z.preprocess(blankToUndefined, skillLevel.optional()),
                note: optionalText(),
              }),
            )
            .min(1, 'Each skill group needs at least one item'),
        }),
      )
      .min(1)
      .superRefine((groups, ctx) => {
        const seen = new Set<string>();
        groups.forEach((group, index) => {
          const key = group.title.toLowerCase();
          if (seen.has(key)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [index, 'title'],
              message: `Duplicate skill group "${group.title}"`,
            });
          }
          seen.add(key);
        });
      }),
  }),
});

export const collections = { projects, experience, posts, pages, profile, skills };
