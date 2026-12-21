import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RestrictedInfoOptions } from "@orderly.network/hooks";
import OrderlyProvider from "./index";

const capture = vi.hoisted(() => ({ provider: vi.fn() }));
vi.mock("@orderly.network/react-app", () => ({
  OrderlyAppProvider: (props: {
    children: ReactNode;
    restrictedInfo?: RestrictedInfoOptions;
  }) => {
    capture.provider(props);
    return props.children;
  },
}));
vi.mock("@/utils/config", () => ({
  useOrderlyConfig: () => ({
    orderlyAppProvider: { features: { prediction: true }, appIcons: {} },
  }),
}));
vi.mock("@/hooks/useNav", () => ({
  useNav: () => ({ onRouteChange: vi.fn() }),
}));
vi.mock("@/plugins/loader", () => ({ getDexPlugins: () => [] }));
vi.mock("@/utils/theme-config", () => ({
  resolveDexThemeConfig: () => ({ themes: [] }),
}));
vi.mock("@/utils/orderly-environment", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/utils/orderly-environment")>()),
  CustomConfigStore: class {
    get() {
      return "https://testnet-api.orderly.org";
    }
  },
}));
vi.mock("@/components/DemoGraduationChecker", () => ({
  DemoGraduationChecker: () => null,
}));
vi.mock("./ServiceDisclaimerDialog", () => ({ default: () => null }));
vi.mock("./orderlyLocaleProvider", () => ({
  OrderlyLocaleProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("./walletConnector", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));

let root: ReturnType<typeof createRoot> | undefined;
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  delete window.__RUNTIME_CONFIG__;
  vi.unstubAllGlobals();
});

describe("Orderly Provider Prediction policy", () => {
  it.each([
    undefined,
    { enableDefault: false, customRestrictedRegions: ["Canada"] },
  ])(
    "passes the independent policy alongside global restrictions: %j",
    async (policy) => {
      vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
      window.__RUNTIME_CONFIG__ = {
        VITE_DEPLOYMENT_ENV: "staging",
        VITE_RESTRICTION_CONFIG: JSON.stringify({
          customRestrictedRegions: ["France", "Germany"],
          ...(policy ? { predictionRegionRestriction: policy } : {}),
        }),
      };
      root = createRoot(document.createElement("div"));
      await act(async () =>
        root?.render(
          <OrderlyProvider>
            <span>content</span>
          </OrderlyProvider>,
        ),
      );
      expect(capture.provider).toHaveBeenCalled();
      const props = capture.provider.mock.lastCall?.[0];
      expect(props.restrictedInfo).toEqual({
        enableDefault: false,
        customRestrictedIps: [],
        customUnblockRegions: [],
        customRestrictedRegions: ["France", "Germany"],
        predictionRegionRestriction: policy ?? {
          enableDefault: false,
          customRestrictedRegions: [],
        },
      });
      expect(props.features.prediction).toBe(true);
    },
  );

  it.each([
    ["203.0.113.10", "198.51.100.0/24", true, false],
    ["198.51.100.0/24", "203.0.113.0/24", false, true],
    ["203.0.113.10", "203.0.113.0/24", true, true],
    ["198.51.100.10", "198.51.100.0/24", false, false],
  ])(
    "applies each whitelist to its own SDK restriction policy",
    async (siteWide, prediction, exemptSite, exemptPrediction) => {
      vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
      const policy = {
        enableDefault: true,
        customRestrictedRegions: ["Canada"],
      };
      window.__RUNTIME_CONFIG__ = {
        VITE_DEPLOYMENT_ENV: "staging",
        VITE_RESTRICTION_CONFIG: JSON.stringify({
          customRestrictedRegions: ["France", "Germany"],
          whitelistedIps: [siteWide],
          predictionRegionRestriction: {
            ...policy,
            whitelistedIps: [prediction],
          },
        }),
      };
      let resolve!: (value: unknown) => void;
      const fetchMock = vi.fn(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      );
      vi.stubGlobal("fetch", fetchMock);
      root = createRoot(document.createElement("div"));
      await act(async () =>
        root?.render(
          <OrderlyProvider>
            <span>content</span>
          </OrderlyProvider>,
        ),
      );
      expect(capture.provider).not.toHaveBeenCalled();
      await act(async () => {
        resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: { ip: "203.0.113.10", region: "France" },
          }),
        });
      });
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(capture.provider.mock.lastCall?.[0].restrictedInfo).toEqual({
        enableDefault: false,
        customRestrictedIps: [],
        customUnblockRegions: [],
        customRestrictedRegions: exemptSite ? [] : ["France", "Germany"],
        predictionRegionRestriction: exemptPrediction
          ? { enableDefault: false, customRestrictedRegions: [] }
          : policy,
      });
    },
  );

  it("retains SDK restrictions when the whitelist lookup fails", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network unavailable")),
    );
    const policy = {
      enableDefault: false,
      customRestrictedRegions: ["Canada"],
    };
    window.__RUNTIME_CONFIG__ = {
      VITE_RESTRICTION_CONFIG: JSON.stringify({
        customRestrictedRegions: ["France"],
        whitelistedIps: ["203.0.113.10"],
        predictionRegionRestriction: {
          ...policy,
          whitelistedIps: ["203.0.113.10"],
        },
      }),
    };
    root = createRoot(document.createElement("div"));
    await act(async () =>
      root?.render(
        <OrderlyProvider>
          <span>content</span>
        </OrderlyProvider>,
      ),
    );
    expect(capture.provider.mock.lastCall?.[0].restrictedInfo).toEqual({
      enableDefault: false,
      customRestrictedIps: [],
      customUnblockRegions: [],
      customRestrictedRegions: ["France"],
      predictionRegionRestriction: policy,
    });
    vi.restoreAllMocks();
  });

  it("passes unified SDK fields and strips template-only whitelist fields", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    window.__RUNTIME_CONFIG__ = {
      VITE_RESTRICTION_CONFIG: JSON.stringify({
        enableDefault: true,
        customRestrictedIps: ["192.0.2.1"],
        customRestrictedRegions: ["France"],
        customUnblockRegions: ["France"],
        predictionRegionRestriction: {
          enableDefault: true,
          customRestrictedRegions: ["Canada"],
        },
      }),
      VITE_RESTRICTED_REGIONS: "old-region",
    };
    root = createRoot(document.createElement("div"));
    await act(async () =>
      root?.render(
        <OrderlyProvider>
          <span>content</span>
        </OrderlyProvider>,
      ),
    );
    expect(capture.provider.mock.lastCall?.[0].restrictedInfo).toEqual({
      enableDefault: true,
      customRestrictedIps: ["192.0.2.1"],
      customRestrictedRegions: ["France"],
      customUnblockRegions: ["France"],
      predictionRegionRestriction: {
        enableDefault: true,
        customRestrictedRegions: ["Canada"],
      },
    });
  });
});
