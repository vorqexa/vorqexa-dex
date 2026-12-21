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
      style={{
        zoom: "1.2",
      }}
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
        className="oui-w-[276px] oui-bg-base-8"
        closeable
        closeableSize={24}
        closeOpacity={0.54}
      >
        <div className="oui-relative oui-flex oui-h-full oui-flex-col oui-gap-3">
          <div className="oui-mt-[6px] oui-flex oui-h-[44px] oui-items-center">
            {getRuntimeConfigBoolean("VITE_HAS_PRIMARY_LOGO") ? (
              <img
                src={withBasePath("/logo.webp")}
                alt="logo"
                className="oui-h-[32px]"
              />
            ) : (
              <h1 className="oui-text-base-contrast-80 oui-font-bold">
                {getRuntimeConfig("VITE_ORDERLY_BROKER_NAME")}
              </h1>
            )}
          </div>

          <div className="oui-flex oui-h-[calc(100vh-120px)] oui-flex-col oui-items-start oui-overflow-y-auto">
            {Array.isArray(props?.menus) && props.menus.length > 0 && (
              <>
                {props.menus?.map((item) => (
                  <NavItem
                    item={item}
                    key={`item-${item.name}`}
                    onLinkClick={hide}
                  />
                ))}
              </>
            )}

            {!isStandalone() && (
              <button
                type="button"
                onClick={() => {
                  hide();
                  openInstallSheet();
                }}
                className="oui-flex oui-w-full oui-items-center oui-gap-3 oui-px-3 oui-py-4 hover:oui-bg-base-7 oui-bg-transparent oui-border-none"
              >
                <span
                  aria-hidden="true"
                  className="oui-flex oui-shrink-0 oui-items-center oui-justify-center oui-text-base-contrast-80"
                >
                  <Download size={20} />
                </span>
                <div className="oui-text-base oui-font-semibold oui-text-base-contrast-80">
                  Download App
                </div>
              </button>
            )}

            {Array.isArray(props?.externalLinks) &&
              props.externalLinks.length > 0 && (
                <div className="oui-w-full oui-mt-3 oui-border-t oui-border-line-12 oui-pt-4">
                  <div
                    className="oui-px-3 oui-pb-2 oui-font-semibold oui-uppercase oui-text-base-contrast-36"
                    style={{ fontSize: 11, letterSpacing: "0.08em" }}
                  >
                    Community
                  </div>
                  <div className="oui-flex oui-w-full oui-flex-col oui-gap-1">
                    {props.externalLinks?.map((item) => (
                      <ExternalNavItem
                        item={item}
                        key={`external-${item.name}`}
                      />
                    ))}
                  </div>
                </div>
              )}
          </div>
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
      <button
        type="button"
        onClick={onLinkClick}
        className="oui-flex oui-items-center oui-gap-3 oui-px-3 oui-py-4 oui-w-full hover:oui-bg-base-7 oui-bg-transparent oui-border-none"
      >
        {customRender({ name, href })}
      </button>
    );
  }

  const content = (
    <>
      {icon && (
        <span
          aria-hidden="true"
          className="oui-flex oui-shrink-0 oui-items-center oui-justify-center oui-text-base-contrast-80"
        >
          {icon}
        </span>
      )}
      <div className="oui-text-base oui-font-semibold oui-text-base-contrast-80">
        {name}
      </div>
      {trailing}
    </>
  );

  if (target) {
    return (
      <a
        href={href}
        target={target}
        rel={target === "_blank" ? "noopener noreferrer" : undefined}
        onClick={onLinkClick}
        className="oui-flex oui-items-center oui-gap-3 oui-px-3 oui-py-4 oui-w-full hover:oui-bg-base-7 oui-no-underline"
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      to={href}
      onClick={onLinkClick}
      className="oui-flex oui-items-center oui-gap-3 oui-px-3 oui-py-4 oui-w-full hover:oui-bg-base-7 oui-no-underline"
    >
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
  if (/(^|[^a-z])x\.com|twitter\.com|(^|\s)x(\s|$)|twitter/.test(text))
    return "x";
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

const PLATFORM_STYLE: Record<Platform, { color: string; background: string }> =
  {
    x: { color: "#ffffff", background: "rgba(255,255,255,0.10)" },
    telegram: { color: "#2AABEE", background: "rgba(42,171,238,0.14)" },
    github: { color: "#ffffff", background: "rgba(255,255,255,0.10)" },
    other: { color: "#9aa0a6", background: "rgba(255,255,255,0.08)" },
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
      className="oui-flex oui-w-full oui-items-center oui-gap-3 oui-rounded-lg oui-px-3 oui-py-2 hover:oui-bg-base-7 oui-no-underline"
    >
      <span
        aria-hidden="true"
        className="oui-flex oui-shrink-0 oui-items-center oui-justify-center"
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          color: style.color,
          background: style.background,
        }}
      >
        <PlatformIcon platform={platform} />
      </span>
      <span
        className="oui-min-w-0 oui-flex-1 oui-truncate oui-font-semibold oui-text-base-contrast-80"
        style={{ fontSize: 13, lineHeight: "18px" }}
      >
        {item.name}
      </span>
    </a>
  );
};

export default LeftNavUI;
