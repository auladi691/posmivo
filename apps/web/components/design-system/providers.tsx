'use client';

import { useEffect, type ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { FeedbackProvider } from '@/app/feedback';
import { I18nProvider, type Locale } from '@/lib/design-system/i18n';

/** Drop the appearance preference kept by the retired Terang/Gelap/Sistem switcher. */
function clearRetiredThemePreference() {
  try {
    localStorage.removeItem('pos:theme');
  } catch {
    // Storage can be unavailable in restricted contexts.
  }
  if (document.cookie.includes('pos_theme=')) {
    document.cookie = 'pos_theme=; path=/; max-age=0; samesite=lax';
  }
}

export function DesignSystemProviders({
  children,
  initialLocale = 'id',
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  useEffect(clearRetiredThemePreference, []);
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider initialLocale={initialLocale}>
        <TooltipProvider>
          <FeedbackProvider>{children}</FeedbackProvider>
        </TooltipProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
