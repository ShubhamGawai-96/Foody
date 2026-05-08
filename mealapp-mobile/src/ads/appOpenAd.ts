import { AppOpenAd, AdEventType } from 'react-native-google-mobile-ads';
import { AppState, AppStateStatus } from 'react-native';
import { AD_UNIT_IDS, AD_RULES } from './config';

class AppOpenAdManager {
  private ad: AppOpenAd | null = null;
  private isLoading = false;
  private loadedAt: number | null = null;
  private lastShownAt: number | null = null;
  private backgroundedAt: number | null = null;
  private appStateSub: { remove: () => void } | null = null;
  private isShowing = false;
  private shownThisLaunch = false;
  private isPaidUser = false;
  private sessionCount = 0;

  start(opts: { isPaidUser: boolean; sessionCount: number }) {
    this.isPaidUser = opts.isPaidUser;
    this.sessionCount = opts.sessionCount;
    if (this.isPaidUser) return;
    this.load();
    this.appStateSub = AppState.addEventListener('change', this.handleAppStateChange);
  }

  stop() {
    this.appStateSub?.remove();
    this.appStateSub = null;
    this.ad = null;
  }

  private load() {
    if (this.isLoading || this.isPaidUser) return;
    if (this.ad && this.isLoadedAndFresh()) return;

    this.isLoading = true;
    const ad = AppOpenAd.createForAdRequest(AD_UNIT_IDS.appOpen, {
      requestNonPersonalizedAdsOnly: false,
    });

    const loadedSub = ad.addAdEventListener(AdEventType.LOADED, () => {
      this.ad = ad;
      this.loadedAt = Date.now();
      this.isLoading = false;
      loadedSub();
    });

    const errorSub = ad.addAdEventListener(AdEventType.ERROR, err => {
      console.warn('AppOpen ad failed to load:', err);
      this.isLoading = false;
      errorSub();
      setTimeout(() => this.load(), 60_000);
    });

    ad.load();
  }

  private isLoadedAndFresh(): boolean {
    if (!this.ad || !this.loadedAt) return false;
    return Date.now() - this.loadedAt < AD_RULES.appOpen.maxCacheAgeMs;
  }

  showOnColdStart() {
    if (this.shouldSkip()) return;
    if (this.sessionCount <= AD_RULES.appOpen.skipFirstSessions) return;
    this.show();
  }

  private handleAppStateChange = (state: AppStateStatus) => {
    if (state === 'background') {
      this.backgroundedAt = Date.now();
    } else if (state === 'active' && this.backgroundedAt) {
      const awayFor = Date.now() - this.backgroundedAt;
      this.backgroundedAt = null;
      if (awayFor >= AD_RULES.appOpen.minBackgroundMs) {
        this.show();
      }
    }
  };

  private shouldSkip(): boolean {
    if (this.isPaidUser) return true;
    if (this.isShowing) return true;
    if (AD_RULES.appOpen.onePerLaunch && this.shownThisLaunch) return true;
    if (!this.isLoadedAndFresh()) {
      this.load();
      return true;
    }
    return false;
  }

  private show() {
    if (this.shouldSkip() || !this.ad) return;
    this.isShowing = true;

    const closeSub = this.ad.addAdEventListener(AdEventType.CLOSED, () => {
      this.isShowing = false;
      this.shownThisLaunch = true;
      this.lastShownAt = Date.now();
      this.ad = null;
      this.loadedAt = null;
      closeSub();
      this.load();
    });

    this.ad.show().catch(err => {
      console.warn('AppOpen show failed:', err);
      this.isShowing = false;
    });
  }

  getLastShownAt(): number | null {
    return this.lastShownAt;
  }
}

export const appOpenAdManager = new AppOpenAdManager();
