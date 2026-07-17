import React, { useEffect, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';

// ── Birthday helpers ──────────────────────────────────────────────────────────

function nextBirthday(birthDate: string) {
  const now = new Date();
  const b = new Date(birthDate);
  const next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
  if (next <= now) next.setFullYear(now.getFullYear() + 1);
  return next;
}

function getCountdown(birthDate: string) {
  const diff = nextBirthday(birthDate).getTime() - Date.now();
  const s = Math.floor(diff / 1000);
  return {
    months: Math.floor(s / (30 * 86400)),
    days: Math.floor((s % (30 * 86400)) / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

function getAge(birthDate: string) {
  const b = new Date(birthDate);
  const n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return age;
}

// ── Countdown Unit ─────────────────────────────────────────────────────────────

function Unit({
  value,
  label,
  accent,
  textColor,
  bg,
}: {
  value: number;
  label: string;
  accent: string;
  textColor: string;
  bg: string;
}) {
  return (
    <View style={styles.unit}>
      <View style={[styles.unitBox, { backgroundColor: bg }]}>
        <Text style={[styles.unitValue, { color: accent }]}>{String(value).padStart(2, '0')}</Text>
      </View>
      <Text style={[styles.unitLabel, { color: textColor }]}>{label}</Text>
    </View>
  );
}

// ── Home Screen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, profile, tasks, scheduledTasks } = useApp();

  const [cd, setCd] = useState(profile ? getCountdown(profile.birthDate) : null);

  useEffect(() => {
    if (!profile) return;
    setCd(getCountdown(profile.birthDate));
    const id = setInterval(() => setCd(getCountdown(profile.birthDate)), 1000);
    return () => clearInterval(id);
  }, [profile?.birthDate]);

  const age = profile ? getAge(profile.birthDate) : 0;
  const initial = (profile?.name ?? '?')[0]?.toUpperCase() ?? '?';
  const workMins = tasks.filter((t) => !t.isBreak).reduce((s, t) => s + t.durationMinutes, 0);
  const breakMins = tasks.filter((t) => t.isBreak).reduce((s, t) => s + t.durationMinutes, 0);

  function toTime(mins: number) {
    const m = ((mins % 1440) + 1440) % 1440;
    const h = Math.floor(m / 60);
    const min = m % 60;
    const ap = h < 12 ? 'AM' : 'PM';
    const dh = h % 12 === 0 ? 12 : h % 12;
    return `${dh}:${String(min).padStart(2, '0')} ${ap}`;
  }

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 90 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Profile card ─────────────────────────────── */}
      <LinearGradient
        colors={[colors.primary + '22', colors.card]}
        style={[styles.profileCard, { borderColor: colors.border }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1.2, y: 1 }}
      >
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            {t('hello')} 👋
          </Text>
          <Text style={[styles.profileName, { color: colors.foreground }]}>
            {profile?.name ?? t('noNameSet')}
          </Text>
          {profile && (
            <Text style={[styles.ageRow, { color: colors.mutedForeground }]}>
              {t('age')}{' '}
              <Text style={{ color: colors.primary, fontWeight: '700' }}>{age}</Text>{' '}
              {t('years')}
            </Text>
          )}
        </View>
      </LinearGradient>

      {/* ── Goal ─────────────────────────────────────── */}
      {profile?.goal ? (
        <View style={[styles.goalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.goalHead}>
            <View style={[styles.goalIconWrap, { backgroundColor: colors.accent + '1A' }]}>
              <Feather name="star" size={14} color={colors.accent} />
            </View>
            <Text style={[styles.goalHeadText, { color: colors.mutedForeground }]}>
              {t('yourGoalLabel').toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.goalText, { color: colors.foreground }]}>"{profile.goal}"</Text>
        </View>
      ) : null}

      {/* ── Stats chips ─────────────────────────────── */}
      <View style={styles.chips}>
        <View style={[styles.chip, { backgroundColor: colors.taskColor + '18', borderColor: colors.taskColor + '35' }]}>
          <Feather name="briefcase" size={14} color={colors.taskColor} />
          <Text style={[styles.chipTxt, { color: colors.taskColor }]}>
            {Math.floor(workMins / 60)}h {workMins % 60}m work
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: colors.breakColor + '18', borderColor: colors.breakColor + '35' }]}>
          <Feather name="coffee" size={14} color={colors.breakColor} />
          <Text style={[styles.chipTxt, { color: colors.breakColor }]}>
            {Math.floor(breakMins / 60)}h {breakMins % 60}m break
          </Text>
        </View>
      </View>

      {/* ── Birthday countdown ───────────────────────── */}
      {cd && (
        <View style={[styles.countCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.countHead}>
            <Feather name="gift" size={16} color={colors.accent} />
            <Text style={[styles.countTitle, { color: colors.foreground }]}>{t('birthdayIn')}</Text>
          </View>
          <View style={styles.countRow}>
            <Unit value={cd.months} label={t('months')} accent={colors.primary} textColor={colors.mutedForeground} bg={colors.primary + '18'} />
            <Text style={[styles.dot, { color: colors.border }]}>·</Text>
            <Unit value={cd.days} label={t('days')} accent={colors.primary} textColor={colors.mutedForeground} bg={colors.primary + '18'} />
            <Text style={[styles.dot, { color: colors.border }]}>·</Text>
            <Unit value={cd.hours} label={t('hours')} accent={colors.primary} textColor={colors.mutedForeground} bg={colors.primary + '18'} />
            <Text style={[styles.dot, { color: colors.border }]}>·</Text>
            <Unit value={cd.minutes} label={t('minutes')} accent={colors.accent} textColor={colors.mutedForeground} bg={colors.accent + '18'} />
            <Text style={[styles.dot, { color: colors.border }]}>·</Text>
            <Unit value={cd.seconds} label={t('seconds')} accent={colors.accent} textColor={colors.mutedForeground} bg={colors.accent + '18'} />
          </View>
        </View>
      )}

      {/* ── Today's plan ─────────────────────────────── */}
      <View style={styles.planHeader}>
        <Text style={[styles.planHeadText, { color: colors.mutedForeground }]}>TODAY'S PLAN</Text>
        <Text style={[styles.planCount, { color: colors.primary }]}>{scheduledTasks.length} tasks</Text>
      </View>

      <View style={[styles.planList, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {scheduledTasks.slice(0, 6).map((task, i) => (
          <View key={task.id}>
            {i > 0 && <View style={[styles.planDivider, { backgroundColor: colors.border }]} />}
            <View style={styles.planRow}>
              <View style={[styles.planDot, { backgroundColor: task.isBreak ? colors.breakColor : colors.taskColor }]} />
              <Text style={[styles.planTime, { color: colors.mutedForeground }]}>
                {toTime(task.startMinutes)}
              </Text>
              <Text style={[styles.planName, { color: colors.foreground }]} numberOfLines={1}>
                {task.name}
              </Text>
              <Text style={[styles.planDur, { color: colors.mutedForeground }]}>
                {task.durationMinutes < 60
                  ? `${task.durationMinutes}m`
                  : `${Math.floor(task.durationMinutes / 60)}h`}
              </Text>
            </View>
          </View>
        ))}
        {scheduledTasks.length > 6 && (
          <View style={[styles.planMore, { borderTopColor: colors.border }]}>
            <Text style={[styles.planMoreTxt, { color: colors.mutedForeground }]}>
              +{scheduledTasks.length - 6} more
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 14 },

  // Profile
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 30, fontWeight: '800', color: '#fff' },
  profileInfo: { flex: 1, gap: 3 },
  greeting: { fontSize: 13, fontWeight: '500' },
  profileName: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  ageRow: { fontSize: 13, marginTop: 2 },

  // Goal
  goalCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  goalHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goalIconWrap: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  goalHeadText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  goalText: { fontSize: 16, fontWeight: '600', fontStyle: 'italic', lineHeight: 24 },

  // Chips
  chips: { flexDirection: 'row', gap: 10 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipTxt: { fontSize: 12, fontWeight: '600' },

  // Countdown
  countCard: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 18 },
  countHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countTitle: { fontSize: 16, fontWeight: '700' },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  unit: { alignItems: 'center', gap: 5 },
  unitBox: {
    width: 48,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitValue: { fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  unitLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' },
  dot: { fontSize: 20, fontWeight: '700', marginBottom: 20 },

  // Plan list
  planHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planHeadText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  planCount: { fontSize: 12, fontWeight: '600' },
  planList: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  planRow: { flexDirection: 'row', alignItems: 'center', padding: 13, gap: 10 },
  planDivider: { height: 1, marginHorizontal: 13 },
  planDot: { width: 9, height: 9, borderRadius: 5 },
  planTime: { fontSize: 12, fontWeight: '500', width: 66 },
  planName: { flex: 1, fontSize: 14, fontWeight: '600' },
  planDur: { fontSize: 12 },
  planMore: { padding: 12, borderTopWidth: 1, alignItems: 'center' },
  planMoreTxt: { fontSize: 12, fontWeight: '500' },
});
