// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationHighlight,
} from '@shikijs/transformers';

// CI passes the values reported by actions/configure-pages, so one build works for
// <user>.github.io (base "/"), a project repo ("/repo") or a custom domain.
// The fallbacks are used for local development and pull-request builds.
const SITE_URL = process.env.SITE_URL || 'https://your-username.github.io';
const BASE_PATH = process.env.BASE_PATH || '/';

/** @typedef {NonNullable<NonNullable<NonNullable<import('astro').AstroUserConfig['markdown']>['shikiConfig']>['transformers']>[number]} ShikiTransformer */

/**
 * Wraps every highlighted block in a <figure> with a caption bar (language or ```lang title="…")
 * and a copy button. Doing this at build time instead of in client JS avoids layout shift.
 * The button is wired up by src/scripts/copy-code.ts and hidden when JS is unavailable.
 * @returns {ShikiTransformer}
 */
function transformerCodeFigure() {
  return {
    name: 'code-figure',
    root(root) {
      const lang = this.options.lang || 'text';
      const meta = typeof this.options.meta?.__raw === 'string' ? this.options.meta.__raw : '';
      const title = /title=(["'])(.+?)\1/.exec(meta)?.[2];
      const label = title ?? (['plaintext', 'plain', 'txt'].includes(lang) ? 'text' : lang);
      const caption = {
        type: 'element',
        tagName: 'figcaption',
        properties: { className: ['code-block__bar'] },
        children: [
          {
            type: 'element',
            tagName: 'span',
            properties: { className: ['code-block__label'] },
            children: [{ type: 'text', value: label }],
          },
          {
            type: 'element',
            tagName: 'button',
            properties: {
              type: 'button',
              className: ['code-block__copy'],
              dataCopyCode: '',
              ariaLabel: title ? `Copy ${title}` : `Copy ${label} code`,
            },
            children: [{ type: 'text', value: 'copy' }],
          },
        ],
      };
      const figure = {
        type: 'element',
        tagName: 'figure',
        properties: { className: ['code-block'], dataLanguage: lang },
        children: [caption, ...root.children],
      };
      // hast node types aren't a direct dependency; the shape above is a valid hast Element.
      root.children = [/** @type {any} */ (figure)];
    },
  };
}

/**
 * Registers `client:palette`, which hydrates the command palette island only when
 * the user asks for it (⌘K / Ctrl+K, or hovering/focusing/clicking a
 * `[data-palette-open]` trigger), so React costs nothing on first load.
 * @returns {import('astro').AstroIntegration}
 */
function paletteDirective() {
  return {
    name: 'client-palette-directive',
    hooks: {
      'astro:config:setup': ({ addClientDirective }) => {
        addClientDirective({
          name: 'palette',
          entrypoint: fileURLToPath(new URL('./src/directives/palette.ts', import.meta.url)),
        });
      },
    },
  };
}

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  trailingSlash: 'always',
  output: 'static',
  integrations: [react(), sitemap(), paletteDirective()],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light-default', dark: 'github-dark-default' },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerNotationDiff(),
        transformerNotationHighlight(),
        transformerMetaHighlight(),
        transformerCodeFigure(),
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
