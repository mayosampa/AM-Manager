import { useCallback, useEffect, useState } from 'react';

interface BoardOrientationState {
  isMobileOrTablet: boolean;
  isCompactViewport: boolean;
  isPortrait: boolean;
  requestLandscapeFullscreen: () => Promise<void>;
}

function readOrientationMetrics() {
  if (typeof window === 'undefined') {
    return { isMobileOrTablet: false, isCompactViewport: false, isPortrait: false };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const hasTouch = 'ontouchstart' in window || (window.navigator?.maxTouchPoints ?? 0) > 0;
  const isCompactViewport = width < 1024;
  return {
    isMobileOrTablet: isCompactViewport || hasTouch,
    isCompactViewport,
    isPortrait: height > width,
  };
}

export function useBoardOrientation(): BoardOrientationState {
  const [metrics, setMetrics] = useState(readOrientationMetrics);

  useEffect(() => {
    const sync = () => setMetrics(readOrientationMetrics());
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    sync();
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  useEffect(() => {
    const { isMobileOrTablet } = readOrientationMetrics();
    if (isMobileOrTablet) {
      try {
        const lockPromise = (window.screen?.orientation as any)?.lock?.('landscape');
        if (lockPromise && typeof lockPromise.catch === 'function') {
          lockPromise.catch(() => {});
        }
      } catch {
        // Ignorar en navegadores como iOS Safari donde orientation.lock requiere gesto o no está soportado
      }
    }

    return () => {
      try {
        (window.screen?.orientation as any)?.unlock?.();
      } catch {
        // ignore
      }
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch {
        // ignore
      }
    };
  }, []);

  const requestLandscapeFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // ignore
    }
    try {
      const lockPromise = (window.screen?.orientation as any)?.lock?.('landscape');
      if (lockPromise && typeof lockPromise.catch === 'function') {
        await lockPromise.catch(() => {});
      }
    } catch {
      // ignore
    }
    setMetrics(readOrientationMetrics());
  }, []);

  return {
    ...metrics,
    requestLandscapeFullscreen,
  };
}
