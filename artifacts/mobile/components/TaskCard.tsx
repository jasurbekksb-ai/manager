import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, ScheduledTask } from '@/context/AppContext';

function minutesToTime(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60) % 24;
  const min = m % 60;
  const ap = h < 12 ? 'AM' : 'PM';
  const dh = h % 12 === 0 ? 12 : h % 12;
  return `${dh}:${String(min).padStart(2, '0')} ${ap}`;
}

interface Props {
  task: ScheduledTask;
  index: number;
  totalCount: number;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isActive?: boolean;
}

export default function TaskCard({ task, index, totalCount, onEdit, onDelete, onMoveUp, onMoveDown, isActive = false }: Props) {
  const colors = useColors();
  const { t } = useApp();

  const accent = task.isBreak ? colors.breakColor : colors.taskColor;
  const hours = Math.floor(task.durationMinutes / 60);
  const mins = task.durationMinutes % 60;
  const durLabel = hours > 0 ? `${hours}h${mins > 0 ? ` ${mins}m` : ''}` : `${mins}m`;

  const cardStyle = [
    styles.card,
    {
      backgroundColor: colors.card,
      borderColor: isActive ? accent : colors.border,
      ...Platform.select({
        ios: {
          shadowColor: colors.shadow,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: isActive ? 0.18 : 0.07,
          shadowRadius: 8,
        },
        android: { elevation: isActive ? 4 : 1 },
        default: {},
      }),
    },
  ];

  return (
    <View style={cardStyle}>
      {/* Accent strip */}
      <View style={[styles.strip, { backgroundColor: accent }]} />

      <View style={styles.body}>
        {/* Top row */}
        <View style={styles.topRow}>
          <View style={styles.topLeft}>
            <View style={[styles.badge, { backgroundColor: accent + '1C' }]}>
              <Text style={[styles.badgeText, { color: accent }]}>
                {task.isBreak ? t('breakLabel') : t('taskLabel')}
              </Text>
            </View>
            {task.alarmEnabled && (
              <View style={[styles.badge, { backgroundColor: colors.primary + '18' }]}>
                <Feather name="bell" size={10} color={colors.primary} />
              </View>
            )}
          </View>
          <Text style={[styles.timeRange, { color: colors.mutedForeground }]}>
            {minutesToTime(task.startMinutes)} – {minutesToTime(task.endMinutes)}
          </Text>
        </View>

        {/* Name */}
        <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
          {task.name}
        </Text>

        {/* Description */}
        {task.description ? (
          <Text style={[styles.desc, { color: colors.mutedForeground }]} numberOfLines={1}>
            {task.description}
          </Text>
        ) : null}

        {/* Bottom row */}
        <View style={styles.bottomRow}>
          <View style={[styles.durChip, { backgroundColor: colors.muted }]}>
            <Feather name="clock" size={11} color={colors.mutedForeground} />
            <Text style={[styles.durText, { color: colors.mutedForeground }]}>{durLabel}</Text>
          </View>
          <View style={styles.btnRow}>
            <TouchableOpacity
              onPress={onMoveUp}
              disabled={index === 0}
              style={[styles.iconBtn, { backgroundColor: colors.muted, opacity: index === 0 ? 0.35 : 1 }]}
            >
              <Feather name="chevron-up" size={14} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onMoveDown}
              disabled={index === totalCount - 1}
              style={[styles.iconBtn, { backgroundColor: colors.muted, opacity: index === totalCount - 1 ? 0.35 : 1 }]}
            >
              <Feather name="chevron-down" size={14} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onEdit} style={[styles.iconBtn, { backgroundColor: colors.primary + '18' }]}>
              <Feather name="edit-2" size={13} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDelete} style={[styles.iconBtn, { backgroundColor: colors.destructive + '14' }]}>
              <Feather name="trash-2" size={13} color={colors.destructive} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 5,
    borderWidth: 1,
    overflow: 'hidden',
  },
  strip: { width: 5 },
  body: { flex: 1, padding: 13, gap: 5 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  badgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  timeRange: { fontSize: 11, fontWeight: '500' },
  name: { fontSize: 15, fontWeight: '700', marginTop: 1 },
  desc: { fontSize: 12, lineHeight: 17 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  durChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  durText: { fontSize: 11, fontWeight: '600' },
  btnRow: { flexDirection: 'row', gap: 5 },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
