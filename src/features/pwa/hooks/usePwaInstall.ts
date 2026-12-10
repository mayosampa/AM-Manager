import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

function notifyPromptListeners() {
  promptListeners.forEach(fn => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    notifyPromptListeners();
  });
}

function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = Boolean(window.matchMedia?.('(display-mode: standalone)').matches);
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean } | undefined)?.standalone);
  return mediaStandalone || iosStandalone;
}

function detectIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isTouchMac = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/i.test(ua) || isTouchMac;
}

export function usePwaInstall() {
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneMode());
  const [hasNativePrompt, setHasNativePrompt] = useState<boolean>(() => deferredInstallPrompt !== null);
  const isIos = detectIosDevice();

  useEffect(() => {
    const syncState = () => {
      setIsInstalled(detectStandaloneMode());
      setHasNativePrompt(deferredInstallPrompt !== null);
    };

    promptListeners.add(syncState);
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const onDisplayChange = () => setIsInstalled(detectStandaloneMode());
    const onInstalled = () => {
      deferredInstallPrompt = null;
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
    if (!deferredInstallPrompt) return 'manual';
    try {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        deferredInstallPrompt = null;
        setHasNativePrompt(false);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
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
