import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { copyText } from '../lib/dom';
import { fuzzyScore } from '../lib/fuzzy';
import { PALETTE_EVENT, consumePendingRequest } from '../lib/palette-bus';
import { toggleTheme } from '../lib/theme';

export type PaletteGroup = 'Pages' | 'Projects' | 'Writing' | 'Links' | 'Actions' | 'Search';

export interface PaletteItem {
  id: string;
  group: PaletteGroup;
  label: string;
  hint?: string;
  href?: string;
  external?: boolean;
  action?: 'toggle-theme' | 'copy-email';
  keywords?: string;
  /** Pagefind excerpt (HTML containing only <mark> elements). */
  excerpt?: string;
}

interface Props {
  items: PaletteItem[];
  email: string;
  /** import.meta.env.BASE_URL, always ending in "/". */
  base: string;
}

const GROUP_ORDER: PaletteGroup[] = ['Pages', 'Projects', 'Writing', 'Search', 'Links', 'Actions'];
const GROUP_GLYPH: Record<PaletteGroup, string> = {
  Pages: '→',
  Projects: '#',
  Writing: '¶',
  Search: '/',
  Links: '↗',
  Actions: '>',
};
const MIN_SEARCH_CHARS = 2;

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta: { title?: string };
}
interface PagefindModule {
  options: (options: Record<string, unknown>) => Promise<void>;
  init: () => Promise<void>;
  search: (
    query: string,
  ) => Promise<{ results: { id: string; data: () => Promise<PagefindResultData> }[] }>;
}

type SearchState =
  | { status: 'idle' | 'loading'; results: PaletteItem[] }
  | { status: 'ready'; results: PaletteItem[] }
  | { status: 'unavailable'; results: PaletteItem[] };

let pagefind: Promise<PagefindModule> | undefined;

/** Pagefind's index is generated after `astro build`, so it is fetched lazily from the output. */
function loadPagefind(base: string): Promise<PagefindModule> {
  pagefind ??= (async () => {
    const src = `${base}pagefind/pagefind.js`;
    const mod = (await import(/* @vite-ignore */ src)) as PagefindModule;
    await mod.options({ baseUrl: base, excerptLength: 16 });
    await mod.init();
    return mod;
  })();
  return pagefind;
}

/** Renders a Pagefind excerpt without innerHTML: text stays text, only <mark> is kept. */
function Excerpt({ html }: { html: string }) {
  const parts = useMemo(() => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return Array.from(doc.body.childNodes, (node, index) =>
      node.nodeName === 'MARK' ? (
        <mark key={index} className="rounded-sm bg-accent/25 px-0.5 text-fg">
          {node.textContent}
        </mark>
      ) : (
        <Fragment key={index}>{node.textContent}</Fragment>
      ),
    );
  }, [html]);
  return <>{parts}</>;
}

export default function CommandPalette({ items, email, base }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [search, setSearch] = useState<SearchState>({ status: 'idle', results: [] });
  const [notice, setNotice] = useState('');
  const uid = useId();
  const listId = `${uid}-list`;
  const optionId = (index: number) => `${uid}-opt-${index}`;

  // Open/close requests from the directive (hotkey, trigger buttons), including any request
  // that arrived while the island was still loading.
  useEffect(() => {
    const onRequest = (event: WindowEventMap[typeof PALETTE_EVENT]) => {
      consumePendingRequest();
      setOpen((isOpen) => (event.detail.force === 'open' ? true : !isOpen));
    };
    window.addEventListener(PALETTE_EVENT, onRequest);
    if (consumePendingRequest()) setOpen(true);
    return () => window.removeEventListener(PALETTE_EVENT, onRequest);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Full-text search (debounced). Static items are matched synchronously below.
  useEffect(() => {
    const term = query.trim();
    if (!open || term.length < MIN_SEARCH_CHARS) {
      setSearch({ status: 'idle', results: [] });
      return;
    }
    let cancelled = false;
    setSearch((previous) => ({ status: 'loading', results: previous.results }));
    const timer = window.setTimeout(async () => {
      try {
        const engine = await loadPagefind(base);
        const response = await engine.search(term);
        const data = await Promise.all(response.results.slice(0, 6).map((result) => result.data()));
        if (cancelled) return;
        setSearch({
          status: 'ready',
          results: data.map((result) => ({
            id: `search-${result.url}`,
            group: 'Search',
            label: result.meta.title ?? result.url,
            href: result.url,
            excerpt: result.excerpt,
          })),
        });
      } catch {
        if (!cancelled) setSearch({ status: 'unavailable', results: [] });
      }
    }, 160);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open, base]);

  const groups = useMemo(() => {
    const term = query.trim();
    const matched = items
      .map((item) => ({
        item,
        score: term
          ? fuzzyScore(term, `${item.label} ${item.keywords ?? ''} ${item.hint ?? ''}`)
          : 0,
      }))
      .filter((entry): entry is { item: PaletteItem; score: number } => entry.score !== null)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);

    const staticHrefs = new Set(matched.map((item) => item.href));
    const searchResults = search.results.filter((item) => !staticHrefs.has(item.href));
    const all = [...matched, ...searchResults];

    return GROUP_ORDER.map((group) => ({
      group,
      items: all.filter((item) => item.group === group),
    })).filter((entry) => entry.items.length > 0);
  }, [items, query, search.results]);

  const flat = useMemo(() => groups.flatMap((entry) => entry.items), [groups]);

  useEffect(() => setActiveIndex(0), [query]);
  useEffect(() => {
    if (activeIndex >= flat.length) setActiveIndex(Math.max(0, flat.length - 1));
  }, [flat.length, activeIndex]);
  useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const close = useCallback(() => setOpen(false), []);

  const run = useCallback(
    async (item: PaletteItem | undefined, newTab = false) => {
      if (!item) return;
      if (item.action === 'toggle-theme') {
        close();
        toggleTheme();
        return;
      }
      if (item.action === 'copy-email') {
        try {
          await copyText(email);
          setNotice(`Copied ${email} to the clipboard`);
        } catch {
          setNotice(`Could not copy. The address is ${email}`);
        }
        return;
      }
      if (!item.href) return;
      if (newTab || item.external) {
        window.open(item.href, '_blank', 'noopener,noreferrer');
        close();
      } else {
        close();
        window.location.assign(item.href);
      }
    },
    [close, email],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (flat.length === 0) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % flat.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + flat.length) % flat.length);
        break;
      case 'PageDown':
        event.preventDefault();
        setActiveIndex((index) => Math.min(flat.length - 1, index + 5));
        break;
      case 'PageUp':
        event.preventDefault();
        setActiveIndex((index) => Math.max(0, index - 5));
        break;
      case 'Enter':
        event.preventDefault();
        void run(flat[activeIndex], event.metaKey || event.ctrlKey);
        break;
    }
  };

  const onDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    // Clicks on the ::backdrop target the <dialog> itself.
    if (event.target === event.currentTarget) close();
  };

  const statusText = (() => {
    if (notice) return notice;
    if (search.status === 'unavailable') {
      return 'Full-text search is generated at build time. Run `pnpm build && pnpm preview` to try it.';
    }
    if (search.status === 'loading') return 'Searching…';
    return flat.length === 0
      ? 'No results'
      : `${flat.length} result${flat.length === 1 ? '' : 's'}`;
  })();

  let index = -1;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Command palette"
      className="palette fixed inset-x-0 top-[10vh] bottom-auto m-0 mx-auto max-h-[min(36rem,80vh)] w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-strong bg-surface p-0 text-fg shadow-2xl shadow-black/40 backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
      onClose={() => {
        setOpen(false);
        setQuery('');
        setNotice('');
      }}
      onClick={onDialogClick}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-center gap-3 border-b border-border px-4">
            <span aria-hidden="true" className="font-mono text-accent">
              $
            </span>
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={flat.length ? optionId(activeIndex) : undefined}
              aria-label="Search pages, projects, posts and actions"
              placeholder="Jump to… (type to search)"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setNotice('');
              }}
              onKeyDown={onKeyDown}
              className="h-14 w-full bg-transparent font-mono text-sm text-fg placeholder:text-muted focus:outline-none"
            />
            <button
              type="button"
              onClick={close}
              className="rounded border border-border-strong px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted hover:text-fg"
            >
              esc
            </button>
          </div>

          <div
            id={listId}
            role="listbox"
            aria-label="Results"
            className="min-h-0 flex-1 overflow-y-auto p-2"
          >
            {groups.map(({ group, items: groupItems }) => (
              <div
                key={group}
                role="group"
                aria-labelledby={`${uid}-${group}`}
                className="mb-2 last:mb-0"
              >
                <div
                  id={`${uid}-${group}`}
                  role="presentation"
                  className="px-2 pt-2 pb-1 font-mono text-[0.6875rem] tracking-wider text-muted uppercase"
                >
                  {group === 'Search' ? 'Full-text matches' : group}
                </div>
                {groupItems.map((item) => {
                  index += 1;
                  const itemIndex = index;
                  const active = itemIndex === activeIndex;
                  return (
                    <div
                      key={item.id}
                      id={optionId(itemIndex)}
                      role="option"
                      aria-selected={active}
                      onMouseMove={() => !active && setActiveIndex(itemIndex)}
                      onClick={(event) => void run(item, event.metaKey || event.ctrlKey)}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 text-sm ${
                        active ? 'bg-surface-2 text-fg' : 'text-soft'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-px w-4 shrink-0 text-center font-mono ${active ? 'text-accent' : 'text-muted'}`}
                      >
                        {GROUP_GLYPH[item.group]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.label}</span>
                        {item.excerpt ? (
                          <span className="mt-0.5 line-clamp-2 block text-xs text-muted">
                            <Excerpt html={item.excerpt} />
                          </span>
                        ) : null}
                      </span>
                      {item.hint ? (
                        <span className="hidden shrink-0 truncate font-mono text-xs text-muted sm:block sm:max-w-[14rem]">
                          {item.hint}
                        </span>
                      ) : null}
                      {item.external ? <span className="sr-only">(opens in a new tab)</span> : null}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-border bg-surface-2 px-4 py-2 font-mono text-[0.6875rem] text-muted">
            <p role="status" aria-live="polite" className="truncate">
              {statusText}
            </p>
            <p aria-hidden="true" className="hidden shrink-0 gap-3 sm:flex">
              <span>↑↓ navigate</span>
              <span>↵ open</span>
              <span>esc close</span>
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
