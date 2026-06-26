import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_ICON_SLOT_SIZE } from './tabBarStyles';

/** Icon + label area only — safe area is added via paddingBottom. */
export const TAB_BAR_CONTENT_HEIGHT = 62;
export const HINT_GAP_ABOVE_TAB_BAR = 6;
export const HINT_EXTRA_GAP_SELLER = 10;

/** Room for the central action to float above the bar without clipping. */
export const TAB_BAR_TOP_INSET = 10;

/** Matches React Navigation `tabVerticalUiKit` button padding. */
export const TAB_BAR_ITEM_PADDING = 5;

/** Icon row offset inside the tab bar content area (below tabBarStyle.paddingTop). */
export const TAB_BAR_ICON_ROW_TOP = TAB_BAR_ITEM_PADDING;

/** Selection pill diameter — matches icon slot for a fuller circle around the glyph. */
export const TAB_SELECTION_PILL_SIZE = TAB_ICON_SLOT_SIZE;

/** Downward offset so the pill centers on the icon inside the RN tab row. */
export const TAB_SELECTION_PILL_TOP =
  TAB_BAR_ICON_ROW_TOP + (TAB_ICON_SLOT_SIZE - TAB_SELECTION_PILL_SIZE) / 2 + 6;

export const useBazaarTabBarLayout = () => {
  const insets = useSafeAreaInsets();
  const totalHeight = TAB_BAR_CONTENT_HEIGHT + insets.bottom;

  return {
    totalHeight,
    hintBottom: totalHeight + HINT_GAP_ABOVE_TAB_BAR,
    tabBarStyle: {
      height: totalHeight,
      paddingBottom: insets.bottom,
      paddingTop: TAB_BAR_TOP_INSET,
      overflow: 'visible' as const,
    },
  };
};
