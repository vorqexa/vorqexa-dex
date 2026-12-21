import { beforeEach, describe, expect, it } from "vitest";
import { PERP_SYMBOL_STORAGE_KEY } from "@orderly.network/utils";
import {
  DEFAULT_SYMBOL,
  getPerpSymbol,
  setPerpSymbol,
} from "./perpSymbolStorage";

const ROUND_SYMBOL = "PERP_BTC5M2608271200_USDC";

describe("perpSymbolStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips a regular perps symbol", () => {
    setPerpSymbol("PERP_BTC_USDC");
    expect(getPerpSymbol()).toBe("PERP_BTC_USDC");
  });

  it("falls back to the default symbol when nothing is stored", () => {
    expect(getPerpSymbol()).toBe(DEFAULT_SYMBOL);
  });

  it("ignores an empty value", () => {
    setPerpSymbol("");
    expect(localStorage.getItem(PERP_SYMBOL_STORAGE_KEY)).toBeNull();
    expect(getPerpSymbol()).toBe(DEFAULT_SYMBOL);
  });

  it("never replaces the stored perps symbol with a prediction round", () => {
    setPerpSymbol("PERP_BTC_USDC");
    setPerpSymbol(ROUND_SYMBOL);
    expect(getPerpSymbol()).toBe("PERP_BTC_USDC");
  });

  it("drops a prediction round that is already in storage", () => {
    localStorage.setItem(PERP_SYMBOL_STORAGE_KEY, ROUND_SYMBOL);
    expect(getPerpSymbol()).toBe(DEFAULT_SYMBOL);
  });
});
