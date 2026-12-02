import type { ClientDirective } from 'astro';
import { PALETTE_TRIGGER, isPaletteHotkey, requestPalette } from '../lib/palette-bus';

/**
 * `client:palette` — hydrates the command palette only when it is about to be used:
 *  - immediately on ⌘K / Ctrl+K or a click on any `[data-palette-open]` element, and
 *  - speculatively when such a trigger is hovered or focused (so it opens instantly).
 * Until then the page ships zero React JavaScript.
 */
const paletteDirective: ClientDirective = (load) => {
  let hydration: Promise<void> | undefined;
  const warmup = new AbortController();

  const hydrate = () => {
    hydration ??= load()
      .then((hydrateIsland) => hydrateIsland())
      .then(() => warmup.abort())
      .catch((error: unknown) => {
        hydration = undefined;
        console.error('Command palette failed to load', error);
      });
    return hydration;
  };

  const isTrigger = (target: EventTarget | null) =>
    target instanceof Element && target.closest(PALETTE_TRIGGER) !== null;

  const warm = (event: Event) => {
    if (isTrigger(event.target)) void hydrate();
  };
  document.addEventListener('pointerover', warm, { passive: true, signal: warmup.signal });
  document.addEventListener('focusin', warm, { signal: warmup.signal });

  document.addEventListener('keydown', (event) => {
    if (!isPaletteHotkey(event) || event.repeat) return;
    event.preventDefault();
    requestPalette('toggle');
    void hydrate();
  });

  document.addEventListener('click', (event) => {
    if (!isTrigger(event.target)) return;
    event.preventDefault();
    requestPalette('open');
    void hydrate();
  });
};

export default paletteDirective;
