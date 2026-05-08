// Single source of truth for colors, spacing, type, radii.
// Use these instead of hardcoding hex values in components.

import { heightPercentageToDP as hp } from 'react-native-responsive-screen';

export const colors = {
  primary: '#f59e0b',
  primaryDark: '#d97706',
  primarySoft: '#fef3c7',
  text: '#171717',
  textMuted: '#525252',
  textSubtle: '#737373',
  border: '#e5e7eb',
  divider: '#f3f4f6',
  surface: '#ffffff',
  surfaceMuted: '#fafafa',
  success: '#16a34a',
  danger: '#dc2626',
  dangerSoft: '#fef2f2',
  warning: '#f59e0b',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const typography = {
  display: { fontSize: hp(3.4), fontWeight: '700' as const, color: colors.text },
  title: { fontSize: hp(2.6), fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: hp(2.2), fontWeight: '700' as const, color: colors.text },
  body: { fontSize: hp(1.8), fontWeight: '400' as const, color: colors.text },
  bodyStrong: { fontSize: hp(1.8), fontWeight: '600' as const, color: colors.text },
  caption: { fontSize: hp(1.5), fontWeight: '400' as const, color: colors.textSubtle },
  button: { fontSize: hp(1.9), fontWeight: '600' as const },
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
};
