import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { AD_UNIT_IDS, AD_RULES, BannerPlacement } from '../ads/config';
import { useAds } from '../context/AdContext';
import { colors } from '../theme/tokens';

interface Props {
  placement: BannerPlacement;
}

export const AdaptiveBanner: React.FC<Props> = ({ placement }) => {
  const { adsEnabled } = useAds();
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (!adsEnabled) return null;
  if (!AD_RULES.banner.allowedPlacements.includes(placement)) {
    if (__DEV__) {
      console.warn(`Banner placement "${placement}" not allowed - check AD_RULES.banner`);
    }
    return null;
  }
  if (errored) return null;

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={AD_UNIT_IDS.banner}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={err => {
          console.warn(`Banner load failed at ${placement}:`, err);
          setErrored(true);
        }}
        requestOptions={{ requestNonPersonalizedAdsOnly: false }}
      />
      {!loaded && <View style={styles.placeholder} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  placeholder: {
    height: 50,
    width: '100%',
  },
});
