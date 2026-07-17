import React from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp, Theme, AlarmSound } from '@/context/AppContext';
import { Language } from '@/constants/i18n';

// ── Pill selector ──────────────────────────────────────────────────────────────

function PillGroup<T extends string>({
  options,
  selected,
  onSelect,
  colors,
}: {
  options: { value: T; label: string; icon: string }[];
  selected: T;
  onSelect: (v: T) => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.pillRow}>
      {options.map((opt) => {
        const active = opt.value === selected;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.pill,
              {
                backgroundColor: active ? colors.primary : colors.muted,
                borderColor: active ? colors.primary : 'transparent',
              },
            ]}
            onPress={() => { Haptics.selectionAsync(); onSelect(opt.value); }}
          >
            <Feather
              name={opt.icon as any}
              size={14}
              color={active ? colors.primaryForeground : colors.mutedForeground}
            />
            <Text
              style={[
                styles.pillText,
                { color: active ? colors.primaryForeground : colors.mutedForeground },
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── Section ────────────────────────────────────────────────────────────────────

function Section({
  icon,
  iconColor,
  title,
  children,
  colors,
}: {
  icon: string;
  iconColor: string;
  title: string;
  children: React.ReactNode;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <View style={[styles.sectionIconWrap, { backgroundColor: iconColor + '1A' }]}>
          <Feather name={icon as any} size={14} color={iconColor} />
        </View>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>
      </View>
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

// ── Settings Screen ────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, theme, alarmSound, language, googleAccount, profile, setTheme, setAlarmSound, setLanguage, setGoogleAccount } = useApp();

  const alarmOpts: { value: AlarmSound; label: string; icon: string }[] = [
    { value: 'vibration', label: t('vibration'), icon: 'smartphone' },
    { value: 'bell', label: t('bell'), icon: 'bell' },
    { value: 'chime', label: t('chime'), icon: 'music' },
    { value: 'silent', label: t('silent'), icon: 'volume-x' },
  ];

  const themeOpts: { value: Theme; label: string; icon: string }[] = [
    { value: 'auto', label: t('themeAuto'), icon: 'sunset' },
    { value: 'light', label: t('themeLight'), icon: 'sun' },
    { value: 'dark', label: t('themeDark'), icon: 'moon' },
  ];

  const langOpts: { value: Language; label: string; icon: string }[] = [
    { value: 'en', label: '🇺🇸 English', icon: 'globe' },
    { value: 'ru', label: '🇷🇺 Русский', icon: 'globe' },
    { value: 'uz', label: "🇺🇿 O'zbek", icon: 'globe' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 90 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>{t('settingsTitle')}</Text>

        {/* Alarm */}
        <Section icon="bell" iconColor={colors.primary} title={t('alarmSound')} colors={colors}>
          <View style={styles.sectionPad}>
            <PillGroup options={alarmOpts} selected={alarmSound} onSelect={setAlarmSound} colors={colors} />
          </View>
        </Section>

        {/* Appearance */}
        <Section icon="sun" iconColor={colors.accent} title={t('appearance')} colors={colors}>
          <View style={styles.sectionPad}>
            <PillGroup options={themeOpts} selected={theme} onSelect={setTheme} colors={colors} />
          </View>
        </Section>

        {/* Language */}
        <Section icon="globe" iconColor="#818CF8" title={t('languageLabel')} colors={colors}>
          <View style={styles.sectionPad}>
            <PillGroup options={langOpts} selected={language} onSelect={setLanguage} colors={colors} />
          </View>
        </Section>

        {/* Account */}
        <Section icon="user" iconColor={colors.primary} title={t('account')} colors={colors}>
          {googleAccount ? (
            <View>
              <View style={styles.accountRow}>
                <View style={[styles.accountAvatar, { backgroundColor: '#4285F4' + '20' }]}>
                  <Feather name="check-circle" size={20} color="#4285F4" />
                </View>
                <View style={styles.accountInfo}>
                  <Text style={[styles.accountLabel, { color: colors.mutedForeground }]}>
                    {t('signedInAs')}
                  </Text>
                  <Text style={[styles.accountEmail, { color: colors.foreground }]} numberOfLines={1}>
                    {googleAccount}
                  </Text>
                </View>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <TouchableOpacity
                style={styles.signOutRow}
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  setGoogleAccount(null);
                }}
              >
                <Feather name="log-out" size={16} color={colors.destructive} />
                <Text style={[styles.signOutText, { color: colors.destructive }]}>{t('signOut')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.googleRow}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setGoogleAccount(
                  profile?.name
                    ? `${profile.name.toLowerCase().replace(/\s+/g, '.')}@gmail.com`
                    : 'user@gmail.com',
                );
              }}
              activeOpacity={0.8}
            >
              <View style={[styles.googleIcon, { backgroundColor: colors.muted }]}>
                <Text style={styles.googleG}>G</Text>
              </View>
              <Text style={[styles.googleText, { color: colors.foreground }]}>{t('signInGoogle')}</Text>
              <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </Section>

        {/* About */}
        <View style={[styles.about, { borderColor: colors.border }]}>
          <View style={[styles.aboutDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.aboutText, { color: colors.mutedForeground }]}>DayFlow v1.0  ·  Plan your 24 hours</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 6 },
  pageTitle: { fontSize: 34, fontWeight: '800', letterSpacing: -0.5, marginBottom: 10 },

  section: { gap: 8, marginBottom: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 2 },
  sectionIconWrap: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  sectionCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  sectionPad: { padding: 14 },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 22,
    borderWidth: 1.5,
  },
  pillText: { fontSize: 13, fontWeight: '600' },

  // Account
  accountRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  accountAvatar: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  accountInfo: { flex: 1 },
  accountLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.4 },
  accountEmail: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  divider: { height: 1, marginHorizontal: 14 },
  signOutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14 },
  signOutText: { fontSize: 15, fontWeight: '600' },

  googleRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  googleIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  googleG: { fontSize: 20, fontWeight: '800', color: '#4285F4' },
  googleText: { flex: 1, fontSize: 15, fontWeight: '600' },

  about: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 12 },
  aboutDot: { width: 6, height: 6, borderRadius: 3 },
  aboutText: { fontSize: 12, fontWeight: '500' },
});
