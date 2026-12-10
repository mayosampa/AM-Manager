import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredPwaPrompt?: BeforeInstallPromptEvent | null;
    __pwaInstalled?: boolean;
  }
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null =
  typeof window !== 'undefined' ? window.__deferredPwaPrompt ?? null : null;
const promptListeners = new Set<() => void>();

function notifyPromptListeners() {
  promptListeners.forEach(fn => fn());
}

function getDeferredPrompt(): BeforeInstallPromptEvent | null {
  if (deferredInstallPrompt) return deferredInstallPrompt;
  if (typeof window !== 'undefined' && window.__deferredPwaPrompt) {
    deferredInstallPrompt = window.__deferredPwaPrompt;
    return deferredInstallPrompt;
  }
  return null;
}

function setDeferredPrompt(prompt: BeforeInstallPromptEvent | null) {
  deferredInstallPrompt = prompt;
  if (typeof window !== 'undefined') {
    window.__deferredPwaPrompt = prompt;
  }
  notifyPromptListeners();
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    setDeferredPrompt(e as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => {
    window.__pwaInstalled = true;
    setDeferredPrompt(null);
  });
}

function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = Boolean(window.matchMedia?.('(display-mode: standalone)').matches);
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean } | undefined)?.standalone);
  return mediaStandalone || iosStandalone || Boolean(window.__pwaInstalled);
}

function detectIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isTouchMac = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/i.test(ua) || isTouchMac;
}

export function usePwaInstall() {
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneMode());
  const [hasNativePrompt, setHasNativePrompt] = useState<boolean>(() => getDeferredPrompt() !== null);
  const isIos = detectIosDevice();

  useEffect(() => {
    const syncState = () => {
      setIsInstalled(detectStandaloneMode());
      setHasNativePrompt(getDeferredPrompt() !== null);
    };

    promptListeners.add(syncState);
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayChange = () => setIsInstalled(detectStandaloneMode());
    const onInstalled = () => {
      window.__pwaInstalled = true;
      setDeferredPrompt(null);
      setIsInstalled(true);
      setHasNativePrompt(false);
    };

    mq?.addEventListener?.('change', onDisplayChange);
    window.addEventListener('appinstalled', onInstalled);
    syncState();

    return () => {
      promptListeners.delete(syncState);
      mq?.removeEventListener?.('change', onDisplayChange);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'manual'> => {
    const promptEvent = getDeferredPrompt();
    if (!promptEvent) return 'manual';
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        setDeferredPrompt(null);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      setDeferredPrompt(null);
      return 'manual';
    }
  }, []);

  return {
    isInstalled,
    canPromptNative: hasNativePrompt,
    isIos,
    triggerInstall,
  };
}
