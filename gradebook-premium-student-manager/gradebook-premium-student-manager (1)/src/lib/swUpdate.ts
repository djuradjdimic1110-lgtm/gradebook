import { registerSW } from 'virtual:pwa-register';

const RELOAD_LOCK_KEY = 'gb_sw_reload_lock_v1';
const RELOAD_COOLDOWN_MS = 15_000;
const CHECK_THROTTLE_MS = 5_000;

let initialized = false;
let isReloading = false;
let lastCheckAt = 0;
let activeRegistration: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

function canAutoReload(targetVersion?: string): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    const raw = sessionStorage.getItem(RELOAD_LOCK_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { ts?: number; ver?: string };
    const elapsed = Date.now() - Number(parsed.ts || 0);
    if (elapsed < RELOAD_COOLDOWN_MS) {
      return false;
    }
    if (targetVersion && parsed.ver === targetVersion && elapsed < 60_000) {
      return false;
    }
  } catch {
    // Ignore storage error
  }
  return true;
}

function recordReloadLock(targetVersion?: string): void {
  try {
    sessionStorage.setItem(
      RELOAD_LOCK_KEY,
      JSON.stringify({ ts: Date.now(), ver: targetVersion || '' })
    );
  } catch {
    // Ignore storage error
  }
}

async function clearPwaCaches(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.includes('workbox') || k.includes('vite-pwa') || k.includes('precache'))
          .map((k) => caches.delete(k))
      );
    }
  } catch {
    // Ignore cache API errors
  }
}

function triggerAutoRefresh(targetVersion?: string): void {
  if (isReloading) return;
  if (!canAutoReload(targetVersion)) {
    window.dispatchEvent(new CustomEvent('pwa-update-available'));
    return;
  }
  isReloading = true;
  recordReloadLock(targetVersion);
  window.location.reload();
}

export async function forceAppUpdate(): Promise<void> {
  isReloading = true;
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    await clearPwaCaches();
    sessionStorage.removeItem(RELOAD_LOCK_KEY);
  } catch {
    // Ignore cleanup errors
  }
  if (updateSWFn) {
    try {
      await updateSWFn(true);
      return;
    } catch {
      // Fallback to hard reload
    }
  }
  window.location.reload();
}

export async function checkAppUpdate(force = false): Promise<void> {
  if (typeof window === 'undefined' || isReloading) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  const now = Date.now();
  if (!force && now - lastCheckAt < CHECK_THROTTLE_MS) return;
  lastCheckAt = now;

  // 1. Trigger browser Service Worker script byte-check on every app open/resume
  if ('serviceWorker' in navigator) {
    try {
      const reg =
        activeRegistration || (await navigator.serviceWorker.getRegistration()) || null;
      if (reg) {
        activeRegistration = reg;
        await reg.update().catch(() => {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    } catch {
      // Ignore SW check failure
    }
  }

  // 2. Compare live server version.json against running bundle's __APP_VERSION__
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return;
    const data = (await res.json()) as { version?: string };
    const serverVersion = typeof data?.version === 'string' ? data.version.trim() : '';
    const currentVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '';

    if (serverVersion && currentVersion && serverVersion !== currentVersion) {
      if (canAutoReload(serverVersion)) {
        await clearPwaCaches();
        if (activeRegistration?.waiting) {
          activeRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        triggerAutoRefresh(serverVersion);
      } else {
        window.dispatchEvent(new CustomEvent('pwa-update-available'));
      }
    }
  } catch {
    // Offline or transient network error — keep current session intact
  }
}

export async function initServiceWorkerAutoUpdate(): Promise<void> {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const handleResume = () => {
    void checkAppUpdate(false);
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      handleResume();
    }
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      void checkAppUpdate(true);
    } else {
      handleResume();
    }
  });
  window.addEventListener('focus', handleResume);
  window.addEventListener('online', () => {
    void checkAppUpdate(true);
  });

  if (!('serviceWorker' in navigator)) {
    void checkAppUpdate(true);
    return;
  }

  if (import.meta.env.DEV) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      let hadStaleSw = false;
      for (const reg of registrations) {
        if (await reg.unregister()) hadStaleSw = true;
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const key of keys) {
          if (key.includes('workbox') || key.includes('vite-pwa')) {
            await caches.delete(key);
            hadStaleSw = true;
          }
        }
      }
      if (hadStaleSw) {
        triggerAutoRefresh('dev-sw-purge');
        return;
      }
    } catch {
      // Ignore cleanup errors
    }
    void checkAppUpdate(true);
    return;
  }

  let hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    triggerAutoRefresh();
  });

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (updateSWFn) {
        void updateSWFn(true);
      } else {
        triggerAutoRefresh();
      }
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      activeRegistration = registration;

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            if (registration.waiting) {
              registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
            triggerAutoRefresh();
          }
        });
      });

      void checkAppUpdate(true);

      window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void checkAppUpdate(false);
        }
      }, 15 * 60 * 1000);
    },
  });

  // Also run version check immediately in case SW registration takes a moment
  void checkAppUpdate(true);
}
