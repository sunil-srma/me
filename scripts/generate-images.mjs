#!/usr/bin/env node
/**
 * Renders the raster images that can't be SVG:
 *   public/og-default.png        1200×630 social card (Open Graph / Twitter), from content/profile.json
 *   public/apple-touch-icon.png  180×180 home-screen icon (iOS ignores SVG favicons)
 *
 * Run `pnpm og` after changing your name, tagline or role, then commit the PNGs.
 * Text is rendered with locally installed fonts; JetBrains Mono is used when available.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const path = (p) => `${root}${p}`;

const profile = JSON.parse(await readFile(path('content/profile.json'), 'utf8'));
const astroConfig = await readFile(path('astro.config.mjs'), 'utf8');
const siteUrl =
  process.env.SITE_URL ||
  /process\.env\.SITE_URL \|\| '([^']+)'/.exec(astroConfig)?.[1] ||
  'https://example.com';
const domain = new URL(siteUrl).host;

const C = {
  bg: '#09090b',
  surface: '#0f0f12',
  border: '#27272a',
  borderStrong: '#3f3f46',
  fg: '#ededef',
  muted: '#a1a1aa',
  accent: '#4ade80',
  prop: '#79c0ff',
  string: '#a5d6ff',
};
const MONO = "'JetBrains Mono', 'DejaVu Sans Mono', Menlo, Consolas, monospace";

const escapeXml = (value) =>
  String(value).replace(
    /[<>&'"]/g,
    (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[ch],
  );

/** Shrink long names so they always fit on one line (monospace glyphs are ~0.6em wide). */
const fitFont = (text, maxWidth, maxSize) =>
  Math.min(maxSize, Math.floor(maxWidth / (Math.max(text.length, 1) * 0.6)));

/** Splits text into at most `maxLines` lines of roughly `maxChars` characters. */
function wrap(text, maxChars, maxLines) {
  const lines = [];
  let current = '';
  for (const word of String(text).split(/\s+/)) {
    if ((current + ' ' + word).trim().length > maxChars) {
      lines.push(current.trim().replace(/\s*[·|,/-]$/, ''));
      current = word;
    } else {
      current += ' ' + word;
    }
  }
  if (current.trim()) lines.push(current.trim());
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…';
  }
  return lines;
}

function ogSvg() {
  const W = 1200;
  const H = 630;
  const nameSize = fitFont(profile.name, 960, 84);
  const roleLines = wrap(profile.role, 60, 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="${C.border}" stroke-opacity="0.55" stroke-width="1"/>
    </pattern>
    <radialGradient id="fade" cx="0.25" cy="0.2" r="1">
      <stop offset="0" stop-color="${C.bg}" stop-opacity="0"/>
      <stop offset="1" stop-color="${C.bg}" stop-opacity="0.95"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${C.bg}"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <rect width="${W}" height="${H}" fill="url(#fade)"/>

  <g transform="translate(72 64)">
    <rect width="1056" height="502" rx="18" fill="${C.surface}" stroke="${C.borderStrong}" stroke-width="2"/>
    <path d="M0 18a18 18 0 0 1 18-18h1020a18 18 0 0 1 18 18v38H0z" fill="${C.bg}"/>
    <line x1="0" y1="56" x2="1056" y2="56" stroke="${C.border}" stroke-width="2"/>
    <circle cx="32" cy="28" r="8" fill="${C.borderStrong}"/>
    <circle cx="58" cy="28" r="8" fill="${C.borderStrong}"/>
    <circle cx="84" cy="28" r="8" fill="${C.borderStrong}"/>
    <text x="528" y="36" text-anchor="middle" font-family="${MONO}" font-size="20" fill="${C.muted}">~/${escapeXml(profile.handle)}</text>

    <g font-family="${MONO}">
      <text x="48" y="128" font-size="30" fill="${C.muted}"><tspan fill="${C.accent}">$</tspan> whoami</text>
      <text x="48" y="${128 + 24 + nameSize}" font-size="${nameSize}" font-weight="700" fill="${C.fg}">${escapeXml(profile.name)}</text>
      <text x="48" y="${128 + 80 + nameSize}" font-size="30" fill="${C.accent}">${escapeXml(profile.tagline)}</text>
      ${roleLines
        .map(
          (line, i) =>
            `<text x="48" y="${128 + 136 + nameSize + i * 40}" font-size="26" fill="${C.muted}">${escapeXml(line)}</text>`,
        )
        .join('\n      ')}
      <text x="48" y="456" font-size="26" fill="${C.muted}"><tspan fill="${C.accent}">$</tspan> open <tspan fill="${C.string}">https://${escapeXml(domain)}</tspan></text>
      <rect x="${48 + Math.round(26 * 0.6 * ('$ open https://'.length + domain.length + 1))}" y="433" width="15" height="30" fill="${C.accent}"/>
    </g>
  </g>
</svg>`;
}

function touchIconSvg() {
  // Full-bleed square: iOS applies its own mask and fills transparent pixels with black.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${C.bg}"/>
  <path d="M17 22l11 10-11 10" fill="none" stroke="${C.accent}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M33 44h14" fill="none" stroke="${C.fg}" stroke-width="6" stroke-linecap="round"/>
</svg>`;
}

async function render(svg, out, size) {
  const png = await sharp(Buffer.from(svg), { density: 144 })
    .resize(size.width, size.height)
    .png({ compressionLevel: 9, palette: true, quality: 90 })
    .toBuffer();
  await writeFile(path(out), png);
  console.log(`✓ ${out} (${size.width}×${size.height}, ${(png.length / 1024).toFixed(1)} KB)`);
}

await render(ogSvg(), 'public/og-default.png', { width: 1200, height: 630 });
await render(touchIconSvg(), 'public/apple-touch-icon.png', { width: 180, height: 180 });
