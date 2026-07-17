import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp, Task } from '@/context/AppContext';
import TaskCard from '@/components/TaskCard';

// ── Time picker for wake-up time ─────────────────────────────────────────────

function TimePickerRow({ hour, minute, onHourChange, onMinuteChange, label, colors }: {
  hour: number; minute: number;
  onHourChange: (h: number) => void;
  onMinuteChange: (m: number) => void;
  label: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.timePickerRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Ionicons name="sunny-outline" size={18} color={colors.accent} />
      <Text style={[styles.timePickerLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.timePickerControls}>
        <TouchableOpacity onPress={() => onHourChange((hour - 1 + 24) % 24)} style={styles.tpBtn}>
          <Ionicons name="chevron-down" size={14} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.tpVal, { color: colors.foreground }]}>{String(hour).padStart(2, '0')}</Text>
        <TouchableOpacity onPress={() => onHourChange((hour + 1) % 24)} style={styles.tpBtn}>
          <Ionicons name="chevron-up" size={14} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.tpColon, { color: colors.mutedForeground }]}>:</Text>
        <TouchableOpacity onPress={() => onMinuteChange((minute - 15 + 60) % 60)} style={styles.tpBtn}>
          <Ionicons name="chevron-down" size={14} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.tpVal, { color: colors.foreground }]}>{String(minute).padStart(2, '0')}</Text>
        <TouchableOpacity onPress={() => onMinuteChange((minute + 15) % 60)} style={styles.tpBtn}>
          <Ionicons name="chevron-up" size={14} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Task Form Modal ───────────────────────────────────────────────────────────

interface TaskFormProps {
  visible: boolean;
  initial: Partial<Task>;
  isEdit: boolean;
  onSave: (task: Omit<Task, 'id'>) => void;
  onDelete?: () => void;
  onClose: () => void;
}

function TaskFormModal({ visible, initial, isEdit, onSave, onDelete, onClose }: TaskFormProps) {
  const colors = useColors();
  const { t } = useApp();
  const [name, setName] = useState(initial.name ?? '');
  const [duration, setDuration] = useState(String(initial.durationMinutes ?? 60));
  const [description, setDescription] = useState(initial.description ?? '');
  const [isBreak, setIsBreak] = useState(initial.isBreak ?? false);
  const [alarmEnabled, setAlarmEnabled] = useState(initial.alarmEnabled ?? true);

  React.useEffect(() => {
    if (visible) {
      setName(initial.name ?? '');
      setDuration(String(initial.durationMinutes ?? 60));
      setDescription(initial.description ?? '');
      setIsBreak(initial.isBreak ?? false);
      setAlarmEnabled(initial.alarmEnabled ?? true);
    }
  }, [visible]);

  function handleSave() {
    const dur = parseInt(duration, 10);
    if (!name.trim() || isNaN(dur) || dur <= 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave({
      name: name.trim(),
      durationMinutes: dur,
      description: description.trim(),
      isBreak,
      alarmEnabled,
    });
  }

  const accentColor = isBreak ? colors.breakColor : colors.taskColor;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.formModal, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={[styles.formHeader, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.formHeaderBtn}>
            <Ionicons name="close" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.formTitle, { color: colors.foreground }]}>
            {isEdit ? t('editTask') : t('addTask')}
          </Text>
          <TouchableOpacity onPress={handleSave} style={styles.formHeaderBtn}>
            <Text style={[styles.formSaveText, { color: accentColor }]}>{t('save')}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.formBody} keyboardShouldPersistTaps="handled">
          {/* Name */}
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: colors.mutedForeground }]}>{t('taskName')}</Text>
            <TextInput
              style={[styles.formInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              placeholder={t('taskNamePlaceholder')}
              placeholderTextColor={colors.mutedForeground}
              value={name}
              onChangeText={setName}
              maxLength={60}
            />
          </View>

          {/* Duration */}
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: colors.mutedForeground }]}>{t('durationMin')}</Text>
            <View style={styles.durationRow}>
              <TouchableOpacity
                style={[styles.durBtn, { backgroundColor: colors.muted }]}
                onPress={() => setDuration(String(Math.max(5, (parseInt(duration, 10) || 60) - 5)))}
              >
                <Ionicons name="remove" size={18} color={colors.foreground} />
              </TouchableOpacity>
              <TextInput
                style={[styles.durationInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                keyboardType="number-pad"
                value={duration}
                onChangeText={setDuration}
                maxLength={4}
                textAlign="center"
              />
              <TouchableOpacity
                style={[styles.durBtn, { backgroundColor: colors.muted }]}
                onPress={() => setDuration(String((parseInt(duration, 10) || 60) + 5))}
              >
                <Ionicons name="add" size={18} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            {/* Quick presets */}
            <View style={styles.presetRow}>
              {[15, 30, 45, 60, 90, 120].map((min) => (
                <TouchableOpacity
                  key={min}
                  style={[styles.presetBtn, { backgroundColor: duration === String(min) ? accentColor : colors.muted }]}
                  onPress={() => setDuration(String(min))}
                >
                  <Text style={[styles.presetTxt, { color: duration === String(min) ? '#fff' : colors.mutedForeground }]}>
                    {min < 60 ? `${min}m` : `${min / 60}h`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Description */}
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: colors.mutedForeground }]}>{t('descriptionLabel')}</Text>
            <TextInput
              style={[styles.formInput, styles.formInputMulti, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              placeholder={t('descriptionPlaceholder')}
              placeholderTextColor={colors.mutedForeground}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              maxLength={200}
            />
          </View>

          {/* Toggles */}
          <View style={[styles.toggleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <View style={[styles.toggleIcon, { backgroundColor: colors.breakColor + '20' }]}>
                  <Ionicons name="cafe-outline" size={16} color={colors.breakColor} />
                </View>
                <Text style={[styles.toggleLabel, { color: colors.foreground }]}>{t('isBreakTime')}</Text>
              </View>
              <Switch
                value={isBreak}
                onValueChange={setIsBreak}
                trackColor={{ false: colors.border, true: colors.breakColor + '80' }}
                thumbColor={isBreak ? colors.breakColor : colors.mutedForeground}
              />
            </View>
            <View style={[styles.toggleDivider, { backgroundColor: colors.border }]} />
            <View style={styles.toggleRow}>
              <View style={styles.toggleLeft}>
                <View style={[styles.toggleIcon, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="alarm-outline" size={16} color={colors.primary} />
                </View>
                <Text style={[styles.toggleLabel, { color: colors.foreground }]}>{t('enableAlarm')}</Text>
              </View>
              <Switch
                value={alarmEnabled}
                onValueChange={setAlarmEnabled}
                trackColor={{ false: colors.border, true: colors.primary + '80' }}
                thumbColor={alarmEnabled ? colors.primary : colors.mutedForeground}
              />
            </View>
          </View>

          {/* Delete */}
          {isEdit && onDelete && (
            <TouchableOpacity
              style={[styles.deleteBtn, { borderColor: colors.destructive + '40' }]}
              onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); onDelete(); }}
            >
              <Ionicons name="trash-outline" size={16} color={colors.destructive} />
              <Text style={[styles.deleteTxt, { color: colors.destructive }]}>{t('delete')}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Plan Screen ───────────────────────────────────────────────────────────────

export default function PlanScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, scheduledTasks, tasks, dayStartHour, dayStartMinute, setDayStart, addTask, updateTask, deleteTask, moveTaskUp, moveTaskDown } = useApp();

  const [formVisible, setFormVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const totalMinutes = tasks.reduce((sum, t) => sum + t.durationMinutes, 0);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalMins = totalMinutes % 60;

  function openAdd() {
    setEditingTask(null);
    setFormVisible(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setFormVisible(true);
  }

  function handleSave(partial: Omit<Task, 'id'>) {
    if (editingTask) {
      updateTask(editingTask.id, partial);
    } else {
      addTask(partial);
    }
    setFormVisible(false);
  }

  function handleDelete() {
    if (editingTask) {
      deleteTask(editingTask.id);
      setFormVisible(false);
    }
  }

  const bottomPad = insets.bottom + (Platform.OS === 'web' ? 34 : 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <FlatList
        data={scheduledTasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: bottomPad + 90, paddingTop: 12 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <TimePickerRow
              hour={dayStartHour}
              minute={dayStartMinute}
              onHourChange={(h) => setDayStart(h, dayStartMinute)}
              onMinuteChange={(m) => setDayStart(dayStartHour, m)}
              label={t('wakeUpTime')}
              colors={colors}
            />
            <View style={[styles.statsRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name="hourglass-outline" size={16} color={colors.primary} />
              <Text style={[styles.statsText, { color: colors.mutedForeground }]}>
                {t('totalHours')}: <Text style={{ color: colors.foreground, fontWeight: '700' }}>
                  {totalHours > 0 ? `${totalHours}h ` : ''}{totalMins > 0 ? `${totalMins}m` : ''}
                </Text>
                {totalMinutes === 1440 ? '  (24h)' : ''}
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="calendar-outline" size={56} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{t('emptyPlan')}</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>{t('emptyPlanSub')}</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TaskCard
            task={item}
            index={index}
            totalCount={scheduledTasks.length}
            onEdit={() => openEdit(tasks.find((t) => t.id === item.id)!)}
            onDelete={() => deleteTask(item.id)}
            onMoveUp={() => { Haptics.selectionAsync(); moveTaskUp(item.id); }}
            onMoveDown={() => { Haptics.selectionAsync(); moveTaskDown(item.id); }}
          />
        )}
      />

      {/* FAB */}
      <TouchableOpacity style={[styles.fab, { backgroundColor: colors.primary }]} onPress={openAdd} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color={colors.primaryForeground} />
      </TouchableOpacity>

      <TaskFormModal
        visible={formVisible}
        initial={editingTask ?? {}}
        isEdit={!!editingTask}
        onSave={handleSave}
        onDelete={editingTask ? handleDelete : undefined}
        onClose={() => setFormVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  listHeader: { paddingHorizontal: 16, gap: 10, paddingBottom: 4 },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  timePickerLabel: { flex: 1, fontSize: 14, fontWeight: '500' },
  timePickerControls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tpBtn: { padding: 4 },
  tpVal: { fontSize: 22, fontWeight: '700', minWidth: 30, textAlign: 'center' },
  tpColon: { fontSize: 22, fontWeight: '400' },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  statsText: { fontSize: 14 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 100,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  // Modal form
  formModal: { flex: 1 },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  formHeaderBtn: { padding: 4, minWidth: 44 },
  formTitle: { fontSize: 17, fontWeight: '700' },
  formSaveText: { fontSize: 16, fontWeight: '700', textAlign: 'right' },
  formBody: { padding: 20, gap: 20, paddingBottom: 40 },
  formGroup: { gap: 8 },
  formLabel: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  formInput: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    fontSize: 16,
  },
  formInputMulti: { height: 90, textAlignVertical: 'top' },
  durationRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  durBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  durationInput: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 24,
    fontWeight: '700',
    height: 54,
  },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  presetBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  presetTxt: { fontSize: 13, fontWeight: '600' },
  toggleCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  toggleLabel: { fontSize: 16, fontWeight: '500' },
  toggleDivider: { height: 1, marginHorizontal: 16 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    marginTop: 8,
  },
  deleteTxt: { fontSize: 15, fontWeight: '600' },
});
