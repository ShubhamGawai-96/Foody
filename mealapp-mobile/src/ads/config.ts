import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

const isDev = __DEV__;

const PROD_UNITS = {
  appOpen: {
    ios: process.env.EXPO_PUBLIC_ADMOB_APP_OPEN_IOS ?? '',
    android: process.env.EXPO_PUBLIC_ADMOB_APP_OPEN_ANDROID ?? '',
  },
  banner: {
    ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS ?? '',
    android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID ?? '',
  },
  interstitial: {
    ios: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS ?? '',
    android: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_ANDROID ?? '',
  },
};

const pickPlatform = (ids: { ios: string; android: string }): string =>
  Platform.OS === 'ios' ? ids.ios : ids.android;

export const AD_UNIT_IDS = {
  appOpen: isDev ? TestIds.APP_OPEN : pickPlatform(PROD_UNITS.appOpen),
  banner: isDev ? TestIds.ADAPTIVE_BANNER : pickPlatform(PROD_UNITS.banner),
  interstitial: isDev ? TestIds.INTERSTITIAL : pickPlatform(PROD_UNITS.interstitial),
};

export const AD_RULES = {
  appOpen: {
    skipFirstSessions: 1,
    minBackgroundMs: 30_000,
    onePerLaunch: true,
    maxCacheAgeMs: 4 * 60 * 60 * 1000,
  },
  interstitial: {
    everyNthRecipeOpen: 3,
    minIntervalMs: 60_000,
    minAfterAppOpenMs: 30_000,
    maxPerSession: 5,
  },
  banner: {
    allowedPlacements: ['home_feed_bottom', 'search_results', 'feed_bottom'] as const,
  },
};

export type BannerPlacement = (typeof AD_RULES.banner.allowedPlacements)[number];
