import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';

const BG = '#0a0a0a';
const CARD = '#0f0d0b';
const LINE = '#1e1c18';
const LINE2 = '#2e2c28';
const TEXT = '#f5f1ea';
const DIM = '#7a7168';
const FAINT = '#3a3530';
const AMBER = '#c8922a';
const AMBER_L = '#e8b84a';

const STATS_KEY = 'chf_stats_v1';

const TEAMS = [
  { id: 'barcelona', label: 'Barcelona', src: require('@/assets/images/kit_barcelona.png'), accent: '#a50044' },
  { id: 'realmadrid', label: 'Real Madrid', src: require('@/assets/images/kit_realmadrid.png'), accent: '#ffffff' },
  { id: 'liverpool', label: 'Liverpool', src: require('@/assets/images/kit_liverpool.png'), accent: '#c8102e' },
  { id: 'mancity', label: 'Man City', src: require('@/assets/images/kit_mancity.png'), accent: '#6cabdd' },
] as const;

interface Stats {
  gamesPlayed: number;
}

async function loadStats(): Promise<Stats> {
  try {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw) as Stats;
  } catch {}
  return { gamesPlayed: 0 };
}

async function incrementGamesPlayed(): Promise<void> {
  try {
    const stats = await loadStats();
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify({ ...stats, gamesPlayed: stats.gamesPlayed + 1 }));
  } catch {}
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState<Stats>({ gamesPlayed: 0 });

  useEffect(() => {
    loadStats().then(setStats);
  }, []);

  const handlePlay = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await incrementGamesPlayed();
    setStats(s => ({ ...s, gamesPlayed: s.gamesPlayed + 1 }));
    router.push('/game');
  };

  const topPad = insets.top + (Platform.OS === 'web' ? 67 : 0);
  const botPad = insets.bottom + (Platform.OS === 'web' ? 34 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: botPad }]}>
      <StatusBar style="light" />

      {/* Info button */}
      <TouchableOpacity
        style={styles.infoBtn}
        onPress={() => router.push('/privacy')}
        hitSlop={{ top: 14, right: 14, bottom: 14, left: 14 }}
        testID="info-btn"
      >
        <Ionicons name="information-circle-outline" size={22} color={FAINT} />
      </TouchableOpacity>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.tagRow}>
          <View style={styles.tagLine} />
          <Text style={styles.tagText}>Strategy · Football · Chess</Text>
        </View>
        <Text style={styles.title}>Chess{'\n'}Football</Text>
        <View style={styles.divider} />
        <Text style={styles.subtitle}>
          Move like a grandmaster.{'\n'}Score like a striker.
        </Text>
      </View>

      {/* Kit showcase */}
      <View style={styles.kitsSection}>
        <Text style={styles.kitsLabel}>Featured Clubs</Text>
        <View style={styles.kitsRow}>
          {TEAMS.map((team) => (
            <View key={team.id} style={styles.kitItem}>
              <View style={styles.kitImageWrap}>
                <Image source={team.src} style={styles.kitImage} resizeMode="contain" />
              </View>
              <Text style={styles.kitName}>{team.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.gamesPlayed}</Text>
          <Text style={styles.statLabel}>Games Played</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>4</Text>
          <Text style={styles.statLabel}>Clubs</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>3</Text>
          <Text style={styles.statLabel}>Difficulty Levels</Text>
        </View>
      </View>

      {/* Play button */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.playBtn}
          onPress={handlePlay}
          activeOpacity={0.85}
          testID="play-btn"
        >
          <Ionicons name="play" size={18} color={BG} style={styles.playIcon} />
          <Text style={styles.playBtnText}>Play Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: 32,
    justifyContent: 'space-between',
  },
  infoBtn: {
    position: 'absolute',
    top: 0,
    right: 16,
    zIndex: 10,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    paddingTop: 8,
    flex: 1,
    justifyContent: 'center',
    maxHeight: 240,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  tagLine: {
    width: 28,
    height: 1,
    backgroundColor: AMBER,
    opacity: 0.5,
  },
  tagText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: AMBER,
    fontFamily: 'Inter_700Bold',
  },
  title: {
    fontSize: 56,
    fontWeight: '700',
    color: TEXT,
    lineHeight: 52,
    letterSpacing: -1.5,
    fontFamily: 'Inter_700Bold',
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: AMBER,
    opacity: 0.35,
    marginVertical: 20,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
    color: DIM,
    lineHeight: 20,
    fontFamily: 'Inter_400Regular',
  },

  // Kits
  kitsSection: {
    marginBottom: 4,
  },
  kitsLabel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    color: FAINT,
    marginBottom: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  kitsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  kitItem: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  kitImageWrap: {
    width: 56,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 8,
    backgroundColor: CARD,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  kitImage: {
    width: 40,
    height: 52,
  },
  kitName: {
    fontSize: 8,
    fontWeight: '500',
    color: FAINT,
    letterSpacing: 0.5,
    textAlign: 'center',
    fontFamily: 'Inter_500Medium',
  },

  // Stats
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 10,
    padding: 16,
    marginVertical: 20,
    backgroundColor: CARD,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: AMBER_L,
    fontFamily: 'Inter_700Bold',
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '500',
    color: FAINT,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center',
    fontFamily: 'Inter_500Medium',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: LINE2,
  },

  // Actions
  actions: {
    paddingBottom: 8,
    gap: 10,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AMBER,
    borderRadius: 10,
    paddingVertical: 16,
    gap: 8,
    shadowColor: AMBER,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  playIcon: {
    marginRight: 2,
  },
  playBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: BG,
    fontFamily: 'Inter_700Bold',
  },
});
