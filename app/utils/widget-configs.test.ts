import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getWidgetConfigs } from "./widget-configs";

const key = "VITE_WIDGET_CONFIGS";

beforeEach(() => {
  vi.stubEnv(key, undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  window.__RUNTIME_CONFIG__ = {};
});
afterEach(() => {
  delete window.__RUNTIME_CONFIG__;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("widget configs runtime parsing", () => {
  it("leaves SDK defaults when unset", () => {
    expect(getWidgetConfigs()).toBeUndefined();
  });

  it.each([true, false])("reads announcement.excludeOfficial=%s", (value) => {
    window.__RUNTIME_CONFIG__ = {
      [key]: JSON.stringify({ announcement: { excludeOfficial: value } }),
    };
    expect(getWidgetConfigs()).toEqual({
      announcement: { excludeOfficial: value },
    });
  });

  it.each([
    "{not json",
    "[]",
    JSON.stringify({ announcement: null }),
    JSON.stringify({ announcement: { excludeOfficial: "true" } }),
  ])("ignores malformed value %s", (value) => {
    window.__RUNTIME_CONFIG__ = { [key]: value };
    expect(getWidgetConfigs()).toBeUndefined();
  });

  it("drops unknown fields", () => {
    window.__RUNTIME_CONFIG__ = {
      [key]: JSON.stringify({
        announcement: { excludeOfficial: true, extra: 1 },
        other: {},
      }),
    };
    expect(getWidgetConfigs()).toEqual({
      announcement: { excludeOfficial: true },
    });
  });
});
