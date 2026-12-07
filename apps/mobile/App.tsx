import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Image,
  ImageBackground,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

const GAME_URL = 'https://mwicketroyale.vercel.app/play';
const NativeWebView = WebView as unknown as React.ComponentType<Record<string, unknown>>;

export default function App() {
  const webViewRef = useRef<{ goBack: () => void; reload: () => void } | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [webLoaded, setWebLoaded] = useState(false);
  const [openingDone, setOpeningDone] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1.08)).current;
  const logoPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(logoPulse, {
          toValue: 1.06,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(logoPulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    const timer = setTimeout(() => setOpeningDone(true), 2400);
    return () => {
      clearTimeout(timer);
      pulse.stop();
    };
  }, [fadeAnim, scaleAnim, logoPulse]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canGoBack]);

  const showOpening = !openingDone || (!webLoaded && !loadError);

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" hidden />

      <NativeWebView
        ref={webViewRef}
        source={{ uri: GAME_URL }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        allowsInlineMediaPlayback
        startInLoadingState={false}
        onNavigationStateChange={(nav: { canGoBack: boolean }) => setCanGoBack(nav.canGoBack)}
        onLoadEnd={() => setWebLoaded(true)}
        onError={(e: { nativeEvent?: { description?: string } }) => {
          setLoadError(e?.nativeEvent?.description || 'Unable to connect to Wicket Royale.');
        }}
      />

      {/* Animated Opening Splash Screen (Logo + Stadium Loading Screen) */}
      {showOpening && (
        <Animated.View
          style={[
            styles.openingOverlay,
            { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <ImageBackground
            source={require('./assets/opening-screen.jpg')}
            resizeMode="cover"
            style={styles.openingBg}
          >
            <Animated.View style={[styles.logoWrap, { transform: [{ scale: logoPulse }] }]}>
              <Image
                source={require('./assets/wicket-logo.jpg')}
                style={styles.logoImg}
                resizeMode="cover"
              />
            </Animated.View>

            <View style={styles.statusPill}>
              <ActivityIndicator size="small" color="#B8860B" />
              <Text style={styles.statusText}>Loading Wicket Royale Arena...</Text>
            </View>
          </ImageBackground>
        </Animated.View>
      )}

      {/* Centered Rectangular Error Popup */}
      {loadError && (
        <View style={styles.errorOverlay}>
          <View style={styles.errorRect}>
            <Text style={styles.errorTitle}>! Unable to Load</Text>
            <Text style={styles.errorBody}>{loadError}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => {
                setLoadError(null);
                setWebLoaded(false);
                webViewRef.current?.reload();
              }}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1F3A',
  },
  webview: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  openingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  openingBg: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
  },
  logoWrap: {
    marginTop: 8,
    width: 78,
    height: 78,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#B8860B',
    overflow: 'hidden',
    backgroundColor: '#0B1F3A',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 2,
    borderColor: '#B8860B',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 30,
  },
  errorRect: {
    width: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
    borderWidth: 2,
    borderColor: '#991B1B',
    padding: 20,
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#991B1B',
    marginBottom: 6,
  },
  errorBody: {
    fontSize: 13,
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 14,
  },
  retryBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 2,
    borderColor: '#991B1B',
    borderRadius: 4,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
  },
});
