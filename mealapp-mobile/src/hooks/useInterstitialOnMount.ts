import { useEffect } from 'react';
import { useAds } from '../context/AdContext';

export const useInterstitialOnMount = (
  trigger: 'recipe_detail_open' | 'recipe_cooked' | 'manual',
) => {
  const { showInterstitial } = useAds();
  useEffect(() => {
    const t = setTimeout(() => showInterstitial(trigger), 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export const useInterstitialTrigger = (
  trigger: 'recipe_detail_open' | 'recipe_cooked' | 'manual',
) => {
  const { showInterstitial } = useAds();
  return () => showInterstitial(trigger);
};
