import { FC, ReactNode, useCallback, useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { withBasePath } from "@/utils/base-path";
import {
  OPEN_INSTALL_EVENT,
  hasInstallPrompt,
  isIOS,
  isMobileDevice,
  isStandalone,
  promptInstall,
  rememberDismissedThisSession,
  subscribeInstall,
  wasDismissedThisSession,
} from "@/utils/pwa-install";

/** Name shown in the popup title (displayed as "VORQEXA APP"). */
const APP_LABEL = "Vorqexa";

/** Delay before the popup appears on a fresh visit (milliseconds). */
const SHOW_DELAY_MS = 1500;

const ShareGlyph: FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 15V3" />
    <path d="m8 7 4-4 4 4" />
    <path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
  </svg>
);

const PlusSquareGlyph: FC = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="3" />
    <path d="M12 8v8" />
    <path d="M8 12h8" />
  </svg>
);

const Step: FC<{ n: number; children: ReactNode }> = ({ n, children }) => (
  <li
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "10px 12px",
      borderRadius: 12,
      background: "rgba(255,255,255,0.05)",
      fontSize: 13,
      lineHeight: "18px",
      color: "rgba(255,255,255,0.82)",
    }}
  >
    <span
      style={{
        flexShrink: 0,
        width: 22,
        height: 22,
        borderRadius: 11,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 11,
        fontWeight: 700,
        color: "rgb(var(--oui-color-primary-contrast))",
        background: "rgb(var(--oui-color-primary))",
      }}
    >
      {n}
    </span>
    <span style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      {children}
    </span>
  </li>
);

export const InstallAppPrompt: FC = () => {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false); // drives the slide-up animation
  const [canInstall, setCanInstall] = useState(hasInstallPrompt());
  const [ios] = useState(isIOS());

  // Keep "can the browser install directly?" up to date.
  useEffect(() => {
    setCanInstall(hasInstallPrompt());
    return subscribeInstall(() => setCanInstall(hasInstallPrompt()));
  }, []);

  // Open automatically on a fresh visit, and when the menu asks for it.
  useEffect(() => {
    if (!isMobileDevice() || isStandalone()) return;

    const openNow = () => setOpen(true);
    window.addEventListener(OPEN_INSTALL_EVENT, openNow);

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!wasDismissedThisSession()) {
      timer = setTimeout(openNow, SHOW_DELAY_MS);
    }

    return () => {
      window.removeEventListener(OPEN_INSTALL_EVENT, openNow);
      if (timer) clearTimeout(timer);
    };
  }, []);

  // Slide-up animation after the sheet mounts.
  useEffect(() => {
    if (!open) {
      setShown(false);
      return;
    }
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const close = useCallback(() => {
    rememberDismissedThisSession();
    setOpen(false);
  }, []);

  // Close with the Escape key.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const handleInstall = useCallback(async () => {
    const result = await promptInstall();
    if (result !== "unavailable") close();
  }, [close]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      onClick={close}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: shown ? "rgba(0,0,0,0.62)" : "rgba(0,0,0,0)",
        transition: "background 220ms ease",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Download the ${APP_LABEL} app`}
        onClick={(event) => event.stopPropagation()}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          maxWidth: 520,
          margin: "0 auto",
          padding: "10px 20px calc(20px + env(safe-area-inset-bottom, 0px))",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          background: "#101113",
          border: "1px solid rgba(255,255,255,0.08)",
          borderBottom: "none",
          boxShadow: "0 -12px 40px rgba(0,0,0,0.5)",
          color: "#fff",
          textAlign: "center",
          transform: shown ? "translateY(0)" : "translateY(100%)",
          transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            width: 32,
            height: 32,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 16,
            border: "none",
            background: "rgba(255,255,255,0.08)",
            color: "rgba(255,255,255,0.7)",
            cursor: "pointer",
          }}
        >
          <X size={16} />
        </button>

        <div
          aria-hidden="true"
          style={{
            width: 40,
            height: 4,
            margin: "0 auto 18px",
            borderRadius: 2,
            background: "rgba(255,255,255,0.18)",
          }}
        />

        <div
          style={{
            width: 72,
            height: 72,
            margin: "0 auto 14px",
            borderRadius: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <img
            src={withBasePath("/favicon.webp")}
            alt=""
            width={44}
            height={44}
            style={{ borderRadius: 10 }}
          />
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        >
          {APP_LABEL} App
        </h2>
        <p
          style={{
            margin: "8px auto 16px",
            maxWidth: 340,
            fontSize: 13,
            lineHeight: "19px",
            color: "rgba(255,255,255,0.62)",
          }}
        >
          Add it to your home screen for faster access.
        </p>

        {ios ? (
          <ol
            style={{
              listStyle: "none",
              margin: "0 0 16px",
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              textAlign: "left",
            }}
          >
            <Step n={1}>
              Tap <ShareGlyph /> <strong>Share</strong> in the browser bar
            </Step>
            <Step n={2}>
              Scroll and tap <PlusSquareGlyph />{" "}
              <strong>Add to Home Screen</strong>
            </Step>
            <Step n={3}>
              Tap <strong>Add</strong>, then open the app from your home screen
            </Step>
          </ol>
        ) : canInstall ? null : (
          <ol
            style={{
              listStyle: "none",
              margin: "0 0 16px",
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              textAlign: "left",
            }}
          >
            <Step n={1}>
              Tap the <strong>⋮ menu</strong> in your browser
            </Step>
            <Step n={2}>
              Tap <strong>Install app</strong> or{" "}
              <strong>Add to Home screen</strong>
            </Step>
          </ol>
        )}

        {!ios && canInstall && (
          <button
            type="button"
            onClick={handleInstall}
            style={{
              width: "100%",
              height: 48,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              border: "none",
              borderRadius: 24,
              fontSize: 15,
              fontWeight: 700,
              cursor: "pointer",
              color: "rgb(var(--oui-color-primary-contrast))",
              background: "rgb(var(--oui-color-primary))",
            }}
          >
            <Download size={18} />
            Install app
          </button>
        )}

        <button
          type="button"
          onClick={close}
          style={{
            marginTop: 10,
            padding: "8px 16px",
            border: "none",
            background: "transparent",
            fontSize: 13,
            color: "rgba(255,255,255,0.5)",
            cursor: "pointer",
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
};

export default InstallAppPrompt;
