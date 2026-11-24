'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function V8Container({
  maxWidth = 'xl',
  className,
  children,
}: {
  maxWidth?: 'md' | 'lg' | 'xl' | 'fluid';
  className?: string;
  children: ReactNode;
}) {
  const widthClass =
    maxWidth === 'md'
      ? 'max-w-[760px]'
      : maxWidth === 'lg'
        ? 'max-w-[1024px]'
        : maxWidth === 'fluid'
          ? 'max-w-none'
          : 'max-w-[1200px]';

  return (
    <div
      className={cn(
        'mx-auto w-full px-4 sm:px-5 md:px-6',
        widthClass,
        className,
      )}
    >
      {children}
    </div>
  );
}

export function V8Grid({
  columns = 3,
  density = 'comfortable',
  className,
  children,
}: {
  columns?: 1 | 2 | 3 | 4;
  density?: 'compact' | 'comfortable';
  className?: string;
  children: ReactNode;
}) {
  const colClass =
    columns === 1
      ? 'grid-cols-1'
      : columns === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : columns === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div
      className={cn(
        'grid',
        colClass,
        density === 'compact' ? 'gap-2 sm:gap-3' : 'gap-4 sm:gap-5',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function V8PageHeader({
  title,
  subtitle,
  breadcrumb,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'flex flex-col gap-2 border-b border-[var(--color-border-subtle)] pb-4',
        className,
      )}
    >
      {breadcrumb}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="v8-type-page-title text-[var(--color-text-primary)]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {subtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

export function V8SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <h2 className="v8-type-section-title text-[var(--color-text-primary)]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function V8SplitView({
  primary,
  secondary,
  ratio = '60-40',
  className,
}: {
  primary: ReactNode;
  secondary: ReactNode;
  ratio?: '50-50' | '60-40' | '70-30';
  className?: string;
}) {
  const ratioClass =
    ratio === '50-50'
      ? 'lg:grid-cols-2'
      : ratio === '70-30'
        ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]'
        : 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]';

  return (
    <div className={cn('grid grid-cols-1 gap-4 lg:items-start', ratioClass, className)}>
      <div className="min-w-0">{primary}</div>
      <div className="min-w-0">{secondary}</div>
    </div>
  );
}

export function V8ActionToolbar({
  leading,
  trailing,
  className,
}: {
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-[var(--tds-radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] px-4 py-2.5 shadow-[var(--tds-elevation-01)]',
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">{leading}</div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{trailing}</div>
    </div>
  );
}

export function V8StickyBar({
  position = 'bottom',
  className,
  children,
}: {
  position?: 'top' | 'bottom';
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'sticky z-[var(--z-toolbar)] flex flex-wrap items-center justify-between gap-3 border-[var(--color-border-subtle)] bg-[var(--color-background-surface)] px-4 py-3 shadow-[var(--tds-elevation-02)]',
        position === 'top'
          ? 'top-0 border-b pt-[calc(12px+env(safe-area-inset-top))]'
          : 'bottom-0 border-t pb-[calc(12px+env(safe-area-inset-bottom))]',
        className,
      )}
    >
      {children}
    </div>
  );
}
