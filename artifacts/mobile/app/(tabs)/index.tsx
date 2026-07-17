import React, { useEffect, useState } from 'react';
import {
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
  };
}

function getAge(birthDate: string) {
  const b = new Date(birthDate);
  const n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return age;
}

// ── Countdown Unit ────────────────────────────────────────────────────────────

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
      <LinearGradient
        colors={[bg, accent + '30']}
        style={styles.unitBox}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={[styles.unitValue, { color: accent }]}>
          {String(value).padStart(2, '0')}
        </Text>
      </LinearGradient>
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
    const id = setInterval(() => setCd(getCountdown(profile.birthDate)), 10000);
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
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Hero profile card ─────────────────────────── */}
      <LinearGradient
        colors={[colors.primary + '28', colors.primary + '06']}
        style={[styles.heroCard, { borderColor: colors.primary + '30' }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1.5, y: 1 }}
      >
        {/* Avatar */}
        <LinearGradient
          colors={[colors.primary, colors.primary + 'CC']}
          style={styles.avatar}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.avatarText}>{initial}</Text>
        </LinearGradient>

        <View style={styles.heroInfo}>
          <Text style={[styles.heroGreeting, { color: colors.mutedForeground }]}>
            {t('hello')} 👋
          </Text>
          <Text style={[styles.heroName, { color: colors.foreground }]}>
            {profile?.name ?? t('noNameSet')}
          </Text>
          {profile && (
            <View style={styles.ageBadge}>
              <Feather name="user" size={11} color={colors.primary} />
              <Text style={[styles.ageTxt, { color: colors.primary }]}>
                {t('age')} {age} {t('years')}
              </Text>
            </View>
          )}
        </View>
      </LinearGradient>

      {/* ── Goal ──────────────────────────────────────── */}
      {profile?.goal ? (
        <View style={[styles.goalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.goalHead}>
            <LinearGradient
              colors={[colors.accent + '30', colors.accent + '10']}
              style={styles.goalIconBg}
            >
              <Feather name="star" size={13} color={colors.accent} />
            </LinearGradient>
            <Text style={[styles.goalLabel, { color: colors.mutedForeground }]}>
              {t('yourGoalLabel').toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.goalText, { color: colors.foreground }]}>
            "{profile.goal}"
          </Text>
        </View>
      ) : null}

      {/* ── Stats row ─────────────────────────────────── */}
      <View style={styles.statsRow}>
        <LinearGradient
          colors={[colors.taskColor + '20', colors.taskColor + '08']}
          style={[styles.statChip, { borderColor: colors.taskColor + '40' }]}
        >
          <Feather name="briefcase" size={15} color={colors.taskColor} />
          <Text style={[styles.statTxt, { color: colors.taskColor }]}>
            {Math.floor(workMins / 60)}h {workMins % 60}m
          </Text>
          <Text style={[styles.statSub, { color: colors.taskColor + 'AA' }]}>work</Text>
        </LinearGradient>
        <LinearGradient
          colors={[colors.breakColor + '20', colors.breakColor + '08']}
          style={[styles.statChip, { borderColor: colors.breakColor + '40' }]}
        >
          <Feather name="coffee" size={15} color={colors.breakColor} />
          <Text style={[styles.statTxt, { color: colors.breakColor }]}>
            {Math.floor(breakMins / 60)}h {breakMins % 60}m
          </Text>
          <Text style={[styles.statSub, { color: colors.breakColor + 'AA' }]}>break</Text>
        </LinearGradient>
      </View>

      {/* ── Birthday countdown ────────────────────────── */}
      {cd && (
        <View style={[styles.cdCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cdHead}>
            <View style={[styles.cdIconWrap, { backgroundColor: colors.accent + '20' }]}>
              <Feather name="gift" size={14} color={colors.accent} />
            </View>
            <Text style={[styles.cdTitle, { color: colors.foreground }]}>{t('birthdayIn')}</Text>
          </View>

          <View style={styles.cdRow}>
            <Unit value={cd.months} label={t('months')} accent={colors.primary} textColor={colors.mutedForeground} bg={colors.primary + '18'} />
            <View style={[styles.cdSep, { backgroundColor: colors.border }]} />
            <Unit value={cd.days} label={t('days')} accent={colors.primary} textColor={colors.mutedForeground} bg={colors.primary + '18'} />
            <View style={[styles.cdSep, { backgroundColor: colors.border }]} />
            <Unit value={cd.hours} label={t('hours')} accent={colors.accent} textColor={colors.mutedForeground} bg={colors.accent + '18'} />
            <View style={[styles.cdSep, { backgroundColor: colors.border }]} />
            <Unit value={cd.minutes} label={t('minutes')} accent={colors.accent} textColor={colors.mutedForeground} bg={colors.accent + '18'} />
          </View>
        </View>
      )}

      {/* ── Today's plan ──────────────────────────────── */}
      <View style={styles.planHeader}>
        <Text style={[styles.planTitle, { color: colors.mutedForeground }]}>TODAY'S PLAN</Text>
        <View style={[styles.planCountBadge, { backgroundColor: colors.primary + '18' }]}>
          <Text style={[styles.planCountTxt, { color: colors.primary }]}>
            {scheduledTasks.length} tasks
          </Text>
        </View>
      </View>

      <View style={[styles.planList, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {scheduledTasks.slice(0, 6).map((task, i) => (
          <View key={task.id}>
            {i > 0 && <View style={[styles.planDivider, { backgroundColor: colors.border }]} />}
            <View style={styles.planRow}>
              <View style={[styles.planAccent, {
                backgroundColor: task.isBreak ? colors.breakColor : colors.taskColor,
              }]} />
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
              +{scheduledTasks.length - 6} more tasks
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, gap: 14 },

  // Hero
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '800', color: '#fff' },
  heroInfo: { flex: 1, gap: 4 },
  heroGreeting: { fontSize: 13, fontWeight: '500' },
  heroName: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  ageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  ageTxt: { fontSize: 12, fontWeight: '700' },

  // Goal
  goalCard: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  goalHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goalIconBg: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  goalLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  goalText: { fontSize: 15, fontWeight: '600', fontStyle: 'italic', lineHeight: 22 },

  // Stats
  statsRow: { flexDirection: 'row', gap: 12 },
  statChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  statTxt: { fontSize: 15, fontWeight: '800' },
  statSub: { fontSize: 11, fontWeight: '600' },

  // Countdown
  cdCard: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 16 },
  cdHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  cdIconWrap: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  cdTitle: { fontSize: 15, fontWeight: '700' },
  cdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unit: { flex: 1, alignItems: 'center', gap: 6 },
  unitBox: {
    width: '90%',
    aspectRatio: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitValue: { fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  unitLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  cdSep: { width: 1, height: 36, borderRadius: 1 },

  // Plan
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  planTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  planCountBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  planCountTxt: { fontSize: 11, fontWeight: '700' },
  planList: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  planRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  planAccent: { width: 3, height: 32, borderRadius: 2 },
  planDivider: { height: 1, marginHorizontal: 12 },
  planTime: { fontSize: 12, fontWeight: '500', width: 68 },
  planName: { flex: 1, fontSize: 14, fontWeight: '600' },
  planDur: { fontSize: 12, fontWeight: '500' },
  planMore: { padding: 12, borderTopWidth: 1, alignItems: 'center' },
  planMoreTxt: { fontSize: 12, fontWeight: '500' },
});
