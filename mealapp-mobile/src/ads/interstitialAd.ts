import { InterstitialAd, AdEventType } from 'react-native-google-mobile-ads';
import { AD_UNIT_IDS, AD_RULES } from './config';
import { appOpenAdManager } from './appOpenAd';

type Trigger = 'recipe_detail_open' | 'recipe_cooked' | 'manual';

class InterstitialAdManager {
  private ad: InterstitialAd | null = null;
  private isLoading = false;
  private isLoaded = false;
  private isPaidUser = false;
  private lastShownAt: number | null = null;
  private shownThisSession = 0;
  private recipeOpenCounter = 0;

  start(opts: { isPaidUser: boolean }) {
    this.isPaidUser = opts.isPaidUser;
    if (this.isPaidUser) return;
    this.load();
  }

  stop() {
    this.ad = null;
    this.isLoaded = false;
  }

  private load() {
    if (this.isLoading || this.isLoaded || this.isPaidUser) return;
    this.isLoading = true;
    const ad = InterstitialAd.createForAdRequest(AD_UNIT_IDS.interstitial, {
      requestNonPersonalizedAdsOnly: false,
    });

    const loadedSub = ad.addAdEventListener(AdEventType.LOADED, () => {
      this.ad = ad;
      this.isLoaded = true;
      this.isLoading = false;
      loadedSub();
    });

    const errorSub = ad.addAdEventListener(AdEventType.ERROR, err => {
      console.warn('Interstitial failed to load:', err);
      this.isLoading = false;
      errorSub();
      setTimeout(() => this.load(), 60_000);
    });

    ad.load();
  }

  show(trigger: Trigger): boolean {
    if (this.isPaidUser) return false;

    if (trigger === 'recipe_detail_open') {
      this.recipeOpenCounter += 1;
      if (this.recipeOpenCounter % AD_RULES.interstitial.everyNthRecipeOpen !== 0) {
        return false;
      }
    }

    if (this.shownThisSession >= AD_RULES.interstitial.maxPerSession) return false;

    const now = Date.now();
    if (this.lastShownAt && now - this.lastShownAt < AD_RULES.interstitial.minIntervalMs) {
      return false;
    }

    const appOpenLastShown = appOpenAdManager.getLastShownAt();
    if (
      appOpenLastShown &&
      now - appOpenLastShown < AD_RULES.interstitial.minAfterAppOpenMs
    ) {
      return false;
    }

    if (!this.isLoaded || !this.ad) {
      this.load();
      return false;
    }

    const closedSub = this.ad.addAdEventListener(AdEventType.CLOSED, () => {
      this.isLoaded = false;
      this.ad = null;
      closedSub();
      this.load();
    });

    this.ad.show().catch(err => {
      console.warn('Interstitial show failed:', err);
    });

    this.lastShownAt = now;
    this.shownThisSession += 1;
    return true;
  }
}

export const interstitialAdManager = new InterstitialAdManager();
