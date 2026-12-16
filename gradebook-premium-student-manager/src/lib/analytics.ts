import type { FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, logEvent, type Analytics } from 'firebase/analytics';
import firebaseConfig from '../../firebase-applet-config.json';

const DEFAULT_GA_MEASUREMENT_ID = 'G-FDJ4RYWFF2';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let analyticsInstance: Analytics | null = null;
let initAttempted = false;

export function getMeasurementId(): string {
  const fromEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)
      : undefined;
  return (fromEnv || firebaseConfig?.measurementId || DEFAULT_GA_MEASUREMENT_ID).trim();
}

export const isAnalyticsConfigured = Boolean(getMeasurementId());

function ensureGtagInitialized(measurementId: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !measurementId) return;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () {
      // gtag.js expects raw Arguments objects in dataLayer
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
  }

  const encodedId = encodeURIComponent(measurementId);
  const existingScript = document.querySelector<HTMLScriptElement>(
    `script[src*="googletagmanager.com/gtag/js?id=${encodedId}"]`
  );

  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodedId}`;
    document.head.appendChild(script);
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { send_page_view: false });
  }
}

export async function initAnalytics(app: FirebaseApp): Promise<Analytics | null> {
  if (initAttempted) return analyticsInstance;
  initAttempted = true;

  const measurementId = getMeasurementId();
  if (!measurementId) return null;

  ensureGtagInitialized(measurementId);

  // Only initialize Firebase Analytics SDK when measurementId is explicitly linked in firebaseConfig
  if (!firebaseConfig?.measurementId?.trim()) {
    return null;
  }

  try {
    const supported = await isSupported();
    if (!supported) return null;
    analyticsInstance = getAnalytics(app);
    return analyticsInstance;
  } catch {
    return null;
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  const measurementId = getMeasurementId();
  if (!measurementId) return;

  try {
    ensureGtagInitialized(measurementId);
    window.gtag?.('event', eventName, params ?? {});
    if (analyticsInstance) {
      logEvent(analyticsInstance, eventName, params);
    }
  } catch {
    // Never break app flow if analytics is blocked
  }
}

export function trackPageView(pageId: string): void {
  const pageLocation = typeof window !== 'undefined' ? window.location.href : undefined;
  trackEvent('page_view', {
    page_title: pageId,
    page_path: `/${pageId}`,
    ...(pageLocation ? { page_location: pageLocation } : {}),
  });
}
