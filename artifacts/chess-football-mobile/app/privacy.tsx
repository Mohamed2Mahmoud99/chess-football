import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const BG = '#0a0a0a';
const CARD = '#0f0d0b';
const TEXT = '#f5f1ea';
const DIM = '#7a7168';
const FAINT = '#3a3530';
const BORDER = '#1e1c18';
const AMBER = '#c8922a';

const SECTIONS = [
  {
    title: 'Overview',
    body: 'Chess Football is an offline strategy game. The game logic runs entirely on your device. We do not operate servers, user accounts, or analytics infrastructure.',
  },
  {
    title: 'Data We Collect',
    body: 'Chess Football does not collect, store, or transmit any personal information, device identifiers, usage statistics, contacts, or location data. No user data of any kind is sent to us or any third party.',
  },
  {
    title: 'Third-Party Network Requests',
    body: 'The game loads display fonts (DM Serif Display and DM Sans) from Google Fonts (fonts.googleapis.com). This request may transmit standard network metadata such as your IP address and device User-Agent string to Google. No personal data specific to you is sent by this app. You can review Google\'s privacy practices at google.com/policies/privacy.',
  },
  {
    title: 'Local Data Storage',
    body: 'Game statistics such as the number of games played are stored locally on your device using the device\'s standard storage. This data never leaves your device and is deleted when you uninstall the app.',
  },
  {
    title: 'No Advertising or Tracking',
    body: 'Chess Football contains no advertisements, no advertising SDKs, no analytics SDKs, and no user-tracking of any kind.',
  },
  {
    title: "Children's Privacy",
    body: 'Chess Football does not collect data from any user, including children under 13. The game contains no chat features, no user accounts, and no social networking capabilities.',
  },
  {
    title: 'Changes to This Policy',
    body: 'If our privacy practices change, we will update this policy with a new effective date. Continued use of the app after changes constitutes acceptance of the updated policy.',
  },
  {
    title: 'Contact',
    body: 'If you have questions about this Privacy Policy, please contact the developer through the app store listing page.',
  },
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const topPad = insets.top + (Platform.OS === 'web' ? 67 : 0);
  const botPad = insets.bottom + (Platform.OS === 'web' ? 34 : 0);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={{ top: 12, left: 12, bottom: 12, right: 12 }}
          testID="back-btn"
        >
          <Ionicons name="chevron-back" size={24} color={TEXT} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroTagRow}>
            <View style={styles.heroTagLine} />
            <Text style={styles.heroTagText}>Chess Football · Privacy Policy</Text>
          </View>
          <Text style={styles.heroHeadline}>No data.{'\n'}No tracking.{'\n'}Just the game.</Text>
          <Text style={styles.heroDate}>Effective January 1, 2025</Text>
          <View style={styles.heroDivider} />
        </View>

        {/* Sections */}
        {SECTIONS.map((s, i) => (
          <View key={i} style={styles.section}>
            <Text style={styles.sectionNum}>{String(i + 1).padStart(2, '0')}</Text>
            <View style={styles.sectionRight}>
              <Text style={styles.sectionTitle}>{s.title}</Text>
              <Text style={styles.sectionText}>{s.body}</Text>
            </View>
          </View>
        ))}

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerLine} />
          <Text style={styles.footerText}>Chess Football · Privacy Policy · v1.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    backgroundColor: CARD,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
    color: TEXT,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.2,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 28, paddingTop: 36 },
  hero: { marginBottom: 40 },
  heroTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  heroTagLine: { width: 28, height: 1, backgroundColor: AMBER, opacity: 0.5 },
  heroTagText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: AMBER,
    fontFamily: 'Inter_700Bold',
  },
  heroHeadline: {
    fontSize: 36,
    fontWeight: '700',
    color: AMBER,
    lineHeight: 40,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  heroDate: {
    fontSize: 11,
    fontWeight: '400',
    color: FAINT,
    letterSpacing: 0.5,
    fontFamily: 'Inter_400Regular',
  },
  heroDivider: {
    width: 1,
    height: 40,
    backgroundColor: AMBER,
    opacity: 0.35,
    marginTop: 24,
  },
  section: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 28,
  },
  sectionNum: {
    fontSize: 10,
    fontWeight: '700',
    color: FAINT,
    letterSpacing: 1,
    paddingTop: 2,
    minWidth: 22,
    fontFamily: 'Inter_700Bold',
  },
  sectionRight: { flex: 1, gap: 6 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: TEXT,
    letterSpacing: 0.3,
    fontFamily: 'Inter_600SemiBold',
  },
  sectionText: {
    fontSize: 14,
    color: DIM,
    lineHeight: 22,
    fontFamily: 'Inter_400Regular',
  },
  footer: {
    marginTop: 20,
    paddingTop: 24,
    alignItems: 'center',
    gap: 12,
  },
  footerLine: { width: 48, height: 1, backgroundColor: BORDER },
  footerText: {
    fontSize: 10,
    color: FAINT,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: 'Inter_400Regular',
  },
});
