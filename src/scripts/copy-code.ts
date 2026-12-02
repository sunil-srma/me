import { announce, copyText } from '../lib/dom';

/**
 * Copy buttons for code blocks. The buttons are rendered at build time by the `code-figure`
 * Shiki transformer (astro.config.mjs); this only wires up the click. Lines marked as removed
 * in a diff (`// [!code --]`) are left out of the copied text.
 */
const RESET_MS = 1600;

function codeText(figure: Element): string {
  const code = figure.querySelector('pre code');
  if (!code) return '';
  const clone = code.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.line.diff.remove').forEach((line) => {
    if (line.nextSibling?.nodeType === Node.TEXT_NODE) line.nextSibling.remove();
    line.remove();
  });
  return clone.textContent ?? '';
}

document.addEventListener('click', async (event) => {
  const button =
    event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('[data-copy-code]')
      : null;
  const figure = button?.closest('.code-block');
  if (!button || !figure) return;

  try {
    await copyText(codeText(figure));
    button.textContent = 'copied';
    button.dataset.copied = '';
    announce('Code copied to clipboard');
  } catch {
    button.textContent = 'failed';
    announce('Copy failed');
  }

  window.setTimeout(() => {
    button.textContent = 'copy';
    delete button.dataset.copied;
  }, RESET_MS);
});
