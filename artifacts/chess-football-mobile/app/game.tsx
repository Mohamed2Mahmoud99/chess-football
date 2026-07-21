import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
  BackHandler,
  Animated,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import gameHtml from '@/constants/gameHtml';

const BG = '#0a0a0a';
const AMBER = '#c8922a';
const AMBER_L = '#e8b84a';
const DIM = '#7a7168';

export default function GameScreen() {
  const [loading, setLoading] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const webViewRef = useRef<WebView>(null);
  const insets = useSafeAreaInsets();

  // Fade in the WebView once loaded
  useEffect(() => {
    if (!loading) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 80, useNativeDriver: true }),
      ]).start();
    }
  }, [loading, fadeAnim, scaleAnim]);

  // Android back button — return to home
  const handleAndroidBack = useCallback(() => {
    router.back();
    return true;
  }, []);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const sub = BackHandler.addEventListener('hardwareBackPress', handleAndroidBack);
      return () => sub.remove();
    }
  }, [handleAndroidBack]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" hidden />

      <Animated.View style={[styles.webviewWrap, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <WebView
          ref={webViewRef}
          source={{ html: gameHtml, baseUrl: 'https://chessfootball.app' }}
          style={styles.webview}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        />
      </Animated.View>

      {loading && (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={AMBER} />
          <Text style={styles.loaderText}>Loading game…</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  webviewWrap: { flex: 1, backgroundColor: BG },
  webview: { flex: 1, backgroundColor: 'transparent' },
  loader: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: DIM,
    fontFamily: 'Inter_500Medium',
  },
});
