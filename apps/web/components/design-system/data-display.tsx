'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AccordionItem {
  id: string;
  title: ReactNode;
  subtitle?: string;
  leading?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

/* Passport Accordion: N0 card, 8px radius, chevron rotation, >= 44px tap area */
export function Accordion({
  items,
  defaultOpenIds = [],
  multiple = false,
  className,
}: {
  items: AccordionItem[];
  defaultOpenIds?: string[];
  multiple?: boolean;
  className?: string;
}) {
  const [openIds, setOpenIds] = useState<string[]>(defaultOpenIds);

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (multiple) {
        return isOpen ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return isOpen ? [] : [id];
    });
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const panelId = `v8-acc-panel-${item.id}`;
        const triggerId = `v8-acc-trigger-${item.id}`;
        return (
          <div
            key={item.id}
            className="overflow-hidden rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] shadow-[var(--tds-elevation-01)]"
          >
            <button
              id={triggerId}
              type="button"
              disabled={item.disabled}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(item.id)}
              className="v8-ghost-control flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--color-background-hover)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex min-w-0 flex-1 items-center gap-3">
                {item.leading && (
                  <span className="inline-flex shrink-0">{item.leading}</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[var(--color-text-primary)]">
                    {item.title}
                  </span>
                  {item.subtitle && (
                    <span className="mt-0.5 block text-xs text-[var(--color-text-secondary)]">
                      {item.subtitle}
                    </span>
                  )}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  'size-4 shrink-0 text-[var(--tds-icon-he)] transition-transform duration-150',
                  isOpen && 'rotate-180',
                )}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                className="border-t border-[var(--color-border-subtle)] px-4 py-3 text-sm text-[var(--color-text-secondary)]"
              >
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function List({
  divided = true,
  className,
  children,
}: {
  divided?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="list"
      className={cn(
        'overflow-hidden rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] shadow-[var(--tds-elevation-01)]',
        divided && 'divide-y divide-[var(--color-border-subtle)]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ListItem({
  title,
  subtitle,
  leading,
  trailing,
  showChevron = false,
  selected = false,
  disabled = false,
  onClick,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  showChevron?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  const interactive = Boolean(onClick);
  const content = (
    <>
      {leading && <span className="inline-flex shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-[var(--color-text-primary)]">
          {title}
        </span>
        {subtitle && (
          <span className="mt-0.5 block truncate text-xs text-[var(--color-text-secondary)]">
            {subtitle}
          </span>
        )}
      </span>
      {trailing && (
        <span className="inline-flex shrink-0 items-center gap-2">
          {trailing}
        </span>
      )}
      {showChevron && (
        <ChevronRight
          className="size-4 shrink-0 text-[var(--tds-icon-le)]"
          aria-hidden="true"
        />
      )}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        role="listitem"
        disabled={disabled}
        onClick={onClick}
        className={cn(
          'v8-ghost-control flex min-h-[56px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--color-background-hover)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50',
          selected && 'bg-[var(--tds-b100)]/55',
          className,
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      role="listitem"
      className={cn(
        'flex min-h-[56px] items-center gap-3 px-4 py-3',
        selected && 'bg-[var(--tds-b100)]/55',
        className,
      )}
    >
      {content}
    </div>
  );
}

export function Avatar({
  name,
  src,
  size = 'md',
  status,
  className,
}: {
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  status?: 'online' | 'offline' | 'busy';
  className?: string;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const sizeClass =
    size === 'xs'
      ? 'size-6 text-[10px]'
      : size === 'sm'
        ? 'size-8 text-xs'
        : size === 'lg'
          ? 'size-14 text-lg'
          : 'size-10 text-sm';

  const statusColor =
    status === 'online'
      ? 'bg-[var(--tds-g500)]'
      : status === 'busy'
        ? 'bg-[var(--tds-o500)]'
        : 'bg-[var(--tds-n400)]';

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      {src ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={name}
          width={size === 'sm' ? 32 : size === 'lg' ? 56 : 40}
          height={size === 'sm' ? 32 : size === 'lg' ? 56 : 40}
          className={cn(
            'rounded-full border border-[var(--color-border-subtle)] object-cover',
            sizeClass,
          )}
        />
      ) : (
        <span
          aria-label={name}
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-[var(--tds-b100)] font-bold text-[var(--primary)] select-none',
            sizeClass,
          )}
        >
          {initials || '?'}
        </span>
      )}
      {status && (
        <span
          className={cn(
            'absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-[var(--color-background-surface)]',
            statusColor,
          )}
          aria-hidden="true"
        />
      )}
    </span>
  );
}

export function Divider({
  orientation = 'horizontal',
  label,
  className,
}: {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  className?: string;
}) {
  if (orientation === 'vertical') {
    return (
      <span
        role="separator"
        aria-orientation="vertical"
        className={cn(
          'inline-block h-5 w-px shrink-0 bg-[var(--color-border-subtle)]',
          className,
        )}
      />
    );
  }

  if (label) {
    return (
      <div
        role="separator"
        className={cn('flex items-center gap-3', className)}
      >
        <span className="h-px flex-1 bg-[var(--color-border-subtle)]" />
        <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
          {label}
        </span>
        <span className="h-px flex-1 bg-[var(--color-border-subtle)]" />
      </div>
    );
  }

  return (
    <hr
      className={cn(
        'my-0 h-px w-full border-0 bg-[var(--color-border-subtle)]',
        className,
      )}
    />
  );
}
