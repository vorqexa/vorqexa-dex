import { FC, useCallback } from "react";
import { Link } from "react-router-dom";
import { Download, Globe, Send } from "lucide-react";
import {
  Sheet,
  SheetContent,
  modal,
  useModal,
  VectorIcon,
} from "@orderly.network/ui";
import { LeftNavProps, LeftNavItem } from "@orderly.network/ui-scaffold";
import { withBasePath } from "@/utils/base-path";
import { isStandalone, openInstallSheet } from "@/utils/pwa-install";
import {
  getRuntimeConfig,
  getRuntimeConfigBoolean,
} from "@/utils/runtime-config";

type LeftNavUIProps = LeftNavProps & {
  className?: string;
  logo?: {
    src: string;
    alt: string;
  };
  externalLinks?: Array<{
    name: string;
    href: string;
    target?: string;
  }>;
};

const LeftNavUI: FC<LeftNavUIProps> = (props) => {
  const showModal = useCallback(() => {
    modal.show(LeftNavSheet, {
      ...props,
    });
  }, [props]);

  return (
    <button
      onClick={showModal}
      className={props?.className}
      aria-label="Open navigation menu"
      style={{ zoom: "1.2" }}
    >
      <VectorIcon />
    </button>
  );
};

const LeftNavSheet = modal.create<LeftNavUIProps>((props) => {
  const { visible, hide, onOpenChange } = useModal();

  return (
    <Sheet open={visible} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="oui-w-[276px] oui-bg-base-8 oui-border-r oui-border-line-12"
        closeable
        closeableSize={24}
        closeOpacity={0.54}
      >
        <div className="oui-flex oui-h-full oui-flex-col">
          <header className="oui-flex oui-min-h-[76px] oui-items-center oui-border-b oui-border-line-12 oui-px-4 oui-py-4">
            {getRuntimeConfigBoolean("VITE_HAS_PRIMARY_LOGO") ? (
              <img
                src={withBasePath("/logo.webp")}
                alt="Vorqexa DEX"
                className="oui-h-[32px] oui-max-w-[190px] oui-object-contain oui-object-left"
              />
            ) : (
              <div className="oui-flex oui-flex-col oui-gap-1">
                <h1 className="oui-text-base oui-font-bold oui-text-base-contrast-80">
                  {getRuntimeConfig("VITE_ORDERLY_BROKER_NAME") || "Vorqexa DEX"}
                </h1>
                <span className="oui-text-xs oui-text-base-contrast-54">
                  Navigation
                </span>
              </div>
            )}
          </header>

          <div className="oui-flex-1 oui-overflow-y-auto oui-px-3 oui-py-4">
            {Array.isArray(props?.menus) && props.menus.length > 0 && (
              <nav
                aria-label="Main navigation"
                className="oui-flex oui-flex-col oui-gap-1"
              >
                {props.menus.map((item) => (
                  <NavItem
                    item={item}
                    key={`item-${item.name}`}
                    onLinkClick={hide}
                  />
                ))}
              </nav>
            )}

            {!isStandalone() && (
              <div className="oui-mt-4 oui-border-t oui-border-line-12 oui-pt-4">
                <button
                  type="button"
                  onClick={() => {
                    hide();
                    openInstallSheet();
                  }}
                  className="oui-flex oui-w-full oui-items-center oui-gap-3 oui-rounded-xl oui-border oui-border-line-12 oui-bg-base-7 oui-px-3 oui-py-3 oui-text-left oui-transition-colors hover:oui-bg-base-6"
                >
                  <span
                    aria-hidden="true"
                    className="oui-flex oui-h-9 oui-w-9 oui-shrink-0 oui-items-center oui-justify-center oui-rounded-xl"
                    style={{
                      color: "#BFFFC6",
                      background: "rgba(191, 255, 198, 0.10)",
                      border: "1px solid rgba(191, 255, 198, 0.14)",
                    }}
                  >
                    <Download size={18} />
                  </span>
                  <span className="oui-flex oui-min-w-0 oui-flex-col oui-gap-0.5">
                    <span className="oui-text-sm oui-font-semibold oui-text-base-contrast-80">
                      Download App
                    </span>
                    <span className="oui-text-xs oui-text-base-contrast-54">
                      Install for quicker access
                    </span>
                  </span>
                </button>
              </div>
            )}

            {Array.isArray(props?.externalLinks) &&
              props.externalLinks.length > 0 && (
                <section className="oui-mt-5 oui-border-t oui-border-line-12 oui-pt-4">
                  <h2 className="oui-px-3 oui-pb-2 oui-text-[11px] oui-font-bold oui-uppercase oui-tracking-[0.12em] oui-text-base-contrast-36">
                    Community
                  </h2>
                  <div className="oui-flex oui-flex-col oui-gap-1">
                    {props.externalLinks.map((item) => (
                      <ExternalNavItem
                        item={item}
                        key={`external-${item.name}`}
                      />
                    ))}
                  </div>
                </section>
              )}
          </div>

          <footer className="oui-border-t oui-border-line-12 oui-px-4 oui-py-3">
            <span className="oui-text-[10px] oui-font-semibold oui-uppercase oui-tracking-[0.14em] oui-text-base-contrast-36">
              Vorqexa DEX
            </span>
          </footer>
        </div>
      </SheetContent>
    </Sheet>
  );
});

type NavItemProps = {
  item: LeftNavItem;
  onLinkClick?: () => void;
};

const NavItem: FC<NavItemProps> = ({ item, onLinkClick }) => {
  const { href, name, icon, trailing, customRender, target } = item;

  if (customRender) {
    return (
      <div
        className="oui-w-full oui-rounded-xl oui-transition-colors hover:oui-bg-base-7"
        onClick={onLinkClick}
      >
        {customRender({ name, href })}
      </div>
    );
  }

  const content = (
    <>
      {icon && (
        <span
          aria-hidden="true"
          className="oui-flex oui-h-9 oui-w-9 oui-shrink-0 oui-items-center oui-justify-center oui-rounded-xl"
          style={{
            color: "#BFFFC6",
            background: "rgba(191, 255, 198, 0.08)",
            border: "1px solid rgba(191, 255, 198, 0.10)",
          }}
        >
          {icon}
        </span>
      )}

      <span className="oui-min-w-0 oui-flex-1 oui-text-sm oui-font-semibold oui-text-base-contrast-80">
        {name}
      </span>

      {trailing}
    </>
  );

  const itemClassName =
    "oui-flex oui-min-h-[52px] oui-w-full oui-items-center oui-gap-3 oui-rounded-xl oui-px-3 oui-py-2 oui-no-underline oui-transition-colors hover:oui-bg-base-7";

  if (target) {
    return (
      <a
        href={href}
        target={target}
        rel={target === "_blank" ? "noopener noreferrer" : undefined}
        onClick={onLinkClick}
        className={itemClassName}
      >
        {content}
      </a>
    );
  }

  return (
    <Link to={href} onClick={onLinkClick} className={itemClassName}>
      {content}
    </Link>
  );
};

type ExternalNavItemProps = {
  item: {
    name: string;
    href: string;
    target?: string;
  };
};

type Platform = "x" | "telegram" | "github" | "other";

const detectPlatform = (name: string, href: string): Platform => {
  const text = `${name} ${href}`.toLowerCase();

  if (/(^|[^a-z])x\.com|twitter\.com|(^|\s)x(\s|$)|twitter/.test(text)) {
    return "x";
  }

  if (/t\.me|telegram/.test(text)) return "telegram";
  if (/github\.com|github/.test(text)) return "github";

  return "other";
};

const XLogo: FC<{ size?: number }> = ({ size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);

const GitHubLogo: FC<{ size?: number }> = ({ size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const PLATFORM_STYLE: Record<
  Platform,
  { color: string; background: string }
> = {
  x: { color: "#ffffff", background: "rgba(255,255,255,0.10)" },
  telegram: { color: "#2AABEE", background: "rgba(42,171,238,0.14)" },
  github: { color: "#ffffff", background: "rgba(255,255,255,0.10)" },
  other: { color: "#BFFFC6", background: "rgba(191,255,198,0.08)" },
};

const PlatformIcon: FC<{ platform: Platform }> = ({ platform }) => {
  switch (platform) {
    case "x":
      return <XLogo />;
    case "telegram":
      return <Send size={16} strokeWidth={2} />;
    case "github":
      return <GitHubLogo />;
    default:
      return <Globe size={16} strokeWidth={2} />;
  }
};

const ExternalNavItem: FC<ExternalNavItemProps> = ({ item }) => {
  const platform = detectPlatform(item.name, item.href);
  const style = PLATFORM_STYLE[platform];

  return (
    <a
      href={item.href}
      target={item.target || "_blank"}
      rel="noopener noreferrer"
      className="oui-flex oui-w-full oui-items-center oui-gap-3 oui-rounded-xl oui-px-3 oui-py-2 oui-no-underline oui-transition-colors hover:oui-bg-base-7"
    >
      <span
        aria-hidden="true"
        className="oui-flex oui-h-9 oui-w-9 oui-shrink-0 oui-items-center oui-justify-center oui-rounded-xl"
        style={{
          color: style.color,
          background: style.background,
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <PlatformIcon platform={platform} />
      </span>

      <span className="oui-min-w-0 oui-flex-1 oui-truncate oui-text-sm oui-font-semibold oui-text-base-contrast-80">
        {item.name}
      </span>
    </a>
  );
};

export default LeftNavUI;