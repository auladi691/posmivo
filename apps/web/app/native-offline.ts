'use client';
import { useSyncExternalStore } from 'react';
export type NativeOfflineStatus = {
  supported?: boolean;
  released?: boolean;
  releasing?: boolean;
  ready: boolean;
  blocked?: boolean;
  online: boolean;
  pending: number;
  review: number;
  printIssues: number;
  lastSync: string;
  message: string;
};
export type NativeOfflineResponse = {
  status: number;
  data: any;
  offline?: boolean;
};
declare global {
  interface Window {
    __posmivoOpenPrinterSettings?: () => void;
    __posmivoNative?: { version: string; offline?: boolean };
    __posmivoOfflineStatus?: NativeOfflineStatus;
    __posmivoOfflineApi?: (
      path: string,
      method: string,
      body?: unknown,
      key?: string,
    ) => Promise<NativeOfflineResponse>;
  }
}
const initial: NativeOfflineStatus = {
  ready: false,
  online: true,
  pending: 0,
  review: 0,
  printIssues: 0,
  lastSync: '',
  message: '',
};
const snapshot = () =>
  typeof window === 'undefined'
    ? initial
    : (window.__posmivoOfflineStatus ?? initial);
const subscribe = (listener: () => void) => {
  window.addEventListener('posmivo:offline-status', listener);
  return () => window.removeEventListener('posmivo:offline-status', listener);
};
export function useNativeOffline() {
  return useSyncExternalStore(subscribe, snapshot, () => initial);
}
export function nativeOfflineReady() {
  return (
    typeof window !== 'undefined' &&
    window.__posmivoOfflineStatus?.ready === true &&
    !window.__posmivoOfflineStatus?.blocked
  );
}
