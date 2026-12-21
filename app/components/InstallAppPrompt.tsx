import { FC, ReactNode, useCallback, useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { withBasePath } from "@/utils/base-path";
import {
  OPEN_INSTALL_EVENT,
  hasInstallPrompt,
  isIOS,
  isStandalone,
  promptInstall,
  subscribeInstall,
} from "@/utils/pwa-install";

const APP_LABEL = "Vorqexa";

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

const Step: FC<{ n: number; children: ReactNode }> = ({
  n,
  children,
}) => (
  <li
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      padding: "12px",
      borderRadius: 12,
      background: "rgba(255,255,255,0.045)",
      border: "1px solid rgba(255,255,255,0.06)",
      fontSize: 13,
      lineHeight: "19px",
      color: "rgba(255,255,255,0.84)",
    }}
  >
    <span
      style={{
        flexShrink: 0,
        width: 26,
        height: 26,
        borderRadius: 9,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 12,
        fontWeight: 800,
        color: "#071009",
        background: "#BFFFC6",
      }}
    >
      {n}
    </span>

    <span
      style={{
        display: "flex",
        alignItems: "center",
        gap: 6,
        flexWrap: "wrap",
      }}
    >
      {children}
    </span>
  </li>
);

export const InstallAppPrompt: FC = () => {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [canInstall, setCanInstall] = useState(hasInstallPrompt());
  const [ios] = useState(isIOS());

  // Keep browser installation availability up to date.
  useEffect(() => {
    setCanInstall(hasInstallPrompt());

    return subscribeInstall(() => {
      setCanInstall(hasInstallPrompt());
    });
  }, []);

  // Only open when the user explicitly requests Download App.
  useEffect(() => {
    const openNow = () => {
      if (isStandalone()) return;

      setCanInstall(hasInstallPrompt());
      setOpen(true);
    };

    window.addEventListener(OPEN_INSTALL_EVENT, openNow);

    return () => {
      window.removeEventListener(OPEN_INSTALL_EVENT, openNow);
    };
  }, []);

  // Animate the panel after it opens.
  useEffect(() => {
    if (!open) {
      setShown(false);
      return;
    }

    const frame = requestAnimationFrame(() => setShown(true));

    return () => cancelAnimationFrame(frame);
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  // Close with Escape.
  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const handleInstall = useCallback(async () => {
    const result = await promptInstall();

    setCanInstall(hasInstallPrompt());

    if (result !== "unavailable") {
      close();
    }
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
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        background: shown
          ? "rgba(0,0,0,0.72)"
          : "rgba(0,0,0,0)",
        backdropFilter: "blur(5px)",
        WebkitBackdropFilter: "blur(5px)",
        transition: "background 220ms ease",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vorqexa-install-title"
        aria-describedby="vorqexa-install-description"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 480,
          maxHeight: "90vh",
          overflowY: "auto",
          position: "relative",
          padding:
            "12px 22px calc(24px + env(safe-area-inset-bottom, 0px))",
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          border: "1px solid rgba(191,255,198,0.13)",
          borderBottom: "none",
          background:
            "linear-gradient(155deg, #17221d 0%, #101814 45%, #090d11 100%)",
          boxShadow: "0 -18px 60px rgba(0,0,0,0.55)",
          color: "#fff",
          textAlign: "center",
          transform: shown ? "translateY(0)" : "translateY(100%)",
          transition: "transform 280ms cubic-bezier(0.22,1,0.36,1)",
          fontFamily: "Manrope, sans-serif",
        }}
      >
        {/* Sheet handle */}
        <div
          aria-hidden="true"
          style={{
            width: 42,
            height: 4,
            margin: "0 auto 24px",
            borderRadius: 4,
            background: "rgba(255,255,255,0.20)",
          }}
        />

        {/* Close button */}
        <button
          type="button"
          onClick={close}
          aria-label="Close install panel"
          style={{
            position: "absolute",
            top: 20,
            right: 20,
            width: 36,
            height: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(255,255,255,0.06)",
            color: "rgba(255,255,255,0.76)",
            cursor: "pointer",
          }}
        >
          <X size={17} />
        </button>

        {/* App icon */}
        <div
          style={{
            width: 76,
            height: 76,
            margin: "0 auto 17px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 23,
            background: "rgba(191,255,198,0.09)",
            border: "1px solid rgba(191,255,198,0.18)",
            boxShadow: "0 0 35px rgba(191,255,198,0.08)",
          }}
        >
          <img
            src={withBasePath("/favicon.webp")}
            alt=""
            width={48}
            height={48}
            style={{
              objectFit: "contain",
              borderRadius: 12,
            }}
          />
        </div>

        {/* Brand label */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            marginBottom: 10,
            padding: "6px 11px",
            borderRadius: 30,
            border: "1px solid rgba(191,255,198,0.17)",
            background: "rgba(191,255,198,0.07)",
            color: "#BFFFC6",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.13em",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "#BFFFC6",
            }}
          />
          VORQEXA APP
        </div>

        <h2
          id="vorqexa-install-title"
          style={{
            margin: 0,
            fontSize: 25,
            lineHeight: "32px",
            fontWeight: 800,
            letterSpacing: "-0.8px",
            color: "#F5F8F6",
          }}
        >
          Trade anywhere.
          <br />
          <span style={{ color: "#BFFFC6" }}>Stay connected.</span>
        </h2>

        <p
          id="vorqexa-install-description"
          style={{
            maxWidth: 330,
            margin: "12px auto 22px",
            fontSize: 13,
            lineHeight: "21px",
            color: "rgba(255,255,255,0.62)",
          }}
        >
          Add Vorqexa to your home screen for convenient access to your
          trading experience.
        </p>

        {/* Installation instructions */}
        {ios ? (
          <ol
            style={{
              listStyle: "none",
              display: "flex",
              flexDirection: "column",
              gap: 9,
              margin: "0 0 18px",
              padding: 0,
              textAlign: "left",
            }}
          >
            <Step n={1}>
              Tap <ShareGlyph /> <strong>Share</strong> in Safari.
            </Step>

            <Step n={2}>
              Select <PlusSquareGlyph />{" "}
              <strong>Add to Home Screen.</strong>
            </Step>

            <Step n={3}>
              Tap <strong>Add</strong> to finish.
            </Step>
          </ol>
        ) : canInstall ? (
          <button
            type="button"
            onClick={handleInstall}
            style={{
              width: "100%",
              minHeight: 52,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 9,
              border: "none",
              borderRadius: 15,
              color: "#071009",
              background: "#BFFFC6",
              fontSize: 15,
              fontWeight: 800,
              fontFamily: "inherit",
              cursor: "pointer",
              boxShadow: "0 8px 25px rgba(191,255,198,0.14)",
            }}
          >
            <Download size={19} />
            Install Vorqexa
          </button>
        ) : (
          <ol
            style={{
              listStyle: "none",
              display: "flex",
              flexDirection: "column",
              gap: 9,
              margin: "0 0 18px",
              padding: 0,
              textAlign: "left",
            }}
          >
            <Step n={1}>
              Open your browser's <strong>menu.</strong>
            </Step>

            <Step n={2}>
              Select <strong>Install app</strong> or{" "}
              <strong>Add to Home Screen.</strong>
            </Step>
          </ol>
        )}

        <button
          type="button"
          onClick={close}
          style={{
            marginTop: 13,
            padding: "9px 18px",
            border: "none",
            borderRadius: 12,
            background: "transparent",
            color: "rgba(255,255,255,0.55)",
            fontFamily: "inherit",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Maybe later
        </button>
      </div>
    </div>
  );
};

export default InstallAppPrompt;