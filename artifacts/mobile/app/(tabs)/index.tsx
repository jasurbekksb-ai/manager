import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';

// ── Birthday countdown ────────────────────────────────────────────────────────

function getCountdown(birthDate: string) {
  const now = new Date();
  const birth = new Date(birthDate);
  const next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
  if (next <= now) next.setFullYear(now.getFullYear() + 1);
  const diff = next.getTime() - now.getTime();
  const totalSec = Math.floor(diff / 1000);
  const totalMin = Math.floor(totalSec / 60);
  const totalHrs = Math.floor(totalMin / 60);
  const totalDays = Math.floor(totalHrs / 24);
  return {
    months: Math.floor(totalDays / 30),
    days: totalDays % 30,
    hours: totalHrs % 24,
    minutes: totalMin % 60,
    seconds: totalSec % 60,
  };
}

function getAge(birthDate: string) {
  const birth = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

// ── Countdown Unit ─────────────────────────────────────────────────────────────

function CountUnit({ value, label, colors }: { value: number; label: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.countUnit}>
      <LinearGradient
        colors={[colors.primary + '28', colors.primary + '10']}
        style={styles.countBox}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={[styles.countValue, { color: colors.primary }]}>
          {String(value).padStart(2, '0')}
        </Text>
      </LinearGradient>
      <Text style={[styles.countLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

// ── Home Screen ───────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, profile, tasks, scheduledTasks } = useApp();

  const [countdown, setCountdown] = useState(
    profile ? getCountdown(profile.birthDate) : null,
  );

  useEffect(() => {
    if (!profile) return;
    const interval = setInterval(() => {
      setCountdown(getCountdown(profile.birthDate));
    }, 1000);
    return () => clearInterval(interval);
  }, [profile?.birthDate]);

  const age = profile ? getAge(profile.birthDate) : 0;
  const initial = (profile?.name ?? '?')[0]?.toUpperCase() ?? '?';
  const totalTaskMinutes = tasks.filter((t) => !t.isBreak).reduce((s, t) => s + t.durationMinutes, 0);
  const totalBreakMinutes = tasks.filter((t) => t.isBreak).reduce((s, t) => s + t.durationMinutes, 0);

  const bottomPad = insets.bottom + (Platform.OS === 'web' ? 34 : 0);
  const topPad = insets.top + (Platform.OS === 'web' ? 67 : 0);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.scroll, { paddingTop: topPad + 16, paddingBottom: bottomPad + 90 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile card */}
      <LinearGradient
        colors={[colors.primary + '28', colors.card]}
        style={[styles.profileCard, { borderColor: colors.border }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>{t('hello')},</Text>
          <Text style={[styles.profileName, { color: colors.foreground }]}>
            {profile?.name ?? t('noNameSet')}
          </Text>
          {profile && (
            <Text style={[styles.ageText, { color: colors.mutedForeground }]}>
              {t('age')}: <Text style={{ color: colors.primary, fontWeight: '700' }}>{age}</Text> {t('years')}
            </Text>
          )}
        </View>
      </LinearGradient>

      {/* Goal card */}
      {profile?.goal && (
        <View style={[styles.goalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.goalHeader}>
            <Ionicons name="star" size={18} color={colors.accent} />
            <Text style={[styles.goalLabel, { color: colors.mutedForeground }]}>{t('yourGoalLabel')}</Text>
          </View>
          <Text style={[styles.goalText, { color: colors.foreground }]}>{profile.goal}</Text>
        </View>
      )}

      {/* Plan summary */}
      <View style={styles.planRow}>
        <View style={[styles.planChip, { backgroundColor: colors.taskColor + '18', borderColor: colors.taskColor + '40' }]}>
          <Ionicons name="briefcase-outline" size={15} color={colors.taskColor} />
          <Text style={[styles.planChipText, { color: colors.taskColor }]}>
            {Math.floor(totalTaskMinutes / 60)}h {totalTaskMinutes % 60}m work
          </Text>
        </View>
        <View style={[styles.planChip, { backgroundColor: colors.breakColor + '18', borderColor: colors.breakColor + '40' }]}>
          <Ionicons name="cafe-outline" size={15} color={colors.breakColor} />
          <Text style={[styles.planChipText, { color: colors.breakColor }]}>
            {Math.floor(totalBreakMinutes / 60)}h {totalBreakMinutes % 60}m breaks
          </Text>
        </View>
      </View>

      {/* Birthday countdown */}
      {countdown && (
        <View style={[styles.countdownCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.countdownHeader}>
            <Ionicons name="gift-outline" size={18} color={colors.accent} />
            <Text style={[styles.countdownTitle, { color: colors.foreground }]}>{t('birthdayIn')}</Text>
          </View>
          <View style={styles.countdownRow}>
            <CountUnit value={countdown.months} label={t('months')} colors={colors} />
            <Text style={[styles.countSep, { color: colors.border }]}>:</Text>
            <CountUnit value={countdown.days} label={t('days')} colors={colors} />
            <Text style={[styles.countSep, { color: colors.border }]}>:</Text>
            <CountUnit value={countdown.hours} label={t('hours')} colors={colors} />
            <Text style={[styles.countSep, { color: colors.border }]}>:</Text>
            <CountUnit value={countdown.minutes} label={t('minutes')} colors={colors} />
            <Text style={[styles.countSep, { color: colors.border }]}>:</Text>
            <CountUnit value={countdown.seconds} label={t('seconds')} colors={colors} />
          </View>
        </View>
      )}

      {/* Today's task list preview */}
      <Text style={[styles.sectionHead, { color: colors.mutedForeground }]}>TODAY'S PLAN</Text>
      <View style={[styles.planPreview, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {scheduledTasks.slice(0, 5).map((task, i) => {
          const h = Math.floor(task.startMinutes / 60) % 24;
          const m = task.startMinutes % 60;
          const ampm = h < 12 ? 'AM' : 'PM';
          const dh = h % 12 === 0 ? 12 : h % 12;
          const timeStr = `${dh}:${String(m).padStart(2, '0')} ${ampm}`;
          return (
            <View key={task.id}>
              {i > 0 && <View style={[styles.planPreviewDivider, { backgroundColor: colors.border }]} />}
              <View style={styles.planPreviewRow}>
                <View style={[styles.planDot, { backgroundColor: task.isBreak ? colors.breakColor : colors.taskColor }]} />
                <Text style={[styles.planPreviewTime, { color: colors.mutedForeground }]}>{timeStr}</Text>
                <Text style={[styles.planPreviewName, { color: colors.foreground }]} numberOfLines={1}>{task.name}</Text>
                <Text style={[styles.planPreviewDur, { color: colors.mutedForeground }]}>
                  {task.durationMinutes < 60 ? `${task.durationMinutes}m` : `${Math.floor(task.durationMinutes / 60)}h`}
                </Text>
              </View>
            </View>
          );
        })}
        {scheduledTasks.length > 5 && (
          <View style={[styles.moreRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.moreTxt, { color: colors.mutedForeground }]}>
              +{scheduledTasks.length - 5} more tasks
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#fff' },
  profileInfo: { flex: 1, gap: 2 },
  greeting: { fontSize: 13 },
  profileName: { fontSize: 22, fontWeight: '700' },
  ageText: { fontSize: 13, marginTop: 2 },
  goalCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  goalLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  goalText: { fontSize: 16, fontWeight: '600', lineHeight: 22, fontStyle: 'italic' },
  planRow: { flexDirection: 'row', gap: 10 },
  planChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  planChipText: { fontSize: 12, fontWeight: '600' },
  countdownCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  countdownHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countdownTitle: { fontSize: 16, fontWeight: '700' },
  countdownRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  countUnit: { alignItems: 'center', gap: 4 },
  countBox: {
    width: 50,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countValue: { fontSize: 22, fontWeight: '700' },
  countLabel: { fontSize: 10, fontWeight: '600', letterSpacing: 0.3 },
  countSep: { fontSize: 22, fontWeight: '700', paddingBottom: 18 },
  sectionHead: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  planPreview: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  planPreviewRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  planPreviewDivider: { height: 1, marginHorizontal: 12 },
  planDot: { width: 8, height: 8, borderRadius: 4 },
  planPreviewTime: { fontSize: 12, width: 64 },
  planPreviewName: { flex: 1, fontSize: 14, fontWeight: '500' },
  planPreviewDur: { fontSize: 12 },
  moreRow: { padding: 12, borderTopWidth: 1, alignItems: 'center' },
  moreTxt: { fontSize: 12 },
});
