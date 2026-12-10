const PWA_DISMISS_KEY = 'am_pwa_banner_dismissed_at';
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export function isPwaBannerDismissed(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(PWA_DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || ts <= 0) return false;
    return Date.now() - ts < FOURTEEN_DAYS_MS;
  } catch {
    return false;
  }
}

export function dismissPwaBannerFor14Days(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PWA_DISMISS_KEY, String(Date.now()));
  } catch {
    // Ignorar en modos privados sin almacenamiento
  }
}
