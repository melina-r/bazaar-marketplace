// ─────────────────────────────────────────────
//  Bazaar Design System — theme.ts
//  Based on "The Vibrant Editorial" design spec
// ─────────────────────────────────────────────

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  textTransform?: 'uppercase' | 'lowercase' | 'capitalize' | 'none';
}

export interface ShadowStyle {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

export const colors = {

  // ── Brand palette ──────────────────────────
  primary: '#006D77',          // Teal — anchor color
  primaryContainer: '#ecf7f3', // Teal light surface
  primaryFixed: '#9FE1CB',     // Teal glow (focus states)
  onPrimary: '#FAF7F0',        // Text on teal backgrounds
  onPrimaryMuted: 'rgba(250, 247, 240, 0.75)',  // Secondary text on teal backgrounds
  onPrimarySubtle: 'rgba(250, 247, 240, 0.6)',  // Hint/label text on teal backgrounds

  secondary: '#FFB703',        // Saffron — CTAs only
  secondaryContainer: '#FAEEDA',
  onSecondary: '#4e2d07',      // Text on saffron backgrounds

  tertiary: '#BD1E4D',         // Crimson — badges, highlights, micro-interactions
  tertiaryContainer: '#F7E0E7',
  onTertiary: '#F7E0E7',       // Text on crimson backgrounds

  // ── Surfaces ───────────────────────────────
  mainBackground: '#FAF7F0',     // Base background — warm off-white
  sectionBackground: '#F3F4F5', // Sections / level 1
  cardBackground: '#FFFFFF',    // Cards / level 2 (lifted)
  imageBackground: '#E8E8E8',   // Image placeholders

  // ── Text ───────────────────────────────────
  text: '#191C1D',        // Primary text — never pure black
  textVariant: '#5F5E5A', // Secondary / muted text
  textHint: '#888780',    // Hints, placeholders
  textError: '#ad1307',   // Error messages

  // ── Borders ────────────────────────────────
  outline: 'rgba(25, 28, 29, 0.15)',        // Ghost borders — accessibility only
  outlineVariant: 'rgba(25, 28, 29, 0.08)', // Ultra-subtle dividers
  selectOverlay: 'rgba(0, 109, 119, 0.35)', // Selection overlay on gallery cells

  // ── Overlays & Shadows ─────────────────────
  overlay: 'rgba(25, 28, 29, 0.4)',          // Modal/sheet backdrops
  shadow: 'rgba(25, 28, 29, 0.04)',          // Elevation shadows — use via elevation.* objects
} as const;

export type Colors = typeof colors;

// ─────────────────────────────────────────────
//  Typography
//  Headline: Manrope | Body & Labels: Public Sans
// ─────────────────────────────────────────────
export const typography = {

  // Display — Editorial hero moments
  displayLg: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -0.96, // -0.02em
  },
  displayMd: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  displaySm: {
    fontFamily: 'Manrope-ExtraBold',
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.64,
  },

  // Headlines — Drive user through the marketplace
  headlineLg: {
    fontFamily: 'Manrope-Bold',
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.32,
  },
  headlineMd: {
    fontFamily: 'Manrope-Bold',
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.26,
  },
  headlineSm: {
    fontFamily: 'Manrope-SemiBold',
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0,
  },

  // Titles
  titleLg: {
    fontFamily: 'Manrope-SemiBold',
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleMd: {
    fontFamily: 'Manrope-SemiBold',
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: 0,
  },
  titleSm: {
    fontFamily: 'Manrope-Medium',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },

  // Buttons
  ButtonMd: {
    fontFamily: 'Manrope-Bold',
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: 0,
  },

  // Body — Public Sans workhorse
  bodyLg: {
    fontFamily: 'PublicSans-Regular',
    fontSize: 16,
    lineHeight: 24, // 1.5 for editorial openness
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: 'PublicSans-Regular',
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
  },
  bodySm: {
    fontFamily: 'PublicSans-Regular',
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 0,
  },

  // Bold body — emphasis within body text
  bodyBoldLg: {
    fontFamily: 'PublicSans-Bold',
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },

  // Special — Italic editorial accent
  specialDisplay: {
    fontFamily: 'PublicSans-ThinItalic',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  specialBody: {
    fontFamily: 'PublicSans-Italic',
    fontSize: 18,
    lineHeight: 21,
    letterSpacing: 0,
  },

  // Labels — ALL CAPS category tags (e.g. HANDMADE, VINTAGE)
  labelLg: {
    fontFamily: 'PublicSans-Medium',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.7, // 0.05em
    textTransform: 'uppercase' as const,
  },
  labelMd: {
    fontFamily: 'PublicSans-Medium',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  labelSm: {
    fontFamily: 'PublicSans-Regular',
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.55,
    textTransform: 'uppercase' as const,
  },
} satisfies Record<string, TextStyle>;

export type Typography = typeof typography;
export type TypographyKey = keyof Typography;

// ─────────────────────────────────────────────
//  Spacing — 4pt base grid
// ─────────────────────────────────────────────
export const spacing = {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  xxl:  32,
  xxxl: 48,
} as const;

export type Spacing = typeof spacing;
export type SpacingKey = keyof Spacing;

// ─────────────────────────────────────────────
//  Border Radius
//  Rule: min 4px, prefer 8px. No sharp corners.
// ─────────────────────────────────────────────
export const radius = {
  sm:   4,    // Minimum allowed
  md:   8,    // Default — buttons, inputs, cards
  lg:   12,
  xl:   16,
  full: 9999, // Chips, tags, pills
} as const;

export type Radius = typeof radius;
export type RadiusKey = keyof Radius;

// ─────────────────────────────────────────────
//  Elevation — Tonal Layering (no black shadows)
// ─────────────────────────────────────────────
export const elevation = {
  // Level 0 — base, no shadow
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  // Level 1 — cards, subtle lift
  sm: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  // Level 2 — floating elements (FAB, modals)
  md: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 32,
    elevation: 3,
  },
} satisfies Record<string, ShadowStyle>;

export type Elevation = typeof elevation;
export type ElevationKey = keyof Elevation;

// ─────────────────────────────────────────────
//  Component tokens — quick reference
// ─────────────────────────────────────────────
export const components = {

  button: {
    primaryYellow: {
      // Saffron — Buy Now / Add to Cart
      backgroundColor: colors.secondary,
      borderRadius: radius.xl,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    primaryText: {
      color: colors.onSecondary,
      ...typography.ButtonMd,
    },
    SecondaryRose: {
      backgroundColor: colors.tertiary,
      borderRadius: radius.lg,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    SecondaryText:{
      color: colors.onTertiary,
      ...typography.ButtonMd,
    },
    TertiaryWhite: {
      backgroundColor: colors.onPrimary,
      color: colors.primary,
      ...typography.ButtonMd,
      borderRadius: radius.lg,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    TertiaryText: {
      color: colors.primary,
      ...typography.ButtonMd,
    },
    chip: {
      borderRadius: radius.full,
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.md,
    },
  },

  card: {
    backgroundColor: (colors as Record<string, string>)['surfaceContainerLowest'],
    borderRadius: radius.xl,
    padding: spacing.xl,
    // No borders — use tonal layering instead
    ...elevation.sm,
  },

  input: {
    backgroundColor: (colors as Record<string, string>)['surfaceContainerLow'],
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    // Focus: 2px glow of primaryFixed
    focusBorderColor: colors.primaryFixed,
    focusBorderWidth: 2,
  },

  badge: {
    new: {
      backgroundColor: colors.tertiaryContainer,
      color: colors.tertiary,
      borderRadius: radius.full,
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.sm,
    },
  },

  error: {
    banner: {
      backgroundColor: colors.tertiaryContainer,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
    },
    text: {
      ...typography.bodyMd,
      color: colors.textError,
      textAlign: 'center' as const,
    },
  },
};

export type Components = typeof components;

// ─────────────────────────────────────────────
//  Full theme export
// ─────────────────────────────────────────────
export interface Theme {
  colors: Colors;
  typography: Typography;
  spacing: Spacing;
  radius: Radius;
  elevation: Elevation;
  components: Components;
}

const theme: Theme = {
  colors,
  typography,
  spacing,
  radius,
  elevation,
  components,
};

export default theme;
