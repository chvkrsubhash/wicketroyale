import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

/**
 * Animated bat-hitting-ball-and-wickets loader for Wicket Royale Mobile (Expo Go),
 * matching the web WicketRoyaleLoader animation.
 */
export function CricketLoaderAnimation() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const batRotate = progress.interpolate({
    inputRange: [0, 0.35, 0.55, 1],
    outputRange: ['-34deg', '18deg', '-8deg', '-34deg'],
  });

  const ballX = progress.interpolate({
    inputRange: [0, 0.38, 0.72, 1],
    outputRange: [-58, 4, 52, -58],
  });

  const ballY = progress.interpolate({
    inputRange: [0, 0.25, 0.38, 0.6, 0.85, 1],
    outputRange: [-18, 6, 2, -26, -10, -18],
  });

  const bailY = progress.interpolate({
    inputRange: [0, 0.65, 0.78, 0.92, 1],
    outputRange: [0, 0, -9, -2, 0],
  });

  const bailRotate = progress.interpolate({
    inputRange: [0, 0.65, 0.8, 1],
    outputRange: ['0deg', '0deg', '18deg', '0deg'],
  });

  return (
    <View style={styles.stage} accessibilityLabel="Cricket bat hitting ball into wickets animation">
      {/* Ground Pitch Line */}
      <View style={styles.pitchLine} />

      {/* Cricket Bat */}
      <Animated.View
        style={[
          styles.batWrap,
          { transform: [{ rotate: batRotate }] },
        ]}
      >
        <View style={styles.batHandle} />
        <View style={styles.batBlade} />
      </Animated.View>

      {/* Cricket Ball */}
      <Animated.View
        style={[
          styles.ball,
          { transform: [{ translateX: ballX }, { translateY: ballY }] },
        ]}
      >
        <View style={styles.ballSeam} />
      </Animated.View>

      {/* Stumps & Bails */}
      <View style={styles.stumpsWrap}>
        <Animated.View
          style={[
            styles.bailsRow,
            { transform: [{ translateY: bailY }, { rotate: bailRotate }] },
          ]}
        >
          <View style={styles.bail} />
          <View style={styles.bail} />
        </Animated.View>
        <View style={styles.stumpsRow}>
          <View style={styles.stump} />
          <View style={styles.stump} />
          <View style={styles.stump} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: 170,
    height: 76,
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 6,
  },
  pitchLine: {
    position: 'absolute',
    bottom: 4,
    width: 150,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#166534',
    opacity: 0.4,
  },
  batWrap: {
    position: 'absolute',
    left: 28,
    bottom: 12,
    alignItems: 'center',
  },
  batHandle: {
    width: 5,
    height: 16,
    borderRadius: 2,
    backgroundColor: '#0F172A',
  },
  batBlade: {
    width: 13,
    height: 34,
    borderRadius: 3,
    backgroundColor: '#E7C68E',
    borderWidth: 1.5,
    borderColor: '#92400E',
  },
  ball: {
    position: 'absolute',
    bottom: 20,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#DC2626',
    borderWidth: 1.5,
    borderColor: '#7F1D1D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ballSeam: {
    width: 12,
    height: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
    transform: [{ rotate: '25deg' }],
  },
  stumpsWrap: {
    position: 'absolute',
    right: 22,
    bottom: 6,
    alignItems: 'center',
  },
  bailsRow: {
    flexDirection: 'row',
    gap: 2,
    marginBottom: 1,
  },
  bail: {
    width: 9,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#B8860B',
  },
  stumpsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  stump: {
    width: 4,
    height: 34,
    borderRadius: 1.5,
    backgroundColor: '#D97706',
    borderWidth: 0.8,
    borderColor: '#78350F',
  },
});
