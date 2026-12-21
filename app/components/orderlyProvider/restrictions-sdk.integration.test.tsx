import { act, useMemo, type ComponentProps } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocalStorageStore } from "@orderly.network/core";
import {
  OrderlyContext,
  useRestrictedInfo,
  useProductRegionRestricted,
} from "@orderly.network/hooks";
import { useIpRestriction } from "@/hooks/useIpRestriction";
import { CustomConfigStore } from "@/utils/orderly-environment";
import {
  getRestrictionConfig,
  getSdkRestrictedInfo,
} from "@/utils/restriction-config";

let root: ReturnType<typeof createRoot> | undefined;
let snapshot:
  | { ip: string; globalRestricted: boolean; predictionRestricted: boolean }
  | undefined;
const ip = "203.0.113.10";
const geo = { ip, region: "Canada", city: "Toronto" };
const fetchMock = vi.fn(async (url: string | URL | Request) => {
  const value = String(url);
  const data = value.endsWith("/v1/ip_info")
    ? geo
    : value.includes("product_restricted_areas")
      ? { countries: { rows: [{ name: "Canada" }] }, cities: { rows: [] } }
      : { invalid_web_country: "Canada", invalid_web_city: "" };
  return new Response(JSON.stringify({ success: true, data }), { status: 200 });
});

function SdkProbe({
  policy,
}: {
  policy: ReturnType<typeof getSdkRestrictedInfo>;
}) {
  const restricted = useRestrictedInfo(policy);
  const predictionRestricted = useProductRegionRestricted({
    platformAreasUrl: "/v1/product_restricted_areas?product_type=BINARY",
    enableDefault: policy.predictionRegionRestriction?.enableDefault,
    customRegions: policy.predictionRegionRestriction?.customRestrictedRegions,
  });
  snapshot = {
    ip: restricted.ip,
    globalRestricted: restricted.restrictedOpen,
    predictionRestricted,
  };
  return null;
}

function Host() {
  const config = getRestrictionConfig();
  const store = useMemo(
    () =>
      new CustomConfigStore({
        brokerId: "demo",
        env: "staging",
        networkId: "testnet",
      }),
    [],
  );
  const whitelist = useIpRestriction(store.get<string>("apiBaseUrl"), config);
  const context = useMemo<
    ComponentProps<typeof OrderlyContext.Provider>["value"]
  >(
    () => ({
      configStore: store,
      keyStore: new LocalStorageStore("testnet"),
      networkId: "testnet",
      walletAdapters: [],
    }),
    [store],
  );
  if (whitelist.isLoading) return null;
  return (
    <OrderlyContext.Provider value={context}>
      <SdkProbe
        policy={getSdkRestrictedInfo(
          config,
          whitelist.isWhitelisted,
          whitelist.isPredictionWhitelisted,
        )}
      />
    </OrderlyContext.Provider>
  );
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  localStorage.clear();
  snapshot = undefined;
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  delete window.__RUNTIME_CONFIG__;
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("Installed SDK restriction hooks with template exemptions", () => {
  it.each([
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ])(
    "enforces independent whitelist outcomes through real SDK hooks: %s/%s",
    async (site, prediction) => {
      window.__RUNTIME_CONFIG__ = {
        VITE_RESTRICTION_CONFIG: JSON.stringify({
          enableDefault: true,
          customRestrictedIps: [ip],
          customRestrictedRegions: ["Canada"],
          whitelistedIps: site ? ["203.0.113.0/24"] : ["198.51.100.0/24"],
          predictionRegionRestriction: {
            enableDefault: true,
            customRestrictedRegions: ["Canada"],
            whitelistedIps: prediction ? [ip] : ["198.51.100.10"],
          },
        }),
      };
      root = createRoot(document.createElement("div"));
      await act(async () => root?.render(<Host />));
      await vi.waitFor(async () => {
        await act(async () => {});
        expect(snapshot?.ip).toBe(ip);
        expect(snapshot?.globalRestricted).toBe(!site);
        expect(snapshot?.predictionRestricted).toBe(!prediction);
      });
    },
  );

  it.each([
    ["platform", false],
    ["platform", true],
    ["blacklist", false],
    ["blacklist", true],
  ] as const)(
    "applies whitelist exemptions to actual SDK %s restrictions: %s",
    async (mode, exempt) => {
      window.__RUNTIME_CONFIG__ = {
        VITE_RESTRICTION_CONFIG: JSON.stringify({
          enableDefault: mode === "platform",
          customRestrictedIps: mode === "blacklist" ? [ip] : [],
          whitelistedIps: exempt ? [ip] : [],
          predictionRegionRestriction: {
            enableDefault: true,
            whitelistedIps: exempt ? ["203.0.113.0/24"] : [],
          },
        }),
      };
      root = createRoot(document.createElement("div"));
      await act(async () => root?.render(<Host />));
      await vi.waitFor(async () => {
        await act(async () => {});
        expect(snapshot?.ip).toBe(ip);
        expect(snapshot?.globalRestricted).toBe(!exempt);
        expect(snapshot?.predictionRestricted).toBe(!exempt);
      });
    },
  );
});
