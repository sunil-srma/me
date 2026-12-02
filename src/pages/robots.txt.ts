import type { APIContext } from 'astro';
import { url } from '../lib/url';

export function GET(context: APIContext) {
  const site = context.site ?? new URL(context.url.origin);
  const body = [
    'User-agent: *',
    'Allow: /',
    `Disallow: ${url('/admin/')}`,
    '',
    `Sitemap: ${new URL(url('/sitemap-index.xml'), site).href}`,
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
