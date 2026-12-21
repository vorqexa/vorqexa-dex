import type { OrderlyAppProviderProps } from "@orderly.network/react-app";
import { getRuntimeConfigJSON } from "./runtime-config";

type WidgetConfigs = NonNullable<OrderlyAppProviderProps["widgetConfigs"]>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads the JSON-safe `widgetConfigs` subset deployed by DEX Creator.
 * Unknown or malformed fields are ignored so the SDK keeps its defaults.
 */
export function getWidgetConfigs(): WidgetConfigs | undefined {
  const raw = getRuntimeConfigJSON<unknown>("VITE_WIDGET_CONFIGS");
  if (!isRecord(raw) || !isRecord(raw.announcement)) return undefined;

  const { excludeOfficial } = raw.announcement;
  if (typeof excludeOfficial !== "boolean") return undefined;

  return { announcement: { excludeOfficial } };
}
