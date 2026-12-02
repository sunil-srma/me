import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts, getProfile } from '../../lib/content';
import { url } from '../../lib/url';

export async function GET(context: APIContext) {
  const [profile, posts] = await Promise.all([getProfile(), getPosts()]);
  const site = context.site ?? new URL(context.url.origin);

  return rss({
    title: `${profile.name} — Writing`,
    description: `Notes on architecture, full-stack engineering, data platforms and RAG by ${profile.name}.`,
    // Channel link: the /writing/ page, including the base path.
    site: new URL(url('/writing/'), site).href,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: new URL(url(`/writing/${post.id}/`), site).href,
      categories: post.data.tags,
      author: `${profile.email} (${profile.name})`,
    })),
    customData: `<language>en</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    trailingSlash: true,
  });
}
