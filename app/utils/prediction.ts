export const PREDICTION_PATH = "/predict";
export const PREDICTION_MENU_ID = "Prediction";

export function isPredictionEnabled(
  enabledMenus: readonly { id: string }[],
): boolean {
  return enabledMenus.some(({ id }) => id === PREDICTION_MENU_ID);
}
