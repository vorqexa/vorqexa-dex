import { expect, it } from "vitest";
import { migratePredictionPath } from "./navigationPaths";

it.each([
  ["/prediction", "/predict"],
  [
    "/prediction/BTC%2F5M%25?lang=zh#orders",
    "/predict/BTC%2F5M%25?lang=zh#orders",
  ],
  ["/predictionish", "/predictionish"],
  ["/portfolio/prediction", "/portfolio/prediction"],
  ["/predict/BTC", "/predict/BTC"],
])("migrates only the legacy entry: %s", (path, expected) => {
  expect(migratePredictionPath(path)).toBe(expected);
});
