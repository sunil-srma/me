export type ButtonVariant = 'primary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'icon';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-mono text-sm font-medium whitespace-nowrap transition-colors duration-150 select-none disabled:pointer-events-none disabled:opacity-50';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent/85',
  outline: 'border border-border-strong bg-surface text-fg hover:border-accent hover:text-accent',
  ghost: 'text-muted hover:bg-surface-2 hover:text-fg',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4',
  icon: 'size-9',
};

/** shadcn-style class recipe shared by link buttons and real <button>s. */
export function buttonClass(
  { variant = 'outline', size = 'md' }: { variant?: ButtonVariant; size?: ButtonSize } = {},
  extra = '',
): string {
  return [BASE, VARIANTS[variant], SIZES[size], extra].filter(Boolean).join(' ');
}
