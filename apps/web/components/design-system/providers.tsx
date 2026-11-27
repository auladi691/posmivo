'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { FeedbackProvider } from '@/app/feedback';
import { ThemeProvider, type ThemeMode } from '@/lib/design-system/theme';
import { I18nProvider, type Locale } from '@/lib/design-system/i18n';

export function DesignSystemProviders({
  children,
  initialThemeMode = 'system',
  initialLocale = 'id',
}: {
  children: ReactNode;
  initialThemeMode?: ThemeMode;
  initialLocale?: Locale;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider initialMode={initialThemeMode}>
        <I18nProvider initialLocale={initialLocale}>
          <TooltipProvider>
            <FeedbackProvider>{children}</FeedbackProvider>
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
