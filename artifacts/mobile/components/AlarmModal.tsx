import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';

interface AlarmModalProps {
  visible: boolean;
  taskName: string;
  onDone: () => void;
  onNeedMoreTime: (extraMinutes: number) => void;
}

export default function AlarmModal({ visible, taskName, onDone, onNeedMoreTime }: AlarmModalProps) {
  const colors = useColors();
  const { t, alarmSound } = useApp();
  const [phase, setPhase] = useState<'alarm' | 'moretime' | 'done'>('alarm');
  const [extraInput, setExtraInput] = useState('15');
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(1);
  const successScale = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setPhase('alarm');
      setExtraInput('15');
      // Pulsing ring animation
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.25, { duration: 700, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 700, easing: Easing.in(Easing.ease) }),
        ),
        -1,
      );
      ringOpacity.value = withRepeat(
        withSequence(withTiming(0.4, { duration: 700 }), withTiming(1, { duration: 700 })),
        -1,
      );
      // Trigger alarm feedback
      if (alarmSound === 'vibration' || alarmSound === 'bell' || alarmSound === 'chime') {
        Vibration.vibrate([0, 400, 200, 400, 200, 400]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    } else {
      ringScale.value = 1;
      ringOpacity.value = 1;
      successScale.value = 0;
    }
  }, [visible]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  const successStyle = useAnimatedStyle(() => ({
    transform: [{ scale: successScale.value }],
  }));

  function handleDone() {
    Vibration.cancel();
    ringScale.value = 1;
    setPhase('done');
    successScale.value = withTiming(1, { duration: 400, easing: Easing.out(Easing.back(2)) });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => {
      onDone();
    }, 1600);
  }

  function handleMoreTime() {
    const mins = parseInt(extraInput, 10);
    if (!isNaN(mins) && mins > 0) {
      Vibration.cancel();
      onNeedMoreTime(mins);
    }
  }

  const accent = colors.primary;
  const bg = colors.card;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: bg }]}>
          {phase === 'alarm' && (
            <>
              {/* Pulsing ring */}
              <View style={styles.ringWrapper}>
                <Animated.View style={[styles.ring, { borderColor: accent }, ringStyle]} />
                <View style={[styles.ringInner, { backgroundColor: accent + '22' }]}>
                  <Ionicons name="alarm-outline" size={48} color={accent} />
                </View>
              </View>

              <Text style={[styles.title, { color: colors.foreground }]}>{t('timeIsUp')}</Text>
              <Text style={[styles.taskName, { color: accent }]}>{taskName}</Text>
              <Text style={[styles.question, { color: colors.mutedForeground }]}>{t('taskComplete')}</Text>

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.button, styles.buttonOutline, { borderColor: colors.border }]}
                  onPress={() => setPhase('moretime')}
                >
                  <Ionicons name="time-outline" size={18} color={colors.mutedForeground} style={styles.btnIcon} />
                  <Text style={[styles.buttonText, { color: colors.mutedForeground }]}>{t('notYet')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.buttonFilled, { backgroundColor: accent }]}
                  onPress={handleDone}
                >
                  <Ionicons name="checkmark" size={18} color={colors.primaryForeground} style={styles.btnIcon} />
                  <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>{t('finishNow')}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {phase === 'moretime' && (
            <>
              <View style={[styles.ringInner, { backgroundColor: colors.accent + '22' }]}>
                <Ionicons name="hourglass-outline" size={48} color={colors.accent} />
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>{t('howManyMore')}</Text>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.muted }]}
                keyboardType="number-pad"
                value={extraInput}
                onChangeText={setExtraInput}
                selectTextOnFocus
                maxLength={3}
              />
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.button, styles.buttonOutline, { borderColor: colors.border }]}
                  onPress={() => setPhase('alarm')}
                >
                  <Text style={[styles.buttonText, { color: colors.mutedForeground }]}>{t('cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.buttonFilled, { backgroundColor: colors.accent }]}
                  onPress={handleMoreTime}
                >
                  <Text style={[styles.buttonText, { color: colors.accentForeground }]}>{t('addTime')}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {phase === 'done' && (
            <Animated.View style={[styles.doneContainer, successStyle]}>
              <View style={[styles.doneCircle, { backgroundColor: accent }]}>
                <Ionicons name="checkmark" size={56} color="#fff" />
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>{t('wellDone')}</Text>
              <Text style={[styles.question, { color: colors.mutedForeground }]}>{t('keepItUp')}</Text>
            </Animated.View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  container: {
    width: '100%',
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    gap: 12,
  },
  ringWrapper: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  ring: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
  },
  ringInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  taskName: {
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  question: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    width: '100%',
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonFilled: {},
  buttonOutline: {
    borderWidth: 1.5,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  btnIcon: {
    marginRight: 6,
  },
  input: {
    width: 120,
    height: 56,
    borderRadius: 14,
    borderWidth: 1.5,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
  },
  doneContainer: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  doneCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
});
