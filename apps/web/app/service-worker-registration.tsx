'use client';

import { useEffect } from 'react';
import { initPwaLifecycle } from './pwa-lifecycle';

export function ServiceWorkerRegistration() {
  useEffect(() => initPwaLifecycle(), []);

  return null;
}
