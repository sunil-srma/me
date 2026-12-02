/**
 * Tiny event bus between the always-loaded `client:palette` directive and the lazily hydrated
 * <CommandPalette> island. Requests made before the island has mounted are remembered in a
 * pending flag and replayed on mount, so the very first ⌘K press is never lost.
 */
export const PALETTE_EVENT = 'palette:toggle';
export const PALETTE_TRIGGER = '[data-palette-open]';

declare global {
  interface Window {
    __palettePending?: boolean;
  }
  interface WindowEventMap {
    [PALETTE_EVENT]: CustomEvent<{ force?: 'open' }>;
  }
}

export function isPaletteHotkey(event: KeyboardEvent): boolean {
  return (
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === 'k'
  );
}

/** `toggle` for the keyboard shortcut, `open` for explicit triggers such as the search button. */
export function requestPalette(mode: 'toggle' | 'open'): void {
  window.__palettePending = true;
  window.dispatchEvent(
    new CustomEvent(PALETTE_EVENT, { detail: mode === 'open' ? { force: 'open' } : {} }),
  );
}

export function consumePendingRequest(): boolean {
  const pending = window.__palettePending === true;
  window.__palettePending = false;
  return pending;
}
