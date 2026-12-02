export {};

declare module 'astro' {
  interface AstroClientDirectives {
    /** Hydrate on ⌘K / Ctrl+K or on interaction with a `[data-palette-open]` trigger. */
    'client:palette'?: boolean;
  }
}
