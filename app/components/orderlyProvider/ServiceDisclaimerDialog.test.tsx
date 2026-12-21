import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ServiceDisclaimerDialog from "./ServiceDisclaimerDialog";

vi.mock("@orderly.network/ui", () => ({
  SimpleDialog: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="simple-dialog">{children}</div>
  ),
}));

vi.mock("@/utils/runtime-config", () => ({
  getRuntimeConfigBoolean: (key: string) =>
    key === "VITE_ENABLE_SERVICE_DISCLAIMER_DIALOG",
  getRuntimeConfig: (key: string) =>
    key === "VITE_ORDERLY_BROKER_NAME" ? "Test Broker" : undefined,
}));

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("ServiceDisclaimerDialog", () => {
  it("uses theme-aware text colors instead of hard-coded white", async () => {
    await act(async () => root.render(<ServiceDisclaimerDialog />));

    const markup = container.innerHTML;

    expect(markup).toContain("oui-text-base-contrast");
    expect(markup).toContain("oui-text-base-contrast-80");
    expect(markup).toContain("oui-text-base-contrast-54");
    expect(markup).toContain("oui-border-base-contrast-20");
    expect(markup).not.toContain("text-white");
    expect(markup).toContain("Test Broker");
  });
});
