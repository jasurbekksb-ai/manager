import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, ScheduledTask } from '@/context/AppContext';

function minutesToTime(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60) % 24;
  const min = m % 60;
  const ampm = h < 12 ? 'AM' : 'PM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${min.toString().padStart(2, '0')} ${ampm}`;
}

interface TaskCardProps {
  task: ScheduledTask;
  index: number;
  totalCount: number;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isActive?: boolean;
}

export default function TaskCard({
  task,
  index,
  totalCount,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  isActive = false,
}: TaskCardProps) {
  const colors = useColors();
  const { t } = useApp();

  const accentColor = task.isBreak ? colors.breakColor : colors.taskColor;
  const typeLabel = task.isBreak ? t('breakLabel') : t('taskLabel');
  const startTime = minutesToTime(task.startMinutes);
  const endTime = minutesToTime(task.endMinutes);
  const hours = Math.floor(task.durationMinutes / 60);
  const mins = task.durationMinutes % 60;
  const durationLabel = hours > 0 ? `${hours}h ${mins > 0 ? `${mins}m` : ''}` : `${mins}m`;

  return (
    <View style={[
      styles.card,
      { backgroundColor: colors.card, borderColor: isActive ? accentColor : colors.border },
      isActive && { borderWidth: 1.5 },
    ]}>
      {/* Left accent bar */}
      <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

      <View style={styles.content}>
        {/* Header row */}
        <View style={styles.headerRow}>
          <View style={[styles.typeBadge, { backgroundColor: accentColor + '22' }]}>
            <Text style={[styles.typeLabel, { color: accentColor }]}>{typeLabel}</Text>
          </View>
          <View style={styles.timeContainer}>
            <Ionicons name="time-outline" size={12} color={colors.mutedForeground} />
            <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
              {startTime} – {endTime}
            </Text>
          </View>
        </View>

        {/* Task name */}
        <Text style={[styles.taskName, { color: colors.foreground }]} numberOfLines={1}>
          {task.name}
        </Text>

        {/* Description */}
        {task.description ? (
          <Text style={[styles.description, { color: colors.mutedForeground }]} numberOfLines={1}>
            {task.description}
          </Text>
        ) : null}

        {/* Footer row */}
        <View style={styles.footerRow}>
          <View style={styles.footerLeft}>
            <View style={[styles.durationBadge, { backgroundColor: colors.muted }]}>
              <Ionicons name="hourglass-outline" size={11} color={colors.mutedForeground} />
              <Text style={[styles.durationText, { color: colors.mutedForeground }]}>{durationLabel}</Text>
            </View>
            {task.alarmEnabled && (
              <View style={[styles.durationBadge, { backgroundColor: colors.primary + '18' }]}>
                <Ionicons name="alarm-outline" size={11} color={colors.primary} />
              </View>
            )}
          </View>

          <View style={styles.actions}>
            <TouchableOpacity onPress={onMoveUp} disabled={index === 0} style={styles.actionBtn}>
              <Ionicons name="chevron-up" size={16} color={index === 0 ? colors.border : colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onMoveDown} disabled={index === totalCount - 1} style={styles.actionBtn}>
              <Ionicons name="chevron-down" size={16} color={index === totalCount - 1 ? colors.border : colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onEdit} style={styles.actionBtn}>
              <Ionicons name="pencil-outline" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDelete} style={styles.actionBtn}>
              <Ionicons name="trash-outline" size={16} color={colors.destructive} />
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
    borderRadius: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    overflow: 'hidden',
    borderWidth: 1,
  },
  accentBar: {
    width: 4,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
  },
  content: {
    flex: 1,
    padding: 12,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  timeText: {
    fontSize: 11,
  },
  taskName: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
  },
  description: {
    fontSize: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  footerLeft: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  durationText: {
    fontSize: 11,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: 2,
  },
  actionBtn: {
    padding: 6,
  },
});
