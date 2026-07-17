import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp, Theme, AlarmSound } from '@/context/AppContext';
import { Language } from '@/constants/i18n';

// ── Option Row ────────────────────────────────────────────────────────────────

function OptionRow<T extends string>({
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
    <View style={styles.optionRow}>
      {options.map((opt) => {
        const active = opt.value === selected;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.optionBtn,
              { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary + '18' : colors.card },
            ]}
            onPress={() => { Haptics.selectionAsync(); onSelect(opt.value); }}
          >
            <Ionicons name={opt.icon as any} size={16} color={active ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.optionLabel, { color: active ? colors.primary : colors.mutedForeground }]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── Section ───────────────────────────────────────────────────────────────────

function Section({ title, children, colors }: { title: string; children: React.ReactNode; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

function SettingRow({ icon, iconColor, label, children, colors, last }: {
  icon: string; iconColor: string; label: string; children: React.ReactNode;
  colors: ReturnType<typeof useColors>; last?: boolean;
}) {
  return (
    <>
      <View style={styles.settingRow}>
        <View style={[styles.settingIcon, { backgroundColor: iconColor + '20' }]}>
          <Ionicons name={icon as any} size={18} color={iconColor} />
        </View>
        <Text style={[styles.settingLabel, { color: colors.foreground }]}>{label}</Text>
        <View style={styles.settingRight}>{children}</View>
      </View>
      {!last && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
    </>
  );
}

// ── Settings Screen ───────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, theme, alarmSound, language, googleAccount, profile, setTheme, setAlarmSound, setLanguage, setGoogleAccount } = useApp();

  const bottomPad = insets.bottom + (Platform.OS === 'web' ? 34 : 0);

  const alarmOptions: { value: AlarmSound; label: string; icon: string }[] = [
    { value: 'vibration', label: t('vibration'), icon: 'phone-portrait-outline' },
    { value: 'bell', label: t('bell'), icon: 'alarm-outline' },
    { value: 'chime', label: t('chime'), icon: 'musical-notes-outline' },
    { value: 'silent', label: t('silent'), icon: 'volume-mute-outline' },
  ];

  const themeOptions: { value: Theme; label: string; icon: string }[] = [
    { value: 'auto', label: t('themeAuto'), icon: 'phone-portrait-outline' },
    { value: 'light', label: t('themeLight'), icon: 'sunny-outline' },
    { value: 'dark', label: t('themeDark'), icon: 'moon-outline' },
  ];

  const languageOptions: { value: Language; label: string; icon: string }[] = [
    { value: 'en', label: 'English', icon: 'globe-outline' },
    { value: 'ru', label: 'Русский', icon: 'globe-outline' },
    { value: 'uz', label: "O'zbek", icon: 'globe-outline' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomPad + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>{t('settingsTitle')}</Text>

        {/* Alarm */}
        <Section title={t('alarmSound')} colors={colors}>
          <View style={styles.optionPad}>
            <OptionRow
              options={alarmOptions}
              selected={alarmSound}
              onSelect={setAlarmSound}
              colors={colors}
            />
          </View>
        </Section>

        {/* Appearance */}
        <Section title={t('appearance')} colors={colors}>
          <View style={styles.optionPad}>
            <OptionRow
              options={themeOptions}
              selected={theme}
              onSelect={setTheme}
              colors={colors}
            />
          </View>
        </Section>

        {/* Language */}
        <Section title={t('languageLabel')} colors={colors}>
          <View style={styles.optionPad}>
            <OptionRow
              options={languageOptions}
              selected={language}
              onSelect={(lang) => { setLanguage(lang); }}
              colors={colors}
            />
          </View>
        </Section>

        {/* Account */}
        <Section title={t('account')} colors={colors}>
          {googleAccount ? (
            <>
              <SettingRow
                icon="checkmark-circle"
                iconColor={colors.primary}
                label={t('signedInAs')}
                colors={colors}
              >
                <Text style={[styles.accountEmail, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {googleAccount}
                </Text>
              </SettingRow>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <SettingRow icon="sync-outline" iconColor={colors.primary} label={t('syncEnabled')} colors={colors} last>
                <Ionicons name="checkmark" size={16} color={colors.primary} />
              </SettingRow>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <TouchableOpacity
                style={styles.signOutBtn}
                onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); setGoogleAccount(null); }}
              >
                <Ionicons name="log-out-outline" size={16} color={colors.destructive} />
                <Text style={[styles.signOutText, { color: colors.destructive }]}>{t('signOut')}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={styles.googleBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                // Simulate Google sign-in (real OAuth would use expo-auth-session)
                setGoogleAccount(profile?.name ? `${profile.name.toLowerCase().replace(' ', '.')}@gmail.com` : 'user@gmail.com');
              }}
              activeOpacity={0.8}
            >
              <View style={[styles.googleIcon, { backgroundColor: colors.muted }]}>
                <Ionicons name="logo-google" size={20} color="#4285F4" />
              </View>
              <Text style={[styles.googleText, { color: colors.foreground }]}>{t('signInGoogle')}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </Section>

        {/* App info */}
        <View style={styles.appInfo}>
          <Text style={[styles.appInfoText, { color: colors.mutedForeground }]}>DayFlow v1.0</Text>
          <Text style={[styles.appInfoText, { color: colors.mutedForeground }]}>Plan your 24 hours</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 4 },
  pageTitle: { fontSize: 32, fontWeight: '700', marginBottom: 16 },
  section: { gap: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, paddingLeft: 4 },
  sectionCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  optionPad: { padding: 14 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  optionLabel: { fontSize: 13, fontWeight: '500' },
  settingRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  settingIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  settingRight: { flexShrink: 1 },
  divider: { height: 1, marginHorizontal: 14 },
  accountEmail: { fontSize: 13, maxWidth: 160 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    justifyContent: 'center',
  },
  signOutText: { fontSize: 15, fontWeight: '600' },
  googleBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  googleIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  googleText: { flex: 1, fontSize: 15, fontWeight: '600' },
  appInfo: { alignItems: 'center', gap: 4, paddingVertical: 16 },
  appInfoText: { fontSize: 12 },
});
