import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import mobileAds from 'react-native-google-mobile-ads';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { interstitialAdManager } from '../ads/interstitialAd';
import { useAuth } from './AuthContext';
import { getMe } from '../api/api';

interface AdContextValue {
  adsEnabled: boolean;
  showInterstitial: (
    trigger: 'recipe_detail_open' | 'recipe_cooked' | 'manual',
  ) => boolean;
  isPaidUser: boolean;
}

const AdContext = createContext<AdContextValue | null>(null);

const SESSION_COUNT_KEY = 'ads:sessionCount';

export const AdProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, getIdToken } = useAuth();
  const [isReady, setIsReady] = useState(false);
  const [isPaidUser, setIsPaidUser] = useState(false);
  const initRanRef = useRef(false);

  useEffect(() => {
    if (initRanRef.current) return;
    initRanRef.current = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SESSION_COUNT_KEY);
        const n = (raw ? parseInt(raw, 10) : 0) + 1;
        await AsyncStorage.setItem(SESSION_COUNT_KEY, String(n));

        await mobileAds().setRequestConfiguration({
          maxAdContentRating: 'PG' as any,
          tagForChildDirectedTreatment: false,
          tagForUnderAgeOfConsent: false,
        });
        await mobileAds().initialize();

        // App Open ad disabled per current product call.
        // To re-enable later, add:
        //   appOpenAdManager.start({ isPaidUser: false, sessionCount: n });
        //   setTimeout(() => appOpenAdManager.showOnColdStart(), 1500);
        interstitialAdManager.start({ isPaidUser: false });

        setIsReady(true);
      } catch (err) {
        console.warn('AdMob init failed:', err);
        setIsReady(true);
      }
    })();

    return () => {
      interstitialAdManager.stop();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setIsPaidUser(false);
      return;
    }
    (async () => {
      try {
        const token = await getIdToken();
        if (!token) return;
        const me = await getMe(token);
        const paid = Boolean(me?.is_premium_member);
        setIsPaidUser(paid);
        if (paid) interstitialAdManager.stop();
      } catch (err) {
        console.warn('Failed to check paid status:', err);
      }
    })();
  }, [user, getIdToken]);

  const showInterstitial = useCallback(
    (trigger: 'recipe_detail_open' | 'recipe_cooked' | 'manual') => {
      if (isPaidUser) return false;
      return interstitialAdManager.show(trigger);
    },
    [isPaidUser],
  );

  return (
    <AdContext.Provider
      value={{ adsEnabled: isReady && !isPaidUser, showInterstitial, isPaidUser }}
    >
      {children}
    </AdContext.Provider>
  );
};

export const useAds = (): AdContextValue => {
  const ctx = useContext(AdContext);
  if (!ctx) {
    return { adsEnabled: false, showInterstitial: () => false, isPaidUser: false };
  }
  return ctx;
};
