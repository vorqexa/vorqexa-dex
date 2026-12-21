import { z } from "zod";
import type { RestrictedInfoOptions } from "@orderly.network/hooks";

const listSchema = z
  .array(z.string().trim())
  .transform((values) => [...new Set(values.filter(Boolean))])
  .default([]);

export const PredictionRestrictionConfigSchema = z.strictObject({
  enableDefault: z.boolean().default(false),
  customRestrictedRegions: listSchema,
  whitelistedIps: listSchema,
});

/** JSON-safe SDK options, plus template-owned IP/CIDR exemptions. */
export const RestrictionConfigSchema = z.strictObject({
  enableDefault: z.boolean().default(false),
  customRestrictedIps: listSchema,
  customRestrictedRegions: listSchema,
  customUnblockRegions: listSchema,
  whitelistedIps: listSchema,
  predictionRegionRestriction: PredictionRestrictionConfigSchema.default(
    () => ({
      enableDefault: false,
      customRestrictedRegions: [],
      whitelistedIps: [],
    }),
  ),
});
export type RestrictionConfig = z.infer<typeof RestrictionConfigSchema>;

type ConfigSource = Record<string, string | undefined>;
const configKey = "VITE_RESTRICTION_CONFIG";
const legacyKeys = ["VITE_RESTRICTED_REGIONS", "VITE_WHITELISTED_IPS"];
const hasKey = (source: ConfigSource, key: string) =>
  Object.prototype.hasOwnProperty.call(source, key);
const splitList = (value?: string) => (value ?? "").split(",");

function parseUnified(
  value: string | undefined,
): RestrictionConfig | undefined {
  try {
    const parsed = RestrictionConfigSchema.safeParse(
      JSON.parse(value ?? "") ?? {},
    );
    if (parsed.success) return parsed.data;
  } catch {
    // Fall back to the compatibility variables without clearing existing restrictions.
  }
  console.warn(
    "Invalid restriction configuration; using fallback configuration",
  );
  return undefined;
}

function fromLegacy(
  read: (key: string) => string | undefined,
  base: RestrictionConfig = RestrictionConfigSchema.parse({}),
): RestrictionConfig {
  const config = RestrictionConfigSchema.parse(base);
  const regions = read("VITE_RESTRICTED_REGIONS");
  const whitelist = read("VITE_WHITELISTED_IPS");
  if (regions !== undefined)
    config.customRestrictedRegions = splitList(regions);
  if (whitelist !== undefined) config.whitelistedIps = splitList(whitelist);
  return RestrictionConfigSchema.parse(config);
}

/** Runtime legacy values override their fields; omitted fields retain build config. */
export function getRestrictionConfig(): RestrictionConfig {
  const runtime: ConfigSource =
    typeof window === "undefined" ? {} : (window.__RUNTIME_CONFIG__ ?? {});
  const build: ConfigSource = import.meta.env;
  if (hasKey(runtime, configKey)) {
    const parsed = parseUnified(runtime[configKey]);
    if (parsed) return parsed;
  }
  const base =
    (build[configKey] === undefined
      ? undefined
      : parseUnified(build[configKey])) ?? fromLegacy((key) => build[key]);

  if (!legacyKeys.some((key) => hasKey(runtime, key))) return base;
  return fromLegacy((key) => {
    if (!hasKey(runtime, key)) return undefined;
    const value = runtime[key];
    const isWhitelist = key === "VITE_WHITELISTED_IPS";
    // Empty legacy region values retain historical build-time fallback, while
    // empty whitelist values explicitly revoke build-time exemptions.
    return isWhitelist ? (value ?? "") : value || undefined;
  }, base);
}

/** Strip template fields and apply each exemption before passing SDK options. */
export function getSdkRestrictedInfo(
  config: RestrictionConfig,
  siteWideExempt = false,
  predictionExempt = false,
): RestrictedInfoOptions {
  return {
    enableDefault: siteWideExempt ? false : config.enableDefault,
    customRestrictedIps: siteWideExempt ? [] : config.customRestrictedIps,
    customRestrictedRegions: siteWideExempt
      ? []
      : config.customRestrictedRegions,
    customUnblockRegions: config.customUnblockRegions,
    predictionRegionRestriction: {
      enableDefault: predictionExempt
        ? false
        : config.predictionRegionRestriction.enableDefault,
      customRestrictedRegions: predictionExempt
        ? []
        : config.predictionRegionRestriction.customRestrictedRegions,
    },
  };
}
