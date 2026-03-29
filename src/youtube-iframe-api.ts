const IFRAME_API_SRC = 'https://www.youtube.com/iframe_api';

let iframeApiPromise: Promise<void> | null = null;

function isYtPlayerAvailable(w: Window): boolean {
  const y = (w as Window & { YT?: { Player?: unknown } }).YT;
  return typeof y?.Player === 'function';
}

/**
 * Įkelia YouTube IFrame API skriptą ne daugiau kaip kartą per dokumentą
 * ir grąžina Promise, kuris išsipildo, kai galima kurti `YT.Player`.
 */
export function ensureYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('No window/document'));
  }

  if (isYtPlayerAvailable(window)) {
    return Promise.resolve();
  }

  if (!iframeApiPromise) {
    iframeApiPromise = new Promise<void>((resolve) => {
      const w = window as Window & { onYouTubeIframeAPIReady?: () => void };

      const tryResolve = (): void => {
        if (isYtPlayerAvailable(w)) {
          resolve();
        }
      };

      const prev = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') {
          prev();
        }
        tryResolve();
      };

      const existing = document.querySelector(`script[src="${IFRAME_API_SRC}"]`);
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = IFRAME_API_SRC;
        (document.head ?? document.documentElement).appendChild(tag);
      }

      tryResolve();
      queueMicrotask(tryResolve);
    });
  }

  return iframeApiPromise;
}
