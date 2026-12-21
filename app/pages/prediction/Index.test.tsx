import { act } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SYMBOL, setPerpSymbol } from "@/utils/perpSymbolStorage";
import PredictionIndex from "./Index";

const feature = vi.hoisted(() => ({ enabled: false }));

vi.mock("@orderly.network/react-app", () => ({
  useFeatureEnabled: () => feature.enabled,
}));

vi.mock("@orderly.network/prediction", () => ({
  PredictionPage: ({ symbol }: { symbol?: string }) => (
    <div>Prediction: {symbol ?? "index"}</div>
  ),
}));

vi.mock("@/utils/seo", () => ({ getPageMeta: () => [] }));
vi.mock("@/utils/seo-tags", () => ({ renderSEOTags: () => null }));

describe("Prediction route access", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;
  let router: ReturnType<typeof createMemoryRouter>;

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    localStorage.clear();
    feature.enabled = false;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    router.dispose();
    container.remove();
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  async function visit(path: string) {
    router = createMemoryRouter(
      [
        { path: "/predict/:symbol?", element: <PredictionIndex /> },
        { path: "/perp/:symbol", element: <div>Perps</div> },
      ],
      { initialEntries: [path] },
    );
    await act(async () => root.render(<RouterProvider router={router} />));
  }

  it.each([
    ["/predict", DEFAULT_SYMBOL, ""],
    [
      "/predict/PERP_BTC5M2608271200_USDC?ref=broker&chain=42161",
      "PERP_BTC_USDC",
      "?ref=broker&chain=42161",
    ],
  ])(
    "redirects disabled %s to perps while preserving query parameters",
    async (path, storedSymbol, search) => {
      setPerpSymbol(storedSymbol);
      await visit(path);

      expect(router.state.location.pathname).toBe(`/perp/${storedSymbol}`);
      expect(router.state.location.search).toBe(search);
      expect(router.state.historyAction).toBe("REPLACE");
      expect(container.textContent).toBe("Perps");
    },
  );

  it.each([
    ["/predict", "index"],
    ["/predict/PERP_BTC5M2608271200_USDC", "PERP_BTC5M2608271200_USDC"],
  ])("renders enabled %s", async (path, symbol) => {
    feature.enabled = true;
    await visit(path);

    expect(router.state.location.pathname).toBe(path);
    expect(container.textContent).toBe(`Prediction: ${symbol}`);
  });
});
