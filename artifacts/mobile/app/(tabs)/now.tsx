import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp, ScheduledTask } from '@/context/AppContext';
import AlarmModal from '@/components/AlarmModal';

// ── Progress Ring ─────────────────────────────────────────────────────────────

function ProgressRing({
  progress,
  size = 220,
  strokeWidth = 14,
  color,
  bg,
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color: string;
  bg: string;
}) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(1, Math.max(0, progress)));
  const cx = size / 2;
  const cy = size / 2;
  return (
    <Svg width={size} height={size}>
      <Circle cx={cx} cy={cy} r={r} stroke={bg} strokeWidth={strokeWidth} fill="none" />
      <Circle
        cx={cx} cy={cy} r={r}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        rotation="-90"
        origin={`${cx},${cy}`}
      />
    </Svg>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function padZ(n: number) { return String(n).padStart(2, '0'); }

function formatSeconds(s: number) {
  const total = Math.max(0, s);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  return h > 0 ? `${padZ(h)}:${padZ(m)}:${padZ(sec)}` : `${padZ(m)}:${padZ(sec)}`;
}

function minutesToTimeStr(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h < 12 ? 'AM' : 'PM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${String(min).padStart(2, '0')} ${ampm}`;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function NowScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, scheduledTasks, dayStartHour, dayStartMinute, addTimeOverride } = useApp();

  const [now, setNow] = useState(new Date());
  const [alarmState, setAlarmState] = useState<{ taskId: string; taskName: string } | null>(null);
  const alarmFiredRef = useRef<Set<string>>(new Set());

  // Live clock tick
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Current time in seconds since midnight, adjusted for day plan
  const adjustedNowSec = useMemo(() => {
    const dayStartSec = (dayStartHour * 60 + dayStartMinute) * 60;
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    return nowSec < dayStartSec ? nowSec + 86400 : nowSec;
  }, [now, dayStartHour, dayStartMinute]);

  // Find current task index
  const currentIdx = useMemo(() => {
    return scheduledTasks.findIndex(
      (t) => adjustedNowSec >= t.startMinutes * 60 && adjustedNowSec < t.endMinutes * 60,
    );
  }, [scheduledTasks, adjustedNowSec]);

  const currentTask: ScheduledTask | null = currentIdx >= 0 ? scheduledTasks[currentIdx] : null;
  const nextTask: ScheduledTask | null =
    currentIdx >= 0 && currentIdx < scheduledTasks.length - 1
      ? scheduledTasks[currentIdx + 1]
      : null;

  const remainingSeconds = currentTask
    ? currentTask.endMinutes * 60 - adjustedNowSec
    : 0;

  const totalTaskSeconds = currentTask ? currentTask.durationMinutes * 60 : 1;
  const elapsedSeconds = totalTaskSeconds - remainingSeconds;
  const progress = Math.min(1, Math.max(0, elapsedSeconds / totalTaskSeconds));

  // Alarm trigger: detect task boundary
  const prevIdRef = useRef<string | null>(null);
  useEffect(() => {
    // When we transition away from a task that had alarm enabled
    const prevId = prevIdRef.current;
    const currId = currentTask?.id ?? null;
    if (prevId && prevId !== currId) {
      const prevTask = scheduledTasks.find((t) => t.id === prevId);
      if (prevTask?.alarmEnabled && !alarmFiredRef.current.has(prevId)) {
        alarmFiredRef.current.add(prevId);
        setAlarmState({ taskId: prevId, taskName: prevTask.name });
      }
    }
    prevIdRef.current = currId;
  }, [currentIdx]);

  const handleAlarmDone = useCallback(() => {
    setAlarmState(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const handleAlarmMoreTime = useCallback(
    (extra: number) => {
      if (!alarmState) return;
      // Add time to the task
      addTimeOverride(alarmState.taskId, extra);
      // Shorten last task (sleep) by same amount
      const lastTask = scheduledTasks[scheduledTasks.length - 1];
      if (lastTask && lastTask.id !== alarmState.taskId) {
        addTimeOverride(lastTask.id, -extra);
      }
      setAlarmState(null);
    },
    [alarmState, scheduledTasks, addTimeOverride],
  );

  const handleFinishEarly = useCallback(() => {
    if (!currentTask || remainingSeconds <= 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const leftoverMins = Math.ceil(remainingSeconds / 60);
    // Add leftover to a random break task after current
    const breakTasks = scheduledTasks.slice(currentIdx + 1).filter((t) => t.isBreak);
    if (breakTasks.length > 0) {
      const pick = breakTasks[Math.floor(Math.random() * breakTasks.length)];
      addTimeOverride(pick.id, leftoverMins);
    }
    // Shorten current task so it ends now
    addTimeOverride(currentTask.id, -leftoverMins);
    alarmFiredRef.current.add(currentTask.id);
  }, [currentTask, currentIdx, remainingSeconds, scheduledTasks, addTimeOverride]);

  const handleNeedMoreTime = useCallback(
    (extra: number) => {
      if (!currentTask) return;
      addTimeOverride(currentTask.id, extra);
      const lastTask = scheduledTasks[scheduledTasks.length - 1];
      if (lastTask && lastTask.id !== currentTask.id) {
        addTimeOverride(lastTask.id, -extra);
      }
    },
    [currentTask, scheduledTasks, addTimeOverride],
  );

  const accentColor = currentTask?.isBreak ? colors.breakColor : colors.taskColor;
  const ringBg = colors.border;

  // Clock string
  const hours = now.getHours();
  const mins = now.getMinutes();
  const secs = now.getSeconds();
  const ampm = hours < 12 ? 'AM' : 'PM';
  const displayH = hours % 12 === 0 ? 12 : hours % 12;
  const clockStr = `${padZ(displayH)}:${padZ(mins)}`;

  const bottomPad = insets.bottom + (Platform.OS === 'web' ? 34 : 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomPad + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Big clock */}
        <View style={styles.clockRow}>
          <Text style={[styles.clock, { color: colors.foreground }]}>{clockStr}</Text>
          <Text style={[styles.ampm, { color: colors.mutedForeground }]}>{ampm}</Text>
          <Text style={[styles.seconds, { color: colors.mutedForeground }]}>{padZ(secs)}</Text>
        </View>

        {/* Progress ring + current task info */}
        {currentTask ? (
          <View style={styles.centerBlock}>
            <View style={styles.ringContainer}>
              <ProgressRing
                progress={progress}
                size={220}
                strokeWidth={14}
                color={accentColor}
                bg={ringBg}
              />
              <View style={styles.ringContent}>
                <Text style={[styles.timeLeft, { color: accentColor }]}>
                  {formatSeconds(remainingSeconds)}
                </Text>
                <Text style={[styles.timeLeftLabel, { color: colors.mutedForeground }]}>{t('timeRemaining')}</Text>
              </View>
            </View>

            {/* Task details */}
            <LinearGradient
              colors={[colors.card, colors.card]}
              style={[styles.taskCard, { borderColor: accentColor + '40' }]}
            >
              <View style={[styles.taskTypeBar, { backgroundColor: accentColor }]} />
              <View style={styles.taskCardBody}>
                <Text style={[styles.taskCardLabel, { color: colors.mutedForeground }]}>{t('currentTask')}</Text>
                <Text style={[styles.taskCardName, { color: colors.foreground }]}>{currentTask.name}</Text>
                {currentTask.description ? (
                  <Text style={[styles.taskCardDesc, { color: colors.mutedForeground }]}>{currentTask.description}</Text>
                ) : null}
                <Text style={[styles.taskTime, { color: accentColor }]}>
                  {minutesToTimeStr(currentTask.startMinutes)} – {minutesToTimeStr(currentTask.endMinutes)}
                </Text>
              </View>
            </LinearGradient>

            {/* Action buttons */}
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.muted }]}
                onPress={handleFinishEarly}
              >
                <Ionicons name="flash-outline" size={18} color={colors.mutedForeground} />
                <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>{t('finishEarly')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  alarmFiredRef.current.add(currentTask.id);
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }}
              >
                <Ionicons name="checkmark-circle-outline" size={18} color={colors.primaryForeground} />
                <Text style={[styles.actionBtnText, { color: colors.primaryForeground }]}>{t('finishNow')}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.moreTimeBtn, { borderColor: colors.border }]}
              onPress={() => handleNeedMoreTime(15)}
            >
              <Ionicons name="time-outline" size={16} color={colors.mutedForeground} />
              <Text style={[styles.moreTimeTxt, { color: colors.mutedForeground }]}>+15 min — {t('needMoreTime')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.noTaskBlock}>
            <Ionicons name="moon-outline" size={56} color={colors.mutedForeground} />
            <Text style={[styles.noTaskTitle, { color: colors.foreground }]}>{t('nothingNow')}</Text>
            <Text style={[styles.noTaskSub, { color: colors.mutedForeground }]}>{t('restTime')}</Text>
          </View>
        )}

        {/* Next task */}
        {nextTask && (
          <View style={[styles.nextCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="arrow-forward-circle-outline" size={18} color={colors.mutedForeground} />
            <View style={styles.nextCardText}>
              <Text style={[styles.nextLabel, { color: colors.mutedForeground }]}>{t('nextUp')}</Text>
              <Text style={[styles.nextName, { color: colors.foreground }]}>{nextTask.name}</Text>
            </View>
            <Text style={[styles.nextTime, { color: colors.primary }]}>
              {minutesToTimeStr(nextTask.startMinutes)}
            </Text>
          </View>
        )}
      </ScrollView>

      <AlarmModal
        visible={!!alarmState}
        taskName={alarmState?.taskName ?? ''}
        onDone={handleAlarmDone}
        onNeedMoreTime={handleAlarmMoreTime}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, gap: 20 },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  clock: { fontSize: 56, fontWeight: '700', letterSpacing: -1 },
  ampm: { fontSize: 18, fontWeight: '600', paddingBottom: 10 },
  seconds: { fontSize: 24, fontWeight: '400', paddingBottom: 6 },
  centerBlock: { alignItems: 'center', gap: 16 },
  ringContainer: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringContent: { position: 'absolute', alignItems: 'center' },
  timeLeft: { fontSize: 36, fontWeight: '700' },
  timeLeftLabel: { fontSize: 12, marginTop: 2 },
  taskCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  taskTypeBar: { width: 5 },
  taskCardBody: { flex: 1, padding: 16, gap: 4 },
  taskCardLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  taskCardName: { fontSize: 20, fontWeight: '700' },
  taskCardDesc: { fontSize: 13 },
  taskTime: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  actionsRow: { flexDirection: 'row', gap: 12, width: '100%' },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 6,
  },
  actionBtnText: { fontSize: 14, fontWeight: '600' },
  moreTimeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  moreTimeTxt: { fontSize: 13 },
  noTaskBlock: { alignItems: 'center', paddingVertical: 48, gap: 12 },
  noTaskTitle: { fontSize: 24, fontWeight: '700' },
  noTaskSub: { fontSize: 15 },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  nextCardText: { flex: 1 },
  nextLabel: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
  nextName: { fontSize: 15, fontWeight: '600' },
  nextTime: { fontSize: 14, fontWeight: '700' },
});
