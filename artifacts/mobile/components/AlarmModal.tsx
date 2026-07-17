import React, { useEffect, useState } from 'react';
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
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';

interface Props {
  visible: boolean;
  taskName: string;
  onDone: () => void;
  onNeedMoreTime: (mins: number) => void;
}

export default function AlarmModal({ visible, taskName, onDone, onNeedMoreTime }: Props) {
  const colors = useColors();
  const { t, alarmSound } = useApp();
  const [phase, setPhase] = useState<'alarm' | 'more' | 'done'>('alarm');
  const [extra, setExtra] = useState('15');

  const ringScale = useSharedValue(1);
  const ringAlpha = useSharedValue(1);
  const successScale = useSharedValue(0);
  const containerScale = useSharedValue(0.85);
  const containerAlpha = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setPhase('alarm');
      setExtra('15');
      // Entrance animation
      containerScale.value = withSpring(1, { damping: 18, stiffness: 200 });
      containerAlpha.value = withTiming(1, { duration: 200 });
      // Pulsing ring
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.3, { duration: 800, easing: Easing.out(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.in(Easing.ease) }),
        ),
        -1,
      );
      ringAlpha.value = withRepeat(
        withSequence(withTiming(0.3, { duration: 800 }), withTiming(1, { duration: 800 })),
        -1,
      );
      if (alarmSound !== 'silent') {
        Vibration.vibrate([0, 500, 200, 500, 200, 500]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    } else {
      ringScale.value = 1;
      ringAlpha.value = 1;
      successScale.value = 0;
      containerScale.value = 0.85;
      containerAlpha.value = 0;
    }
  }, [visible]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringAlpha.value,
  }));
  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: containerScale.value }],
    opacity: containerAlpha.value,
  }));
  const doneStyle = useAnimatedStyle(() => ({ transform: [{ scale: successScale.value }] }));

  function handleDone() {
    Vibration.cancel();
    ringScale.value = 1;
    setPhase('done');
    successScale.value = withSpring(1, { damping: 12, stiffness: 180 });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(onDone, 1800);
  }

  function handleMoreTime() {
    const mins = parseInt(extra, 10);
    if (!isNaN(mins) && mins > 0) {
      Vibration.cancel();
      onNeedMoreTime(mins);
    }
  }

  const accent = colors.primary;

  return (
    <Modal visible={visible} transparent animationType="none">
      <View style={styles.overlay}>
        <Animated.View style={[styles.sheet, { backgroundColor: colors.card }, containerStyle]}>
          {/* Top accent bar */}
          <View style={[styles.topBar, { backgroundColor: accent }]} />

          {phase === 'alarm' && (
            <View style={styles.content}>
              {/* Pulsing icon */}
              <View style={styles.ringWrap}>
                <Animated.View style={[styles.ringOuter, { borderColor: accent }, ringStyle]} />
                <View style={[styles.ringInner, { backgroundColor: accent + '20' }]}>
                  <Feather name="bell" size={44} color={accent} />
                </View>
              </View>

              <Text style={[styles.title, { color: colors.foreground }]}>{t('timeIsUp')}</Text>
              <Text style={[styles.taskName, { color: accent }]} numberOfLines={2}>
                {taskName}
              </Text>
              <Text style={[styles.question, { color: colors.mutedForeground }]}>{t('taskComplete')}</Text>

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={[styles.btn, { borderColor: colors.border, borderWidth: 1.5 }]}
                  onPress={() => setPhase('more')}
                >
                  <Feather name="clock" size={16} color={colors.mutedForeground} />
                  <Text style={[styles.btnTxt, { color: colors.mutedForeground }]}>{t('notYet')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: accent }]}
                  onPress={handleDone}
                >
                  <Feather name="check" size={16} color={colors.primaryForeground} />
                  <Text style={[styles.btnTxt, { color: colors.primaryForeground }]}>{t('finishNow')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {phase === 'more' && (
            <View style={styles.content}>
              <View style={[styles.ringInner, { backgroundColor: colors.accent + '1A' }]}>
                <Feather name="clock" size={44} color={colors.accent} />
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>{t('howManyMore')}</Text>
              <Text style={[styles.question, { color: colors.mutedForeground }]}>
                Minutes will be added to your schedule
              </Text>

              {/* Quick picks */}
              <View style={styles.quickRow}>
                {['5', '10', '15', '30'].map((v) => (
                  <TouchableOpacity
                    key={v}
                    style={[
                      styles.quickBtn,
                      {
                        backgroundColor: extra === v ? colors.accent + '20' : colors.muted,
                        borderColor: extra === v ? colors.accent : 'transparent',
                      },
                    ]}
                    onPress={() => { setExtra(v); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.quickTxt, { color: extra === v ? colors.accent : colors.mutedForeground }]}>
                      +{v}m
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={[styles.extraInput, { borderColor: colors.accent + '60', color: colors.foreground, backgroundColor: colors.muted }]}
                keyboardType="number-pad"
                value={extra}
                onChangeText={setExtra}
                selectTextOnFocus
                maxLength={3}
              />

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={[styles.btn, { borderColor: colors.border, borderWidth: 1.5 }]}
                  onPress={() => setPhase('alarm')}
                >
                  <Text style={[styles.btnTxt, { color: colors.mutedForeground }]}>{t('cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: colors.accent }]}
                  onPress={handleMoreTime}
                >
                  <Text style={[styles.btnTxt, { color: colors.accentForeground }]}>{t('addTime')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {phase === 'done' && (
            <Animated.View style={[styles.content, styles.doneContent, doneStyle]}>
              <View style={[styles.doneCircle, { backgroundColor: accent }]}>
                <Feather name="check" size={52} color="#fff" />
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>{t('wellDone')}</Text>
              <Text style={[styles.question, { color: colors.mutedForeground }]}>{t('keepItUp')}</Text>
            </Animated.View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    paddingBottom: 36,
  },
  topBar: { height: 4, width: 40, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  content: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 14,
  },
  ringWrap: {
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  ringOuter: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2.5,
  },
  ringInner: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  taskName: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  question: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  btnRow: { flexDirection: 'row', gap: 12, width: '100%', marginTop: 6 },
  btn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnTxt: { fontSize: 15, fontWeight: '700' },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  quickTxt: { fontSize: 14, fontWeight: '700' },
  extraInput: {
    width: 110,
    height: 56,
    borderRadius: 14,
    borderWidth: 1.5,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '800',
  },
  doneContent: { paddingVertical: 24 },
  doneCircle: {
    width: 100,
    height: 100,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
});
