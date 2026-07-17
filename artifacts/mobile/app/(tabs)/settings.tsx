import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp, Theme, AlarmSound } from '@/context/AppContext';
import { Language } from '@/constants/i18n';

// ── Option selector ───────────────────────────────────────────────────────────

function OptionGroup<T extends string>({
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
    <View>
      {options.map((opt, i) => {
        const active = opt.value === selected;
        return (
          <View key={opt.value}>
            {i > 0 && <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />}
            <TouchableOpacity
              style={styles.optRow}
              onPress={() => { Haptics.selectionAsync(); onSelect(opt.value); }}
              activeOpacity={0.7}
            >
              <View style={[
                styles.optIcon,
                { backgroundColor: active ? colors.primary + '20' : colors.muted },
              ]}>
                <Feather
                  name={opt.icon as any}
                  size={15}
                  color={active ? colors.primary : colors.mutedForeground}
                />
              </View>
              <Text style={[
                styles.optLabel,
                { color: active ? colors.foreground : colors.mutedForeground, fontWeight: active ? '700' : '500' },
              ]}>
                {opt.label}
              </Text>
              {active && (
                <View style={[styles.optCheck, { backgroundColor: colors.primary }]}>
                  <Feather name="check" size={11} color={colors.primaryForeground} />
                </View>
              )}
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

// ── Section ───────────────────────────────────────────────────────────────────

function Section({
  icon,
  iconBg,
  title,
  children,
  colors,
}: {
  icon: string;
  iconBg: string;
  title: string;
  children: React.ReactNode;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <LinearGradient colors={[iconBg, iconBg + '80']} style={styles.sectionIcon}>
          <Feather name={icon as any} size={13} color="#fff" />
        </LinearGradient>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
          {title.toUpperCase()}
        </Text>
      </View>
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

// ── Settings Screen ───────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    t, theme, alarmSound, language, googleAccount, profile,
    setTheme, setAlarmSound, setLanguage, setGoogleAccount,
  } = useApp();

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
    { value: 'en', label: '🇺🇸  English', icon: 'globe' },
    { value: 'ru', label: '🇷🇺  Русский', icon: 'globe' },
    { value: 'uz', label: "🇺🇿  O'zbek", icon: 'globe' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>
          {t('settingsTitle')}
        </Text>

        {/* Alarm */}
        <Section icon="bell" iconBg={colors.primary} title={t('alarmSound')} colors={colors}>
          <OptionGroup options={alarmOpts} selected={alarmSound} onSelect={setAlarmSound} colors={colors} />
        </Section>

        {/* Appearance */}
        <Section icon="sun" iconBg={colors.accent} title={t('appearance')} colors={colors}>
          <OptionGroup options={themeOpts} selected={theme} onSelect={setTheme} colors={colors} />
        </Section>

        {/* Language */}
        <Section icon="globe" iconBg="#6366F1" title={t('languageLabel')} colors={colors}>
          <OptionGroup options={langOpts} selected={language} onSelect={setLanguage} colors={colors} />
        </Section>

        {/* Account */}
        <Section icon="user" iconBg="#3B82F6" title={t('account')} colors={colors}>
          {googleAccount ? (
            <View>
              <View style={styles.accountRow}>
                <View style={[styles.gAvatar, { backgroundColor: '#4285F4' + '20' }]}>
                  <Text style={styles.gAvatarTxt}>G</Text>
                </View>
                <View style={styles.accountInfo}>
                  <Text style={[styles.accountLabel, { color: colors.mutedForeground }]}>
                    {t('signedInAs')}
                  </Text>
                  <Text style={[styles.accountEmail, { color: colors.foreground }]} numberOfLines={1}>
                    {googleAccount}
                  </Text>
                </View>
                <Feather name="check-circle" size={18} color={colors.primary} />
              </View>
              <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
              <TouchableOpacity
                style={styles.signOutRow}
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  setGoogleAccount(null);
                }}
              >
                <Feather name="log-out" size={15} color={colors.destructive} />
                <Text style={[styles.signOutTxt, { color: colors.destructive }]}>{t('signOut')}</Text>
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
              <View style={[styles.gAvatar, { backgroundColor: '#4285F4' + '20' }]}>
                <Text style={styles.gAvatarTxt}>G</Text>
              </View>
              <Text style={[styles.googleTxt, { color: colors.foreground }]}>{t('signInGoogle')}</Text>
              <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </Section>

        {/* About */}
        <View style={styles.about}>
          <View style={[styles.aboutDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.aboutTxt, { color: colors.mutedForeground }]}>
            DayFlow v1.0  ·  Plan your 24 hours
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, gap: 8 },
  pageTitle: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5, marginBottom: 8 },

  section: { gap: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 2 },
  sectionIcon: { width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  sectionCard: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },

  rowDivider: { height: 1, marginHorizontal: 16 },
  optRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  optIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  optLabel: { flex: 1, fontSize: 15 },
  optCheck: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },

  // Account
  accountRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  gAvatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  gAvatarTxt: { fontSize: 18, fontWeight: '800', color: '#4285F4' },
  accountInfo: { flex: 1 },
  accountLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3 },
  accountEmail: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  signOutRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14 },
  signOutTxt: { fontSize: 15, fontWeight: '700' },
  googleRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  googleTxt: { flex: 1, fontSize: 15, fontWeight: '600' },

  about: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 4,
  },
  aboutDot: { width: 5, height: 5, borderRadius: 3 },
  aboutTxt: { fontSize: 12, fontWeight: '500' },
});
