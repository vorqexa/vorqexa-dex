import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RestrictionConfigSchema,
  getRestrictionConfig,
  getSdkRestrictedInfo,
} from "./restriction-config";

const key = "VITE_RESTRICTION_CONFIG";
const empty = () => RestrictionConfigSchema.parse({});
const config = () =>
  RestrictionConfigSchema.parse({
    enableDefault: true,
    customRestrictedIps: ["192.0.2.1"],
    customRestrictedRegions: ["France"],
    customUnblockRegions: ["France"],
    whitelistedIps: ["203.0.113.0/24"],
    predictionRegionRestriction: {
      enableDefault: true,
      customRestrictedRegions: ["Canada"],
      whitelistedIps: ["2001:db8::/32"],
    },
  });

beforeEach(() => {
  for (const name of [
    key,
    "VITE_REGION_RESTRICTIONS",
    "VITE_RESTRICTED_REGIONS",
    "VITE_WHITELISTED_IPS",
    "VITE_PREDICTION_REGION_RESTRICTION",
    "VITE_PREDICTION_WHITELISTED_IPS",
  ])
    vi.stubEnv(name, undefined);
  window.__RUNTIME_CONFIG__ = {};
});
afterEach(() => {
  delete window.__RUNTIME_CONFIG__;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("SDK-aligned region restriction configuration", () => {
  it("defaults both platform lists off and all arrays empty", () => {
    expect(getRestrictionConfig()).toEqual(empty());
  });

  it("normalizes all lists and preserves SDK options", () => {
    window.__RUNTIME_CONFIG__ = {
      [key]: JSON.stringify({
        ...config(),
        customRestrictedRegions: [" France ", "", "France"],
      }),
    };
    expect(getRestrictionConfig()).toEqual(config());
  });

  it("prefers unified JSON to legacy values within the runtime source", () => {
    window.__RUNTIME_CONFIG__ = {
      [key]: JSON.stringify(config()),
      VITE_RESTRICTED_REGIONS: "Japan",
      VITE_WHITELISTED_IPS: "192.0.2.10",
    };
    expect(getRestrictionConfig()).toEqual(config());
  });

  it.each(["{}", "null"])(
    "does not resurrect old settings after explicit reset: %s",
    (value) => {
      vi.stubEnv(key, JSON.stringify(config()));
      window.__RUNTIME_CONFIG__ = {
        [key]: value,
        VITE_RESTRICTED_REGIONS: "Japan",
        VITE_WHITELISTED_IPS: "192.0.2.1",
      };
      expect(getRestrictionConfig()).toEqual(empty());
    },
  );

  it("prioritizes runtime legacy configuration over build-time unified JSON", () => {
    vi.stubEnv(key, JSON.stringify(config()));
    window.__RUNTIME_CONFIG__ = { VITE_RESTRICTED_REGIONS: "Japan" };
    expect(getRestrictionConfig()).toEqual({
      ...config(),
      customRestrictedRegions: ["Japan"],
    });
  });

  it("keeps build-time JSON restrictions when a runtime legacy override only clears the whitelist", () => {
    const original = config();
    vi.stubEnv(key, JSON.stringify(original));
    window.__RUNTIME_CONFIG__ = { VITE_WHITELISTED_IPS: "" };
    expect(getRestrictionConfig()).toEqual({
      ...original,
      whitelistedIps: [],
    });
  });

  it("retains valid build-time JSON if a runtime JSON override is malformed", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv(key, JSON.stringify(config()));
    window.__RUNTIME_CONFIG__ = { [key]: "invalid" };
    expect(getRestrictionConfig()).toEqual(config());
    expect(warn).toHaveBeenCalledOnce();
  });

  it("prefers build-time unified JSON to build-time legacy configuration", () => {
    vi.stubEnv(key, JSON.stringify(config()));
    vi.stubEnv("VITE_RESTRICTED_REGIONS", "Japan");
    expect(getRestrictionConfig()).toEqual(config());
  });

  it("maps the original global variables and retains an explicit empty whitelist override", () => {
    vi.stubEnv("VITE_WHITELISTED_IPS", "192.0.2.1");
    window.__RUNTIME_CONFIG__ = {
      VITE_RESTRICTED_REGIONS: " France,France, Canada ",
      VITE_WHITELISTED_IPS: "",
    };
    expect(getRestrictionConfig()).toEqual(
      RestrictionConfigSchema.parse({
        customRestrictedRegions: ["France", "Canada"],
      }),
    );
  });

  it.each([
    "invalid",
    "[]",
    '{"enableDefault":"false"}',
    '{"whitelistedIps":[123]}',
    '{"predictionRegionRestriction":{"customRestrictedIps":[]}}',
    '{"content":"not JSON SDK content"}',
  ])("warns and retains legacy restrictions for invalid JSON: %s", (value) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    window.__RUNTIME_CONFIG__ = {
      [key]: value,
      VITE_RESTRICTED_REGIONS: "France",
    };
    expect(getRestrictionConfig().customRestrictedRegions).toEqual(["France"]);
    expect(warn).toHaveBeenCalledOnce();
  });

  it.each([
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ])(
    "applies independent exemptions and never forwards whitelist fields: %s/%s",
    (site, prediction) => {
      const original = config();
      const sdk = getSdkRestrictedInfo(original, site, prediction);
      expect(sdk).toEqual({
        enableDefault: !site,
        customRestrictedIps: site ? [] : ["192.0.2.1"],
        customRestrictedRegions: site ? [] : ["France"],
        customUnblockRegions: ["France"],
        predictionRegionRestriction: {
          enableDefault: !prediction,
          customRestrictedRegions: prediction ? [] : ["Canada"],
        },
      });
      expect(sdk).not.toHaveProperty("whitelistedIps");
      expect(sdk.predictionRegionRestriction).not.toHaveProperty(
        "whitelistedIps",
      );
      expect(original).toEqual(config());
    },
  );

  it.each(["runtime", "build"])(
    "ignores temporary variables in the %s source",
    (source) => {
      const temporary = {
        VITE_REGION_RESTRICTIONS: JSON.stringify(config()),
        VITE_PREDICTION_REGION_RESTRICTION:
          '{"enableDefault":true,"customRestrictedRegions":["Japan"]}',
        VITE_PREDICTION_WHITELISTED_IPS: "203.0.113.10",
      };
      if (source === "runtime") window.__RUNTIME_CONFIG__ = temporary;
      else
        for (const [name, value] of Object.entries(temporary))
          vi.stubEnv(name, value);
      expect(getRestrictionConfig()).toEqual(empty());
      window.__RUNTIME_CONFIG__ = {
        ...window.__RUNTIME_CONFIG__,
        VITE_RESTRICTED_REGIONS: "France",
      };
      expect(getRestrictionConfig()).toEqual(
        RestrictionConfigSchema.parse({ customRestrictedRegions: ["France"] }),
      );
    },
  );

  it("retains nested Prediction options when a historical global whitelist changes", () => {
    vi.stubEnv(key, JSON.stringify(config()));
    window.__RUNTIME_CONFIG__ = { VITE_WHITELISTED_IPS: "192.0.2.10" };
    expect(getRestrictionConfig()).toEqual({
      ...config(),
      whitelistedIps: ["192.0.2.10"],
    });
  });

  it("falls back to original build variables when build-time JSON is invalid", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv(key, "invalid");
    vi.stubEnv("VITE_RESTRICTED_REGIONS", "France");
    vi.stubEnv("VITE_WHITELISTED_IPS", "203.0.113.0/24");
    expect(getRestrictionConfig()).toEqual(
      RestrictionConfigSchema.parse({
        customRestrictedRegions: ["France"],
        whitelistedIps: ["203.0.113.0/24"],
      }),
    );
    expect(warn).toHaveBeenCalledOnce();
  });
});
