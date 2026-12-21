import { act } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useNav } from "@/hooks/useNav";
import AnnouncementIndex from "./Index";
import AnnouncementLayout from "./Layout";

const appearance = vi.hoisted(() => ({ mobile: false }));
const article = vi.hoisted(() => vi.fn());
vi.mock("@orderly.network/ui-notification", () => ({
  AnnouncementCenterPage: (props: { slug?: string }) => {
    article(props);
    return <div>{props.slug ?? "list"}</div>;
  },
}));
vi.mock("@orderly.network/i18n", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));
vi.mock("@orderly.network/ui-scaffold", () => ({
  Scaffold: ({
    children,
    topBar,
  }: {
    children: React.ReactNode;
    topBar?: React.ReactNode;
  }) => (
    <>
      {topBar}
      {children}
    </>
  ),
}));
vi.mock("@/utils/config", () => ({
  useOrderlyConfig: () => ({
    scaffold: { mainNavProps: {}, footerProps: {}, bottomNavProps: {} },
  }),
}));
vi.mock("@/utils/seo", () => ({ getPageMeta: () => [] }));
vi.mock("@/utils/seo-tags", () => ({ renderSEOTags: () => null }));

vi.mock("@orderly.network/react-app", () => ({
  useAppContext: () => useNav(),
}));
vi.mock("@/utils/perpSymbolStorage", () => ({
  getPerpSymbol: () => "PERP_ETH_USDC",
}));
vi.mock("@orderly.network/ui", () => ({
  Flex: ({
    children,
    className,
    role,
    ...props
  }: {
    children: React.ReactNode;
    className?: string;
    role?: string;
    "aria-label"?: string;
  }) => (
    <div className={className} role={role} aria-label={props["aria-label"]}>
      {children}
    </div>
  ),
  Text: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
  ChevronLeftIcon: ({ className }: { className?: string }) => (
    <svg data-testid="back-arrow" className={className} />
  ),
  useScreen: () => ({ isMobile: appearance.mobile }),
}));

let root: ReturnType<typeof createRoot>;
let router: ReturnType<typeof createMemoryRouter>;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  appearance.mobile = false;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  router.dispose();
  container.remove();
  document.documentElement.removeAttribute("dir");
  vi.unstubAllGlobals();
});

it.each([undefined, "123", "release-notes", "中文公告"])(
  "passes slug %s without overriding source",
  async (slug) => {
    const path = slug
      ? `/announcement/${encodeURIComponent(slug)}`
      : "/announcement";
    router = createMemoryRouter(
      [
        {
          path: "/announcement",
          element: <AnnouncementLayout />,
          children: [
            { index: true, element: <AnnouncementIndex /> },
            { path: ":slug", element: <AnnouncementIndex /> },
          ],
        },
      ],
      {
        basename: "/broker",
        initialEntries: [`/broker${path}?is_official=true#details`],
      },
    );
    await act(async () => root.render(<RouterProvider router={router} />));
    expect(container.textContent).toBe(slug ?? "list");
    expect(article).toHaveBeenLastCalledWith({ slug });
    expect(router.state.location.search).toBe("?is_official=true");
    expect(router.state.location.hash).toBe("#details");
  },
);

async function visitMobile(path: string, direction = "ltr") {
  appearance.mobile = true;
  document.documentElement.dir = direction;
  router = createMemoryRouter(
    [
      {
        path: "/announcement",
        element: <AnnouncementLayout />,
        children: [
          { index: true, element: <AnnouncementIndex /> },
          { path: ":slug", element: <AnnouncementIndex /> },
        ],
      },
      { path: "/perp/:symbol", element: <div>Trading</div> },
    ],
    { basename: "/broker", initialEntries: [`/broker${path}`] },
  );
  await act(async () => root.render(<RouterProvider router={router} />));
}

it.each(["ltr", "rtl"])(
  "renders the mobile return bar with %s direction",
  async (direction) => {
    await visitMobile("/announcement/123", direction);
    const button = container.querySelector("button")!;
    expect(button.hasAttribute("aria-label")).toBe(false);
    expect(button.hasAttribute("title")).toBe(false);
    expect(button.className).toContain("oui-start-4");
    expect(
      container.querySelector("svg")!.classList.contains("rtl:oui-rotate-180"),
    ).toBe(true);
    expect(container.querySelector("svg")!.style.transform).toBe("");
  },
);

it.each(["123", "release-notes"])(
  "returns detail %s to list and preserves repeated context parameters",
  async (slug) => {
    await visitMobile(
      `/announcement/${slug}?brokerId=demo&networkId=testnet&category=listing&source=official&page=2&is_official=true&feature=one&feature=two#old`,
    );
    await act(async () => container.querySelector("button")!.click());
    expect(router.state.location.pathname).toBe("/broker/announcement");
    expect(router.state.location.search).toBe(
      "?brokerId=demo&networkId=testnet&category=listing&source=official&page=2&feature=one&feature=two",
    );
    expect(router.state.location.hash).toBe("");
  },
);

it("returns list to trading and clears announcement filters while retaining context", async () => {
  await visitMobile(
    "/announcement?brokerId=demo&networkId=testnet&category=listing&source=community&page=2&is_official=false&feature=one&feature=two#old",
  );
  expect(container.querySelector("button")!.hasAttribute("aria-label")).toBe(
    false,
  );
  expect(container.querySelector("button")!.hasAttribute("title")).toBe(false);
  await act(async () => container.querySelector("button")!.click());
  expect(router.state.location.pathname).toBe("/broker/perp/PERP_ETH_USDC");
  expect(router.state.location.search).toBe(
    "?brokerId=demo&networkId=testnet&feature=one&feature=two",
  );
  expect(router.state.location.hash).toBe("");
});

it("clears inherited URL suffixes when returning without context", async () => {
  await visitMobile("/announcement/123?is_official=true#old");
  await act(async () => container.querySelector("button")!.click());
  expect(router.state.location.pathname).toBe("/broker/announcement");
  expect(router.state.location.search).toBe("");
  expect(router.state.location.hash).toBe("");
});
