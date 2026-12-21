import { act } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LegacyPredictionRedirect } from "@/components/legacyPredictionRedirect";
import { useNav } from "./useNav";

vi.mock("@/utils/perpSymbolStorage", () => ({
  getPerpSymbol: () => "PERP_ETH_USDC",
}));

let root: ReturnType<typeof createRoot>;
let router: ReturnType<typeof createMemoryRouter>;
let container: HTMLDivElement;
let navigate: ReturnType<typeof useNav>["onRouteChange"];

function Host() {
  navigate = useNav().onRouteChange;
  return null;
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  router.dispose();
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function mount(path = "/broker/markets?lang=zh&ref=demo#account") {
  router = createMemoryRouter(
    [
      { path: "/prediction/:symbol?", element: <LegacyPredictionRedirect /> },
      { path: "*", element: <Host /> },
    ],
    { basename: "/broker", initialEntries: ["/broker/start", path] },
  );
  await act(async () => root.render(<RouterProvider router={router} />));
}

it.each([
  [
    "/prediction/BTC%2F5M%25",
    "/broker/predict/BTC%2F5M%25?lang=zh&ref=demo#account",
  ],
  ["/prediction?lang=ja#orders", "/broker/predict?lang=ja#orders"],
  [
    "/prediction#orders?details",
    "/broker/predict?lang=zh&ref=demo#orders?details",
  ],
  ["/prediction?#", "/broker/predict"],
  ["/", "/broker/perp/PERP_ETH_USDC?lang=zh&ref=demo#account"],
  ["/portfolio/feeTier?tab=fees#tier", "/broker/portfolio/fee?tab=fees#tier"],
  ["/portfolio/apiKey", "/broker/portfolio/api-key?lang=zh&ref=demo#account"],
])(
  "adapts %s while preserving the deployment basename",
  async (href, expected) => {
    await mount();
    await act(async () => navigate({ href, name: "test", replace: true }));
    const { pathname, search, hash } = router.state.location;
    expect(`${pathname}${search}${hash}`).toBe(expected);
    expect(router.state.historyAction).toBe("REPLACE");
  },
);

it.each(["/prediction", "/prediction/BTC%2F5M%25"])(
  "replaces a direct legacy entry without adding a history step: %s",
  async (path) => {
    await mount(`/broker${path}?lang=zh#orders`);
    const { pathname, search, hash } = router.state.location;
    expect(`${pathname}${search}${hash}`).toBe(
      `/broker${path.replace("/prediction", "/predict")}?lang=zh#orders`,
    );
    expect(router.state.historyAction).toBe("REPLACE");
    await act(async () => router.navigate(-1));
    expect(router.state.location.pathname).toBe("/broker/start");
  },
);

it("keeps external destinations outside the router", async () => {
  await mount();
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  await act(async () =>
    navigate({
      href: "https://example.com/prediction?x=1#orders",
      name: "external",
      target: "_blank",
    }),
  );
  expect(open).toHaveBeenCalledWith(
    "https://example.com/prediction?x=1#orders",
    "_blank",
    "noopener,noreferrer",
  );
  expect(router.state.location.pathname).toBe("/broker/markets");
});

it.each([
  ["/announcement", "/broker/announcement"],
  ["/announcement?page=2", "/broker/announcement?page=2"],
  ["/announcement?category=listing", "/broker/announcement?category=listing"],
  [
    "/announcement/release%20notes?is_official=true#details",
    "/broker/announcement/release%20notes?is_official=true#details",
  ],
  [
    "/announcement/123?is_official=false",
    "/broker/announcement/123?is_official=false",
  ],
  ["/announcement#section?details", "/broker/announcement#section?details"],
])(
  "replaces announcement query/hash while retaining basename: %s",
  async (href, expected) => {
    await mount(
      "/broker/announcement?category=campaign&source=platform&page=5&is_official=true#old",
    );
    await act(async () =>
      navigate({
        href,
        name: "announcement",
        scope: "announcement",
        replace: true,
      }),
    );
    const { pathname, search, hash } = router.state.location;
    expect(`${pathname}${search}${hash}`).toBe(expected);
    expect(router.state.historyAction).toBe("REPLACE");
    await act(async () => router.navigate(-1));
    expect(router.state.location.pathname).toBe("/broker/start");
  },
);

it("keeps announcement external links outside the router", async () => {
  await mount();
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  await act(async () =>
    navigate({
      href: "https://example.com/article?is_official=true#details",
      name: "announcement",
      scope: "announcement",
      target: "_blank",
    }),
  );
  expect(open).toHaveBeenCalledWith(
    "https://example.com/article?is_official=true#details",
    "_blank",
    "noopener,noreferrer",
  );
  expect(router.state.location.pathname).toBe("/broker/markets");
});
