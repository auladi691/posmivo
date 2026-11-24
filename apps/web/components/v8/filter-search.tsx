'use client';

import type { ReactNode } from 'react';
import { ArrowUpDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FilterChip } from './badge-chip';
import { V8Button } from './button';
import { V8SearchField } from './form-controls';
import { V8Select, type V8SelectOption } from './select-dropdown';

export interface V8CategoryOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

export function V8CategorySelector<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel = 'Pilih kategori',
  className,
}: {
  options: V8CategoryOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('v8-hscroll max-w-full gap-2 py-0.5', className)}
    >
      {options.map((opt) => (
        <FilterChip
          key={opt.value}
          selected={opt.value === value}
          count={opt.count}
          icon={opt.icon}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </FilterChip>
      ))}
    </div>
  );
}

export function V8SortControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel = 'Urutkan hasil',
  className,
}: {
  options: V8SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center gap-1.5', className)}>
      <ArrowUpDown
        className="size-4 shrink-0 text-[var(--tds-icon-le)]"
        aria-hidden="true"
      />
      <V8Select
        options={options}
        value={value}
        onChange={onChange}
        ariaLabel={ariaLabel}
        className="min-w-[160px]"
      />
    </div>
  );
}

export function V8FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Cari data...',
  chips,
  onOpenAdvancedFilters,
  activeFilterCount = 0,
  trailing,
  className,
}: {
  searchValue: string;
  onSearchChange: (next: string) => void;
  searchPlaceholder?: string;
  chips?: ReactNode;
  onOpenAdvancedFilters?: () => void;
  activeFilterCount?: number;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[200px] flex-1">
          <V8SearchField
            value={searchValue}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
        </div>
        {onOpenAdvancedFilters && (
          <V8Button
            variant={activeFilterCount > 0 ? 'secondary' : 'outline'}
            size="md"
            leadingIcon={<SlidersHorizontal className="size-4" aria-hidden="true" />}
            onClick={onOpenAdvancedFilters}
          >
            {activeFilterCount > 0 ? `Filter (${activeFilterCount})` : 'Filter'}
          </V8Button>
        )}
        {trailing}
      </div>
      {chips && <div className="v8-hscroll gap-2">{chips}</div>}
    </div>
  );
}

export function V8SearchResultsBar({
  totalCount,
  query,
  hasActiveFilters = false,
  onReset,
  entityLabel = 'hasil',
  className,
}: {
  totalCount: number;
  query?: string;
  hasActiveFilters?: boolean;
  onReset?: () => void;
  entityLabel?: string;
  className?: string;
}) {
  const showReset = Boolean(onReset && (query?.trim() || hasActiveFilters));
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]',
        className,
      )}
    >
      <span>
        Menampilkan{' '}
        <strong className="font-bold text-[var(--color-text-primary)] v8-tabular">
          {totalCount}
        </strong>{' '}
        {entityLabel}
        {query?.trim() ? (
          <>
            {' '}
            untuk{' '}
            <strong className="font-semibold text-[var(--color-text-primary)]">
              &ldquo;{query.trim()}&rdquo;
            </strong>
          </>
        ) : null}
      </span>
      {showReset && (
        <button
          type="button"
          onClick={onReset}
          className="v8-ghost-control inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[var(--tds-radius-xs)] px-2 text-xs font-bold text-[var(--primary)] hover:bg-[var(--tds-b100)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          <span>Reset filter</span>
        </button>
      )}
    </div>
  );
}
