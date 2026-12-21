import { describe, expect, it } from "vitest";
import { isPredictionEnabled } from "./prediction";

describe("isPredictionEnabled", () => {
  it.each([
    [["Trading"], false],
    [["Prediction"], true],
    [["Trading", "Prediction"], true],
    [["Prediction", "Portfolio"], true],
    [["Portfolio", "Markets"], false],
    [[], false],
  ] as const)("resolves %j to %s", (menuIds, expected) => {
    expect(isPredictionEnabled(menuIds.map((id) => ({ id })))).toBe(expected);
  });
});
