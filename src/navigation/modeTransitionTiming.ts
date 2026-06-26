export const MODE_SPLASH_IN_MS = 220;
export const MODE_SPLASH_HOLD_MS = 520;
export const MODE_SPLASH_OUT_MS = 280;

/** Wait for the mode-switch splash before advancing to seller tour steps. */
export const MODE_SWITCH_SETTLE_MS =
  MODE_SPLASH_IN_MS + MODE_SPLASH_HOLD_MS + MODE_SPLASH_OUT_MS + 120;
