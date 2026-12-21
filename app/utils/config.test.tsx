import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MainNavWidgetProps } from "@orderly.network/ui-scaffold";
import { useOrderlyConfig, type OrderlyConfig } from "./config";

type MainNavComponents = Parameters<
  NonNullable<MainNavWidgetProps["customRender"]>
>[0];

const screen = vi.hoisted(() => ({ isMobile: false }));
const leftNav = vi.hoisted(() => ({
  menus: undefined as { href: string; name: string }[] | undefined,
}));

vi.mock("@orderly.network/i18n", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@orderly.network/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@orderly.network/ui")>()),
  useScreen: () => screen,
}));

vi.mock("@/components/CustomLeftNav", () => ({
  default: (props: { menus: { href: string; name: string }[] }) => {
    leftNav.menus = props.menus;
    return null;
  },
}));

function resolveConfig(enabledMenus?: string): OrderlyConfig {
  window.__RUNTIME_CONFIG__ =
    enabledMenus === undefined ? {} : { VITE_ENABLED_MENUS: enabledMenus };

  let config: OrderlyConfig | undefined;
  function ConfigProbe() {
    config = useOrderlyConfig();
    return null;
  }

  renderToStaticMarkup(<ConfigProbe />);
  return config!;
}

function resolveMobileMenuHrefs(enabledMenus: string): string[] {
  screen.isMobile = true;
  leftNav.menus = undefined;
  const config = resolveConfig(enabledMenus);
  renderToStaticMarkup(
    <MemoryRouter>
      {config.scaffold.mainNavProps.customRender?.({} as MainNavComponents)}
    </MemoryRouter>,
  );
  return leftNav.menus!.map((menu) => menu.href);
}

describe("Prediction navigation and provider features", () => {
  afterEach(() => {
    delete window.__RUNTIME_CONFIG__;
    vi.unstubAllEnvs();
    screen.isMobile = false;
  });

  it.each([
    ["Trading", ["/"]],
    ["Trading,Portfolio", ["/", "/portfolio"]],
    ["Portfolio,Trading,Prediction", ["/portfolio", "/", "/predict"]],
    ["Prediction,Portfolio,Trading", ["/predict", "/portfolio", "/"]],
    ["Prediction,Portfolio", ["/predict", "/portfolio"]],
    ["Prediction", ["/predict"]],
    [" Trading , Prediction , Portfolio ", ["/", "/predict", "/portfolio"]],
    ["Portfolio,Markets", ["/portfolio", "/markets"]],
  ])("lists mobile menus for %s as %j", (enabledMenus, expected) => {
    const menus = resolveMobileMenuHrefs(enabledMenus);
    const withAnnouncement = [...expected];
    const index = withAnnouncement.indexOf("/leaderboard");
    withAnnouncement.splice(
      index < 0 ? withAnnouncement.length : index + 1,
      0,
      "/announcement",
    );
    expect(menus).toEqual(withAnnouncement);
  });

  it.each([
    ["Trading,Prediction", ["/", "/predict"]],
    ["Portfolio,Trading,Prediction", ["/portfolio", "/", "/predict"]],
    ["Prediction,Portfolio,Trading", ["/predict", "/portfolio", "/"]],
    [" Trading , Prediction , Portfolio ", ["/", "/predict", "/portfolio"]],
  ])(
    "shows separate top-level Trading and Prediction entries in order for %s",
    (enabledMenus, expectedHrefs) => {
      const config = resolveConfig(enabledMenus);
      const menus = config.scaffold.mainNavProps.mainMenus!;
      const trading = menus.find((menu) => menu.href === "/");

      expect(config.orderlyAppProvider.features.prediction).toBe(true);
      expect(trading?.name).toBe("common.trading");
      expect(trading?.customSubMenuRender).toBeUndefined();
      expect(trading?.activeHrefs).toBeUndefined();
      expect(menus.map((menu) => menu.href)).toEqual(expectedHrefs);
      expect(menus.filter((menu) => menu.href === "/predict")).toHaveLength(1);
      expect(menus.find((menu) => menu.href === "/predict")?.name).toBe(
        "common.predict",
      );
      expect(menus.some((menu) => menu.customSubMenuRender)).toBe(false);
    },
  );

  it.each([
    ["Prediction,Portfolio", ["/predict", "/portfolio"]],
    ["Prediction", ["/predict"]],
    [" Portfolio , Prediction ", ["/portfolio", "/predict"]],
  ])(
    "enables an independent Prediction entry for %s",
    (enabledMenus, expectedHrefs) => {
      const config = resolveConfig(enabledMenus);
      const menus = config.scaffold.mainNavProps.mainMenus!;

      expect(config.orderlyAppProvider.features.prediction).toBe(true);
      expect(menus.map((menu) => menu.href)).toEqual(expectedHrefs);
      expect(menus.some((menu) => menu.customSubMenuRender)).toBe(false);
    },
  );

  it.each(["Trading", " Trading , Portfolio "])(
    "does not enable Prediction or a submenu through %s",
    (enabledMenus) => {
      const config = resolveConfig(enabledMenus);
      const menus = config.scaffold.mainNavProps.mainMenus!;
      const trading = menus.find((menu) => menu.href === "/");

      expect(config.orderlyAppProvider.features.prediction).toBe(false);
      expect(trading).toBeDefined();
      expect(trading?.customSubMenuRender).toBeUndefined();
      expect(trading?.activeHrefs).toBeUndefined();
      expect(menus.some((menu) => menu.href === "/predict")).toBe(false);
    },
  );

  it("shows the same Trading label in the mobile sidebar as desktop", () => {
    resolveMobileMenuHrefs("Trading,Prediction");
    expect(leftNav.menus?.map((menu) => menu.name)).toEqual([
      "common.trading",
      "common.predict",
      "notification.announcements",
    ]);
  });

  it.each([
    ["Trading,Prediction,Portfolio", ["/", "/portfolio"]],
    ["Prediction,Portfolio", ["/portfolio"]],
  ])("keeps existing bottom navigation for %s", (enabledMenus, expected) => {
    const config = resolveConfig(enabledMenus);
    expect(
      config.scaffold.bottomNavProps.mainMenus?.map((menu) => menu.href),
    ).toEqual(expected);
  });

  it.each([
    ["Prediction", "Trading", true, ["/predict"]],
    ["Trading", "Prediction", false, ["/"]],
  ] as const)(
    "prefers runtime %s over build-time %s",
    (runtimeMenus, buildMenus, predictionEnabled, expectedHrefs) => {
      vi.stubEnv("VITE_ENABLED_MENUS", buildMenus);
      const config = resolveConfig(runtimeMenus);

      expect(config.orderlyAppProvider.features.prediction).toBe(
        predictionEnabled,
      );
      expect(
        config.scaffold.mainNavProps.mainMenus?.map((menu) => menu.href),
      ).toEqual(expectedHrefs);
    },
  );

  it("disables Prediction when neither menu is enabled", () => {
    const config = resolveConfig("Portfolio,Markets");
    const menus = config.scaffold.mainNavProps.mainMenus!;

    expect(config.orderlyAppProvider.features.prediction).toBe(false);
    expect(menus.map((menu) => menu.href)).toEqual(["/portfolio", "/markets"]);
    expect(menus.some((menu) => menu.customSubMenuRender)).toBe(false);
  });

  it.each([undefined, "", "   ", "Unknown"])(
    "enables Prediction in default menus for %j",
    (enabledMenus) => {
      vi.stubEnv("VITE_ENABLED_MENUS", "");
      const config = resolveConfig(enabledMenus);
      const trading = config.scaffold.mainNavProps.mainMenus!.find(
        (menu) => menu.href === "/",
      );

      expect(config.orderlyAppProvider.features.prediction).toBe(true);
      expect(trading).toBeDefined();
      expect(trading?.customSubMenuRender).toBeUndefined();
      expect(trading?.activeHrefs).toBeUndefined();
      expect(
        config.scaffold.mainNavProps.mainMenus?.some(
          (menu) => menu.href === "/predict",
        ),
      ).toBe(true);
    },
  );
});
