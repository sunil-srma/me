import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader } from 'astro/loaders';

/**
 * Loads a single JSON *object* (e.g. `content/profile.json`) as one collection entry whose id is
 * the file name. Astro's built-in `file()` loader expects an array or a map of entries, which
 * doesn't fit settings-style documents edited by the CMS.
 *
 * Data is validated by the collection schema through `parseData`, so invalid JSON or invalid
 * values fail the build. In dev the file is watched and reloaded on change.
 */
export function jsonDocument(relativePath: string): Loader {
  return {
    name: 'json-document',
    async load({ store, parseData, generateDigest, watcher, config, logger }) {
      const fileUrl = new URL(relativePath, config.root);
      const absolutePath = fileURLToPath(fileUrl);
      const id = path.basename(relativePath, path.extname(relativePath));

      async function sync() {
        let raw: string;
        try {
          raw = await readFile(fileUrl, 'utf-8');
        } catch (error) {
          throw new Error(`Cannot read ${relativePath}: ${(error as Error).message}`);
        }

        let json: unknown;
        try {
          json = JSON.parse(raw);
        } catch (error) {
          throw new Error(`${relativePath} is not valid JSON: ${(error as Error).message}`);
        }
        if (typeof json !== 'object' || json === null || Array.isArray(json)) {
          throw new Error(`${relativePath} must contain a JSON object at the top level.`);
        }

        const data = await parseData({
          id,
          data: json as Record<string, unknown>,
          filePath: relativePath,
        });
        store.clear();
        store.set({ id, data, digest: generateDigest(raw), filePath: relativePath });
      }

      await sync();

      watcher?.add(absolutePath);
      watcher?.on('change', async (changedPath) => {
        if (path.resolve(changedPath) !== absolutePath) return;
        try {
          await sync();
          logger.info(`Reloaded ${relativePath}`);
        } catch (error) {
          logger.error((error as Error).message);
        }
      });
    },
  };
}
