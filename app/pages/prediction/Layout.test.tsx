import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { MainNavWidgetProps } from "@orderly.network/ui-scaffold";
import PredictionLayout from "./Layout";

const scaffold = vi.hoisted(() =>
  vi.fn<
    (props: {
      mainNavProps: MainNavWidgetProps;
      routerAdapter: { currentPath: string };
    }) => null
  >(() => null),
);

vi.mock("@orderly.network/ui-scaffold", () => ({ Scaffold: scaffold }));
vi.mock("react-router-dom", () => ({ Outlet: () => null }));
vi.mock("@/hooks/useNav", () => ({
  useNav: () => ({ onRouteChange: vi.fn() }),
}));
vi.mock("@/utils/config", () => ({
  useOrderlyConfig: () => ({
    scaffold: {
      mainNavProps: {
        initialMenu: "/",
        mainMenus: [
          { name: "Trading", href: "/" },
          { name: "Prediction", href: "/predict" },
        ],
      },
      bottomNavProps: { mainMenus: [] },
      footerProps: {},
    },
  }),
}));

describe("Prediction navigation layout", () => {
  it("initializes its own top-level menu as active instead of Trading", () => {
    renderToStaticMarkup(<PredictionLayout />);
    const props = scaffold.mock.calls[0][0];

    expect(props.mainNavProps.initialMenu).toBe("/predict");
    expect(props.routerAdapter.currentPath).toBe("/predict");
    expect(props.mainNavProps.mainMenus?.map((menu) => menu.href)).toEqual([
      "/",
      "/predict",
    ]);
  });
});
