import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useIpRestriction } from "./useIpRestriction";

let root: ReturnType<typeof createRoot> | undefined;
let state: ReturnType<typeof useIpRestriction>;
const fetchMock = vi.fn();
const baseUrl = "https://api.example.test";
const response = (ip = "203.0.113.10") => ({
  ok: true,
  json: async () => ({
    success: true,
    data: { ip, region: "Canada", city: "Toronto" },
  }),
});

function Probe({ apiBaseUrl }: { apiBaseUrl: string }) {
  state = useIpRestriction(apiBaseUrl);
  return null;
}
async function render(apiBaseUrl = baseUrl) {
  root ??= createRoot(document.createElement("div"));
  await act(async () => root?.render(<Probe apiBaseUrl={apiBaseUrl} />));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("VITE_WHITELISTED_IPS", "");
  vi.stubEnv("VITE_RESTRICTION_CONFIG", undefined);
  window.__RUNTIME_CONFIG__ = {};
  fetchMock.mockReset();
});
afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  root = undefined;
  delete window.__RUNTIME_CONFIG__;
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("IP whitelist exemptions", () => {
  it("does not perform an additional lookup when both lists are empty", async () => {
    await render();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.isLoading).toBe(false);
    expect(state.isWhitelisted).toBe(false);
    expect(state.isPredictionWhitelisted).toBe(false);
  });

  it.each([
    ["203.0.113.10", "203.0.113.10", true],
    ["203.0.113.10", "  invalid , 203.0.113.0/24 , ", true],
    ["203.0.113.10", "198.51.100.0/24", false],
    ["203.0.113.10", "203.0.113.0/99", false],
    ["2001:db8::1", "2001:db8:0:0:0:0:0:1", true],
    ["2001:db8::1", "2001:db8::/32", true],
    ["::ffff:203.0.113.10", "203.0.113.0/24", true],
    ["bad-ip", "bad-ip", false],
  ])("matches IP %s against %s: %s", async (ip, patterns, matches) => {
    window.__RUNTIME_CONFIG__ = { VITE_WHITELISTED_IPS: patterns };
    fetchMock.mockResolvedValue(response(ip));
    await render();
    expect(state.isLoading).toBe(false);
    expect(state.isWhitelisted).toBe(matches);
    expect(state.isPredictionWhitelisted).toBe(false);
  });

  it.each([
    ["203.0.113.10", "198.51.100.0/24", true, false],
    ["198.51.100.0/24", "203.0.113.0/24", false, true],
    ["203.0.113.10", "203.0.113.0/24", true, true],
    ["198.51.100.10", "198.51.100.0/24", false, false],
  ])(
    "evaluates the two scopes independently with a shared lookup",
    async (siteWide, prediction, expectedSite, expectedPrediction) => {
      window.__RUNTIME_CONFIG__ = {
        VITE_RESTRICTION_CONFIG: JSON.stringify({
          whitelistedIps: [siteWide],
          predictionRegionRestriction: { whitelistedIps: [prediction] },
        }),
      };
      fetchMock.mockResolvedValue(response());
      await render(`${baseUrl}/`);
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(fetchMock.mock.calls[0][0]).toBe(`${baseUrl}/v1/ip_info`);
      expect(state.isWhitelisted).toBe(expectedSite);
      expect(state.isPredictionWhitelisted).toBe(expectedPrediction);
    },
  );

  it("allows empty runtime lists to clear build-time whitelist entries", async () => {
    vi.stubEnv(
      "VITE_RESTRICTION_CONFIG",
      JSON.stringify({
        whitelistedIps: ["203.0.113.10"],
        predictionRegionRestriction: { whitelistedIps: ["203.0.113.10"] },
      }),
    );
    window.__RUNTIME_CONFIG__ = { VITE_RESTRICTION_CONFIG: "{}" };
    await render();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.isWhitelisted).toBe(false);
    expect(state.isPredictionWhitelisted).toBe(false);
  });

  it("prefers runtime whitelist values over build-time values", async () => {
    vi.stubEnv("VITE_WHITELISTED_IPS", "203.0.113.10");
    window.__RUNTIME_CONFIG__ = { VITE_WHITELISTED_IPS: "198.51.100.10" };
    fetchMock.mockResolvedValue(response());
    await render();
    expect(state.isWhitelisted).toBe(false);
  });

  it.each([
    { ok: false },
    {
      ok: true,
      json: async () => ({ success: false, data: { ip: "203.0.113.10" } }),
    },
    { ok: true, json: async () => ({ success: true, data: {} }) },
    {
      ok: true,
      json: async () => {
        throw new Error("Invalid JSON");
      },
    },
  ])(
    "does not grant exemptions after an unsuccessful lookup",
    async (value) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      window.__RUNTIME_CONFIG__ = {
        VITE_RESTRICTION_CONFIG: JSON.stringify({
          whitelistedIps: ["203.0.113.10"],
          predictionRegionRestriction: { whitelistedIps: ["203.0.113.10"] },
        }),
      };
      fetchMock.mockResolvedValue(value);
      await render();
      expect(state.isLoading).toBe(false);
      expect(state.isWhitelisted).toBe(false);
      expect(state.isPredictionWhitelisted).toBe(false);
      expect(warn).toHaveBeenCalledOnce();
    },
  );

  it("ends a timed-out lookup without granting an exemption", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.__RUNTIME_CONFIG__ = { VITE_WHITELISTED_IPS: "203.0.113.10" };
    fetchMock.mockImplementation(
      (_url, { signal }: RequestInit) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener("abort", () => reject(new Error("Aborted")));
        }),
    );
    await render();
    expect(state.isLoading).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    expect(state.isLoading).toBe(false);
    expect(state.isWhitelisted).toBe(false);
  });

  it("does not reuse a previous network's exemption while checking a new network", async () => {
    window.__RUNTIME_CONFIG__ = { VITE_WHITELISTED_IPS: "203.0.113.10" };
    fetchMock.mockResolvedValueOnce(response());
    await render();
    expect(state.isWhitelisted).toBe(true);
    let resolve!: (value: ReturnType<typeof response>) => void;
    fetchMock.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    await render("https://new-api.example.test");
    expect(state.isLoading).toBe(true);
    expect(state.isWhitelisted).toBe(false);
    await act(async () => {
      resolve(response("198.51.100.10"));
    });
    expect(state.isLoading).toBe(false);
    expect(state.isWhitelisted).toBe(false);
  });

  it("aborts an obsolete request and ignores its late response", async () => {
    window.__RUNTIME_CONFIG__ = { VITE_WHITELISTED_IPS: "203.0.113.10" };
    let resolve!: (value: ReturnType<typeof response>) => void;
    fetchMock.mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    await render();
    const signal = fetchMock.mock.calls[0][1].signal;
    fetchMock.mockResolvedValueOnce(response("198.51.100.10"));
    await render("https://new-api.example.test");
    expect(signal.aborted).toBe(true);
    await act(async () => {
      resolve(response());
    });
    expect(state.isWhitelisted).toBe(false);
  });

  it("resolves both whitelists from unified JSON before checking the IP", async () => {
    window.__RUNTIME_CONFIG__ = {
      VITE_RESTRICTION_CONFIG: JSON.stringify({
        whitelistedIps: ["203.0.113.0/24"],
        predictionRegionRestriction: { whitelistedIps: ["198.51.100.10"] },
      }),
      VITE_WHITELISTED_IPS: "198.51.100.10",
    };
    fetchMock.mockResolvedValue(response());
    await render();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(state.isWhitelisted).toBe(true);
    expect(state.isPredictionWhitelisted).toBe(false);
  });
});
