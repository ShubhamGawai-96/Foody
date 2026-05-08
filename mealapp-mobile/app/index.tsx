import { View, Text, StyleSheet, StatusBar, Image } from 'react-native';
import React, { useEffect } from 'react';
import { heightPercentageToDP as hp } from 'react-native-responsive-screen';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { colors } from '@/src/theme/tokens';

const Index = () => {
  const ring1padding = useSharedValue(0);
  const ring2padding = useSharedValue(0);
  const router = useRouter();

  useEffect(() => {
    const ring1Timeout = setTimeout(() => {
      ring1padding.value = withSpring(hp(5));
    }, 100);

    const ring2Timeout = setTimeout(() => {
      ring2padding.value = withSpring(hp(5.5));
    }, 300);

    const navigationTimeout = setTimeout(() => {
      router.replace('/home');
    }, 2500);

    return () => {
      clearTimeout(ring1Timeout);
      clearTimeout(ring2Timeout);
      clearTimeout(navigationTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const firstRingAnimatedStyle = useAnimatedStyle(() => ({
    padding: ring1padding.value,
  }));

  const secondRingAnimatedStyle = useAnimatedStyle(() => ({
    padding: ring2padding.value,
  }));

  return (
    <View style={styles.welcomeMainContainer}>
      <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
      <Animated.View style={[styles.firstRing, firstRingAnimatedStyle]}>
        <Animated.View style={[styles.secondRing, secondRingAnimatedStyle]}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c',
            }}
            style={styles.imageStyle}
          />
        </Animated.View>
      </Animated.View>

      <View style={styles.titleContainer}>
        <Text style={styles.titleText}>Foody</Text>
        <Text style={styles.titleTagline}>Food is always right</Text>
      </View>
    </View>
  );
};

export default Index;

const styles = StyleSheet.create({
  welcomeMainContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
  },
  firstRing: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
  },
  secondRing: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
  },
  imageStyle: {
    height: hp(25),
    width: hp(25),
    borderRadius: 999,
  },
  titleContainer: {
    paddingTop: 10,
    alignItems: 'center',
  },
  titleText: {
    fontSize: hp(7),
    color: 'white',
  },
  titleTagline: {
    fontSize: hp(2),
    color: 'white',
  },
});
