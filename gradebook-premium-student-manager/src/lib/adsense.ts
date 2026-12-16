const ADSENSE_SCRIPT_ID = 'gb-adsense-script';

export function getAdSenseClientId(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_ADSENSE_CLIENT_ID as string | undefined)
      : undefined;
  return (raw || '').trim();
}

export function initAdSense(): void {
  if (typeof document === 'undefined') return;
  const clientId = getAdSenseClientId();
  if (!clientId || !clientId.startsWith('ca-pub-')) return;
  if (document.getElementById(ADSENSE_SCRIPT_ID)) return;

  const script = document.createElement('script');
  script.id = ADSENSE_SCRIPT_ID;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    clientId
  )}`;
  document.head.appendChild(script);
}
