/**
 * Helpers for the "Download App" (install to home screen) feature.
 *
 * - Android / Chrome: the browser fires `beforeinstallprompt`. We keep that
 *   event so the "Install app" button can open the real install dialog.
 * - iPhone / iPad: iOS has no install API, so we show step-by-step instructions.
 *
 * The listener below is registered as soon as this module is imported
 * (App.tsx imports it at startup), so the browser event is never missed.
 */

type InstallChoice = { outcome: "accepted" | "dismissed"; platform?: string };

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<InstallChoice>;
}

export const OPEN_INSTALL_EVENT = "vorqexa:open-install";

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

const notify = () => {
  listeners.forEach((listener) => listener());
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Stop the small browser banner; we show our own popup instead.
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

export function hasInstallPrompt(): boolean {
  return deferredPrompt !== null;
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Opens the browser's own install dialog (Android / Chrome only). */
export async function promptInstall(): Promise<
  "accepted" | "dismissed" | "unavailable"
> {
  if (!deferredPrompt) return "unavailable";
  const event = deferredPrompt;
  deferredPrompt = null; // A prompt can only be used once.
  notify();
  try {
    await event.prompt();
    const choice = await event.userChoice;
    return choice.outcome;
  } catch {
    return "dismissed";
  }
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean })
    .standalone;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    iosStandalone === true
  );
}

export function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const iPadOnDesktopMode =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/i.test(ua) || iPadOnDesktopMode;
}

export function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || "") ||
    isIOS();
}

/** Opens the Download App popup from anywhere (for example the side menu). */
export function openInstallSheet(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_INSTALL_EVENT));
}

const DISMISS_KEY = "vorqexa-install-dismissed";

/** True if the user already closed the popup during this visit (tab session). */
export function wasDismissedThisSession(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberDismissedThisSession(): void {
  try {
    sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Storage can be blocked (private mode). The popup then simply shows again.
  }
}
