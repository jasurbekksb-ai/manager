import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp, ScheduledTask } from '@/context/AppContext';
import AlarmModal from '@/components/AlarmModal';

// ── Ring ──────────────────────────────────────────────────────────────────────

function ProgressRing({
  progress,
  size,
  stroke,
  color,
  trackColor,
}: {
  progress: number;
  size: number;
  stroke: number;
  color: string;
  trackColor: string;
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.max(0, Math.min(1, progress)));
  const cx = size / 2;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <SvgGradient id="ring" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="1" />
          <Stop offset="1" stopColor={color} stopOpacity="0.5" />
        </SvgGradient>
      </Defs>
      <Circle cx={cx} cy={cx} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
      <Circle
        cx={cx}
        cy={cx}
        r={r}
        stroke="url(#ring)"
        strokeWidth={stroke}
        fill="none"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        rotation="-90"
        origin={`${cx},${cx}`}
      />
    </Svg>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function pad(n: number) { return String(n).padStart(2, '0'); }
function toHHMM(totalSec: number) {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}
function timeLabel(mins: number) {
  const m = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const min = m % 60;
  const ap = h < 12 ? 'AM' : 'PM';
  const dh = h % 12 === 0 ? 12 : h % 12;
  return `${dh}:${pad(min)} ${ap}`;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function NowScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, scheduledTasks, dayStartHour, dayStartMinute, addTimeOverride } = useApp();

  const [now, setNow] = useState(new Date());
  const [alarmState, setAlarmState] = useState<{ taskId: string; taskName: string } | null>(null);
  const firedRef = useRef<Set<string>>(new Set());
  const prevIdRef = useRef<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Adjust to plan-day seconds
  const nowSec = useMemo(() => {
    const dayStart = (dayStartHour * 60 + dayStartMinute) * 60;
    const s = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    return s < dayStart ? s + 86400 : s;
  }, [now, dayStartHour, dayStartMinute]);

  const currentIdx = useMemo(
    () => scheduledTasks.findIndex((t) => nowSec >= t.startMinutes * 60 && nowSec < t.endMinutes * 60),
    [scheduledTasks, nowSec],
  );

  const currentTask: ScheduledTask | null = currentIdx >= 0 ? scheduledTasks[currentIdx] : null;
  const nextTask: ScheduledTask | null =
    currentIdx >= 0 && currentIdx + 1 < scheduledTasks.length ? scheduledTasks[currentIdx + 1] : null;

  const remainSec = currentTask ? currentTask.endMinutes * 60 - nowSec : 0;
  const totalSec = currentTask ? currentTask.durationMinutes * 60 : 1;
  const progress = Math.min(1, Math.max(0, (totalSec - remainSec) / totalSec));

  // Alarm on task transition
  useEffect(() => {
    const currId = currentTask?.id ?? null;
    const prevId = prevIdRef.current;
    if (prevId && prevId !== currId) {
      const prev = scheduledTasks.find((t) => t.id === prevId);
      if (prev?.alarmEnabled && !firedRef.current.has(prevId)) {
        firedRef.current.add(prevId);
        setAlarmState({ taskId: prevId, taskName: prev.name });
      }
    }
    prevIdRef.current = currId;
  }, [currentIdx]);

  const handleAlarmDone = useCallback(() => {
    setAlarmState(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const handleAlarmMore = useCallback((extra: number) => {
    if (!alarmState) return;
    addTimeOverride(alarmState.taskId, extra);
    const last = scheduledTasks[scheduledTasks.length - 1];
    if (last && last.id !== alarmState.taskId) addTimeOverride(last.id, -extra);
    setAlarmState(null);
  }, [alarmState, scheduledTasks, addTimeOverride]);

  const handleFinishEarly = useCallback(() => {
    if (!currentTask || remainSec <= 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const leftover = Math.ceil(remainSec / 60);
    const breaks = scheduledTasks.slice(currentIdx + 1).filter((t) => t.isBreak);
    if (breaks.length) addTimeOverride(breaks[Math.floor(Math.random() * breaks.length)].id, leftover);
    addTimeOverride(currentTask.id, -leftover);
    firedRef.current.add(currentTask.id);
  }, [currentTask, currentIdx, remainSec, scheduledTasks, addTimeOverride]);

  const handleMoreTime = useCallback((extra: number) => {
    if (!currentTask) return;
    addTimeOverride(currentTask.id, extra);
    const last = scheduledTasks[scheduledTasks.length - 1];
    if (last && last.id !== currentTask.id) addTimeOverride(last.id, -extra);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [currentTask, scheduledTasks, addTimeOverride]);

  // Clock display
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const ap = h < 12 ? 'AM' : 'PM';
  const dh = h % 12 === 0 ? 12 : h % 12;

  const accent = currentTask?.isBreak ? colors.breakColor : colors.primary;
  const ringTrack = colors.border;

  const RING = 200;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 90 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Clock ─────────────────────────────────────── */}
        <View style={styles.clockBlock}>
          <Text style={[styles.clockMain, { color: colors.foreground }]}>
            {pad(dh)}:{pad(m)}
          </Text>
          <View style={styles.clockSub}>
            <Text style={[styles.clockSec, { color: colors.mutedForeground }]}>:{pad(s)}</Text>
            <View style={[styles.ampmBadge, { backgroundColor: accent + '1A' }]}>
              <Text style={[styles.ampmText, { color: accent }]}>{ap}</Text>
            </View>
          </View>
        </View>

        {/* ── Current Task Ring ─────────────────────────── */}
        {currentTask ? (
          <View style={styles.taskSection}>
            {/* Ring + countdown */}
            <View style={styles.ringWrap}>
              <ProgressRing
                progress={progress}
                size={RING}
                stroke={12}
                color={accent}
                trackColor={ringTrack}
              />
              <View style={styles.ringInner}>
                <Text style={[styles.ringTime, { color: accent }]}>{toHHMM(remainSec)}</Text>
                <Text style={[styles.ringLabel, { color: colors.mutedForeground }]}>{t('timeRemaining')}</Text>
              </View>
            </View>

            {/* Task card */}
            <View
              style={[
                styles.taskCard,
                { backgroundColor: colors.card, borderColor: accent + '50' },
              ]}
            >
              <View style={[styles.taskBar, { backgroundColor: accent }]} />
              <View style={styles.taskBody}>
                <View style={styles.taskHeader}>
                  <View style={[styles.taskBadge, { backgroundColor: accent + '1A' }]}>
                    <Text style={[styles.taskBadgeText, { color: accent }]}>
                      {currentTask.isBreak ? t('breakLabel') : t('taskLabel')}
                    </Text>
                  </View>
                  <Text style={[styles.taskRange, { color: colors.mutedForeground }]}>
                    {timeLabel(currentTask.startMinutes)} – {timeLabel(currentTask.endMinutes)}
                  </Text>
                </View>
                <Text style={[styles.taskName, { color: colors.foreground }]}>{currentTask.name}</Text>
                {currentTask.description ? (
                  <Text style={[styles.taskDesc, { color: colors.mutedForeground }]}>
                    {currentTask.description}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* Actions */}
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.muted }]}
                onPress={handleFinishEarly}
              >
                <Feather name="zap" size={16} color={colors.mutedForeground} />
                <Text style={[styles.actionTxt, { color: colors.mutedForeground }]}>{t('finishEarly')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: accent }]}
                onPress={() => {
                  firedRef.current.add(currentTask.id);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }}
              >
                <Feather name="check-circle" size={16} color="#fff" />
                <Text style={[styles.actionTxt, { color: '#fff' }]}>{t('finishNow')}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.moreBtn, { borderColor: colors.border }]}
              onPress={() => handleMoreTime(15)}
            >
              <Feather name="clock" size={14} color={colors.mutedForeground} />
              <Text style={[styles.moreTxt, { color: colors.mutedForeground }]}>
                +15 min — {t('needMoreTime')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyBlock}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.muted }]}>
              <Feather name="moon" size={40} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('nothingNow')}</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>{t('restTime')}</Text>
          </View>
        )}

        {/* ── Next Task ─────────────────────────────────── */}
        {nextTask && (
          <View style={[styles.nextCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.nextDot, { backgroundColor: nextTask.isBreak ? colors.breakColor : colors.primary }]} />
            <View style={styles.nextBody}>
              <Text style={[styles.nextLabel, { color: colors.mutedForeground }]}>{t('nextUp')}</Text>
              <Text style={[styles.nextName, { color: colors.foreground }]}>{nextTask.name}</Text>
            </View>
            <Text style={[styles.nextTime, { color: colors.primary }]}>
              {timeLabel(nextTask.startMinutes)}
            </Text>
          </View>
        )}
      </ScrollView>

      <AlarmModal
        visible={!!alarmState}
        taskName={alarmState?.taskName ?? ''}
        onDone={handleAlarmDone}
        onNeedMoreTime={handleAlarmMore}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 18 },

  // Clock
  clockBlock: { alignItems: 'center', paddingVertical: 12, gap: 4 },
  clockMain: { fontSize: 76, fontWeight: '800', letterSpacing: -3 },
  clockSub: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -4 },
  clockSec: { fontSize: 26, fontWeight: '300', letterSpacing: -0.5 },
  ampmBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  ampmText: { fontSize: 15, fontWeight: '700' },

  // Task section
  taskSection: { gap: 14, alignItems: 'center' },
  ringWrap: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: { position: 'absolute', alignItems: 'center', gap: 2 },
  ringTime: { fontSize: 30, fontWeight: '800', letterSpacing: -1 },
  ringLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3 },

  taskCard: {
    width: '100%',
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  taskBar: { width: 5 },
  taskBody: { flex: 1, padding: 16, gap: 6 },
  taskHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  taskBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  taskBadgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  taskRange: { fontSize: 12 },
  taskName: { fontSize: 20, fontWeight: '700' },
  taskDesc: { fontSize: 13, lineHeight: 18 },

  actions: { flexDirection: 'row', gap: 12, width: '100%' },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 7,
  },
  actionTxt: { fontSize: 14, fontWeight: '600' },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  moreTxt: { fontSize: 13 },

  // Empty
  emptyBlock: { alignItems: 'center', paddingVertical: 48, gap: 16 },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 22, fontWeight: '700' },
  emptySub: { fontSize: 15 },

  // Next
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  nextDot: { width: 10, height: 10, borderRadius: 5 },
  nextBody: { flex: 1 },
  nextLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  nextName: { fontSize: 15, fontWeight: '600', marginTop: 2 },
  nextTime: { fontSize: 14, fontWeight: '700' },
});
