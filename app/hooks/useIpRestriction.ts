import { useEffect, useMemo, useState } from "react";
import ipRangeCheck from "ip-range-check";
import {
  getRestrictionConfig,
  type RestrictionConfig,
} from "@/utils/restriction-config";

const IP_LOOKUP_TIMEOUT_MS = 10_000;

interface WhitelistResult {
  key: string;
  ipInfo: { ip: string; region: string; city: string } | null;
  isWhitelisted: boolean;
  isPredictionWhitelisted: boolean;
}

function isIpWhitelisted(ip: string, patterns: string[]): boolean {
  // ip-range-check validates IPs and CIDRs and returns false for invalid entries.
  return patterns.some((pattern) => ipRangeCheck(ip, pattern));
}

/** Resolve both IP exemptions before mounting the SDK's restriction provider. */
export const useIpRestriction = (
  apiBaseUrl: string,
  config: RestrictionConfig = getRestrictionConfig(),
) => {
  const siteWideConfig = JSON.stringify(config.whitelistedIps);
  const predictionConfig = JSON.stringify(
    config.predictionRegionRestriction.whitelistedIps,
  );
  const siteWideWhitelist = useMemo(
    () => JSON.parse(siteWideConfig) as string[],
    [siteWideConfig],
  );
  const predictionWhitelist = useMemo(
    () => JSON.parse(predictionConfig) as string[],
    [predictionConfig],
  );
  const hasWhitelist =
    siteWideWhitelist.length > 0 || predictionWhitelist.length > 0;
  const requestKey = JSON.stringify([
    apiBaseUrl,
    siteWideConfig,
    predictionConfig,
  ]);
  const [result, setResult] = useState<WhitelistResult | null>(null);

  useEffect(() => {
    if (!hasWhitelist) return;

    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), IP_LOOKUP_TIMEOUT_MS);

    async function checkWhitelist() {
      let next: WhitelistResult = {
        key: requestKey,
        ipInfo: null,
        isWhitelisted: false,
        isPredictionWhitelisted: false,
      };
      try {
        const response = await fetch(
          `${apiBaseUrl.replace(/\/$/, "")}/v1/ip_info`,
          {
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("IP lookup failed");
        const payload = await response.json();
        const ip =
          payload?.success === true && typeof payload.data?.ip === "string"
            ? payload.data.ip.trim()
            : "";
        if (!ip) throw new Error("IP lookup returned no IP address");
        next = {
          key: requestKey,
          ipInfo: {
            ip,
            region:
              typeof payload.data.region === "string"
                ? payload.data.region
                : "",
            city:
              typeof payload.data.city === "string" ? payload.data.city : "",
          },
          isWhitelisted: isIpWhitelisted(ip, siteWideWhitelist),
          isPredictionWhitelisted: isIpWhitelisted(ip, predictionWhitelist),
        };
      } catch (error) {
        if (active)
          console.warn(
            "Failed to check IP whitelist; keeping region restrictions",
            error,
          );
      } finally {
        clearTimeout(timeout);
      }
      if (active) setResult(next);
    }

    void checkWhitelist();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [
    apiBaseUrl,
    hasWhitelist,
    requestKey,
    siteWideWhitelist,
    predictionWhitelist,
  ]);

  const current = hasWhitelist && result?.key === requestKey ? result : null;
  return {
    isLoading: hasWhitelist && !current,
    isWhitelisted: current?.isWhitelisted ?? false,
    isPredictionWhitelisted: current?.isPredictionWhitelisted ?? false,
    ipInfo: current?.ipInfo ?? null,
  };
};
