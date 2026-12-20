import { StyleSheet } from 'react-native';
import { colors, elevation, radius } from '../../styles/theme';

export const TAB_BAR_ICON_SIZE = 20;
export const TAB_ICON_SLOT_SIZE = 32;
export const TAB_CENTRAL_ACTION_SIZE = 46;
export const TAB_CENTRAL_ACTION_LIFT = 8;

export const tabBarStyles = StyleSheet.create({
  iconSlot: {
    width: TAB_ICON_SLOT_SIZE,
    height: TAB_ICON_SLOT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centralIconSlot: {
    width: TAB_CENTRAL_ACTION_SIZE,
    height: TAB_CENTRAL_ACTION_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -TAB_CENTRAL_ACTION_LIFT,
    marginBottom: 6,
    zIndex: 10,
    elevation: 10,
  },
  centralActionFloatWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 10,
  },
  iconWrapper: {
    width: TAB_ICON_SLOT_SIZE,
    height: TAB_ICON_SLOT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapperActive: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  iconWrapperActiveOnPrimary: {
    backgroundColor: colors.onPrimary,
    borderRadius: radius.full,
  },
  centralActionCircle: {
    width: TAB_CENTRAL_ACTION_SIZE,
    height: TAB_CENTRAL_ACTION_SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...elevation.md,
  },
  /** @deprecated use centralActionCircle */
  centralIconCircle: {
    width: TAB_CENTRAL_ACTION_SIZE,
    height: TAB_CENTRAL_ACTION_SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: radius.full,
    backgroundColor: colors.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBarDockBuyer: {
    backgroundColor: colors.mainBackground,
    borderTopWidth: 0,
    ...elevation.sm,
  },
  tabBarDockSeller: {
    backgroundColor: colors.primary,
    borderTopWidth: 0,
    ...elevation.sm,
  },
});

export const centralTabIconStyle = {
  marginBottom: 4,
};

export const sharedTabBarScreenOptions = {
  tabBarIconStyle: {
    marginBottom: 2,
  },
  tabBarItemStyle: {
    alignItems: 'center' as const,
    justifyContent: 'flex-start' as const,
    paddingTop: 0,
  },
};
