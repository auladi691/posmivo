'use client';

import { Fragment } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export function Breadcrumb({
  items,
  ariaLabel = 'Jalur navigasi',
  className,
}: {
  items: BreadcrumbItem[];
  ariaLabel?: string;
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <nav aria-label={ariaLabel} className={cn('min-w-0', className)}>
      <ol className="m-0 flex flex-wrap items-center gap-1 p-0 text-xs font-medium text-[var(--color-text-secondary)] list-none">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <Fragment key={`${item.label}-${idx}`}>
              <li className="inline-flex min-w-0 items-center">
                {isLast ? (
                  <span
                    aria-current="page"
                    className="truncate font-bold text-[var(--color-text-primary)]"
                  >
                    {item.label}
                  </span>
                ) : item.href ? (
                  <a
                    href={item.href}
                    className="rounded-[var(--tds-radius-xs)] px-1 py-0.5 text-[var(--color-text-secondary)] transition-colors hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={item.onClick}
                    className="v8-ghost-control cursor-pointer rounded-[var(--tds-radius-xs)] px-1 py-0.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                  >
                    {item.label}
                  </button>
                )}
              </li>
              {!isLast && (
                <li aria-hidden="true" className="inline-flex text-[var(--tds-n400)]">
                  <ChevronRight className="size-3.5" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  ariaLabel = 'Navigasi halaman',
  variant = 'default',
  className,
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  ariaLabel?: string;
  variant?: 'default' | 'pill';
  className?: string;
}) {
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotal);
  const isPill = variant === 'pill';

  const pages: Array<number | 'ellipsis'> = [];
  for (let p = 1; p <= safeTotal; p += 1) {
    if (
      p === 1 ||
      p === safeTotal ||
      (p >= safePage - 1 && p <= safePage + 1)
    ) {
      pages.push(p);
    } else if (pages[pages.length - 1] !== 'ellipsis') {
      pages.push('ellipsis');
    }
  }

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        'flex flex-wrap items-center justify-between gap-2',
        className,
      )}
    >
      <span className="text-xs font-medium text-[var(--color-text-secondary)] v8-tabular sm:hidden">
        Hal. {safePage} dari {safeTotal}
      </span>
      <div
        className={cn(
          'inline-flex items-center gap-1',
          isPill && 'rounded-full bg-[var(--vd-subtle)] p-1',
        )}
      >
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className={cn(
            'inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45 sm:size-9 sm:min-h-9 sm:min-w-9',
            isPill
              ? 'rounded-full border-0 bg-transparent text-[var(--vd-ink-2)] hover:bg-[var(--color-background-hover)]'
              : 'rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-background-hover)]',
          )}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>

        <div className="hidden items-center gap-1 sm:inline-flex">
          {pages.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span
                key={`e-${idx}`}
                className="px-1.5 text-xs text-[var(--tds-n500)]"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                aria-current={entry === safePage ? 'page' : undefined}
                onClick={() => onPageChange(entry)}
                className={cn(
                  'inline-flex size-9 min-h-9 min-w-9 cursor-pointer items-center justify-center text-xs font-bold v8-tabular transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                  isPill
                    ? entry === safePage
                      ? 'rounded-full border-0 bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'rounded-full border-0 bg-transparent text-[var(--vd-ink-2)] hover:bg-[var(--color-background-hover)]'
                    : entry === safePage
                      ? 'rounded-[var(--tds-radius-md)] border border-[var(--primary)] bg-[var(--primary)] text-[var(--tds-n0)]'
                      : 'rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-background-hover)]',
                )}
              >
                {entry}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          aria-label="Halaman berikutnya"
          disabled={safePage >= safeTotal}
          onClick={() => onPageChange(safePage + 1)}
          className={cn(
            'inline-flex size-11 min-h-11 min-w-11 cursor-pointer items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-45 sm:size-9 sm:min-h-9 sm:min-w-9',
            isPill
              ? 'rounded-full border-0 bg-transparent text-[var(--vd-ink-2)] hover:bg-[var(--color-background-hover)]'
              : 'rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-background-hover)]',
          )}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export interface StepItem {
  id: string;
  label: string;
  description?: string;
  status?: 'completed' | 'active' | 'upcoming' | 'error';
}

export function Stepper({
  steps,
  currentStepIndex,
  orientation = 'horizontal',
  className,
}: {
  steps: StepItem[];
  currentStepIndex?: number;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}) {
  return (
    <ol
      aria-label="Tahapan proses"
      className={cn(
        'm-0 flex p-0 list-none',
        orientation === 'vertical'
          ? 'flex-col gap-3'
          : 'flex-col gap-3 sm:flex-row sm:items-start sm:gap-2',
        className,
      )}
    >
      {steps.map((step, idx) => {
        const status =
          step.status ??
          (typeof currentStepIndex === 'number'
            ? idx < currentStepIndex
              ? 'completed'
              : idx === currentStepIndex
                ? 'active'
                : 'upcoming'
            : 'upcoming');
        const isLast = idx === steps.length - 1;

        const circleClass =
          status === 'completed'
            ? 'border-[var(--tds-g500)] bg-[var(--tds-g500)] text-[var(--tds-n0)]'
            : status === 'error'
              ? 'border-[var(--tds-r500)] bg-[var(--tds-r500)] text-[var(--tds-n0)]'
              : status === 'active'
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--tds-n0)] ring-4 ring-[var(--tds-b100)]'
                : 'border-[var(--tds-n300)] bg-[var(--color-background-surface)] text-[var(--color-text-secondary)]';

        return (
          <li
            key={step.id}
            aria-current={status === 'active' ? 'step' : undefined}
            className={cn(
              'flex items-start gap-2.5',
              orientation === 'horizontal' && 'sm:flex-1',
            )}
          >
            <span
              className={cn(
                'inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold v8-tabular transition-colors',
                circleClass,
              )}
            >
              {status === 'completed' ? (
                <Check className="size-3.5 stroke-[2.75]" aria-hidden="true" />
              ) : (
                idx + 1
              )}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'text-sm leading-tight',
                    status === 'active' || status === 'completed'
                      ? 'font-bold text-[var(--color-text-primary)]'
                      : status === 'error'
                        ? 'font-bold text-[var(--tds-text-alert)]'
                        : 'font-medium text-[var(--color-text-secondary)]',
                  )}
                >
                  {step.label}
                </span>
                {orientation === 'horizontal' && !isLast && (
                  <span
                    className={cn(
                      'hidden h-px flex-1 sm:block',
                      status === 'completed'
                        ? 'bg-[var(--tds-g400)]'
                        : 'bg-[var(--tds-n200)]',
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>
              {step.description && (
                <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
