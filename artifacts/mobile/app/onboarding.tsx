import React, { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

// ── Drum Wheel Picker ─────────────────────────────────────────────────────────

const ITEM_H = 54;

function WheelPicker({
  items,
  selectedIdx,
  onSelect,
  width = 88,
}: {
  items: string[];
  selectedIdx: number;
  onSelect: (i: number) => void;
  width?: number;
}) {
  const colors = useColors();
  const [idx, setIdx] = useState(selectedIdx);
  const scrollRef = useRef<ScrollView>(null);

  return (
    <View style={{ width, height: ITEM_H * 3, overflow: 'hidden' }}>
      {/* Highlight band */}
      <View
        style={[
          styles.wheelBand,
          { borderColor: colors.primary + '60', pointerEvents: 'none' },
        ]}
      />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        contentContainerStyle={{ paddingVertical: ITEM_H }}
        onMomentumScrollEnd={(e) => {
          const newIdx = Math.max(
            0,
            Math.min(Math.round(e.nativeEvent.contentOffset.y / ITEM_H), items.length - 1),
          );
          setIdx(newIdx);
          onSelect(newIdx);
          Haptics.selectionAsync();
        }}
      >
        {items.map((item, i) => (
          <View key={i} style={{ height: ITEM_H, justifyContent: 'center', alignItems: 'center' }}>
            <Text
              style={{
                color: i === idx ? colors.primary : colors.mutedForeground,
                fontSize: i === idx ? 22 : 15,
                fontWeight: i === idx ? '700' : '400',
                opacity: Math.abs(i - idx) > 1 ? 0.35 : 1,
              }}
            >
              {item}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// ── Data ──────────────────────────────────────────────────────────────────────

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 80 }, (_, i) => String(currentYear - 10 - i));

const SLIDES = [
  { icon: 'user', color: '#00BFA5', lightColor: '#009688' },
  { icon: 'calendar', color: '#FFB300', lightColor: '#E07B00' },
  { icon: 'star', color: '#818CF8', lightColor: '#6366F1' },
];

// ── Main ──────────────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const colors = useColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { setProfile, t } = useApp();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [slide, setSlide] = useState(0);
  const [name, setName] = useState('');
  const [day, setDay] = useState(0);
  const [month, setMonth] = useState(0);
  const [year, setYear] = useState(10);
  const [goal, setGoal] = useState('');

  const opacity = useSharedValue(1);
  const translateY = useSharedValue(0);

  const slideStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  function animateTransition(cb: () => void) {
    opacity.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.ease) }, () => {
      translateY.value = 20;
      cb();
      opacity.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.ease) });
      translateY.value = withSpring(0, { damping: 16, stiffness: 200 });
    });
  }

  function goNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateTransition(() => setSlide((s) => s + 1));
    Keyboard.dismiss();
  }

  function handleDone() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const birthDate = `${parseInt(YEARS[year], 10)}-${String(month + 1).padStart(2, '0')}-${String(day + 1).padStart(2, '0')}`;
    setProfile({ name: name.trim() || 'Friend', birthDate, goal: goal.trim() });
    router.replace('/(tabs)/');
  }

  const canProceed = slide === 0 ? name.trim().length > 0 : slide === 2 ? goal.trim().length > 0 : true;
  const isLast = slide === 2;
  const slideInfo = SLIDES[slide];
  const accentColor = isDark ? slideInfo.color : slideInfo.lightColor;

  const gradColors: [string, string, string] = isDark
    ? ['#07111F', '#0C1E38', '#071828']
    : ['#F4F7FC', '#EBF5FF', '#F0F4FF'];

  return (
    <LinearGradient colors={gradColors} style={styles.root} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      {/* Decorative blob */}
      <View style={[styles.blob, { backgroundColor: accentColor + '18' }]} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View
          style={[
            styles.container,
            { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 28 },
          ]}
        >
          {/* Progress */}
          <View style={styles.progress}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[
                  styles.progressDot,
                  {
                    backgroundColor:
                      i === slide ? accentColor : i < slide ? accentColor + '50' : colors.border,
                    width: i === slide ? 28 : 8,
                  },
                ]}
              />
            ))}
          </View>

          {/* Slide content */}
          <Animated.View style={[styles.slideWrap, slideStyle]}>
            {/* Icon */}
            <View style={[styles.iconCircle, { backgroundColor: accentColor + '18', borderColor: accentColor + '35' }]}>
              <Feather name={slideInfo.icon as any} size={40} color={accentColor} />
            </View>

            {/* Slide 0: Name */}
            {slide === 0 && (
              <View style={styles.slideBody}>
                <Text style={[styles.slideTitle, { color: colors.foreground }]}>{t('whatsYourName')}</Text>
                <Text style={[styles.slideSub, { color: colors.mutedForeground }]}>{t('nameSubtitle')}</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.card,
                      borderColor: name ? accentColor + '60' : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  placeholder={t('namePlaceholder')}
                  placeholderTextColor={colors.mutedForeground}
                  value={name}
                  onChangeText={setName}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => canProceed && goNext()}
                  maxLength={40}
                />
              </View>
            )}

            {/* Slide 1: Birthday */}
            {slide === 1 && (
              <View style={styles.slideBody}>
                <Text style={[styles.slideTitle, { color: colors.foreground }]}>{t('whenWereBorn')}</Text>
                <Text style={[styles.slideSub, { color: colors.mutedForeground }]}>{t('birthdaySubtitle')}</Text>
                <View style={[styles.wheelContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.wheelCol}>
                    <Text style={[styles.wheelLabel, { color: colors.mutedForeground }]}>Day</Text>
                    <WheelPicker items={DAYS} selectedIdx={day} onSelect={setDay} width={72} />
                  </View>
                  <View style={[styles.wheelSep, { backgroundColor: colors.border }]} />
                  <View style={styles.wheelCol}>
                    <Text style={[styles.wheelLabel, { color: colors.mutedForeground }]}>Month</Text>
                    <WheelPicker items={MONTHS} selectedIdx={month} onSelect={setMonth} width={88} />
                  </View>
                  <View style={[styles.wheelSep, { backgroundColor: colors.border }]} />
                  <View style={styles.wheelCol}>
                    <Text style={[styles.wheelLabel, { color: colors.mutedForeground }]}>Year</Text>
                    <WheelPicker items={YEARS} selectedIdx={year} onSelect={setYear} width={80} />
                  </View>
                </View>
              </View>
            )}

            {/* Slide 2: Goal */}
            {slide === 2 && (
              <View style={styles.slideBody}>
                <Text style={[styles.slideTitle, { color: colors.foreground }]}>{t('yourGoal')}</Text>
                <Text style={[styles.slideSub, { color: colors.mutedForeground }]}>{t('goalSubtitle')}</Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.inputMulti,
                    {
                      backgroundColor: colors.card,
                      borderColor: goal ? accentColor + '60' : colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  placeholder={t('goalPlaceholder')}
                  placeholderTextColor={colors.mutedForeground}
                  value={goal}
                  onChangeText={setGoal}
                  multiline
                  autoFocus
                  maxLength={120}
                />
              </View>
            )}
          </Animated.View>

          {/* CTA */}
          <TouchableOpacity
            style={[
              styles.cta,
              {
                backgroundColor: canProceed ? accentColor : colors.muted,
                opacity: canProceed ? 1 : 0.7,
              },
            ]}
            onPress={isLast ? handleDone : goNext}
            disabled={!canProceed}
            activeOpacity={0.82}
          >
            <Text style={[styles.ctaText, { color: canProceed ? '#fff' : colors.mutedForeground }]}>
              {isLast ? t('letsGo') : t('next')}
            </Text>
            <Feather
              name={isLast ? 'zap' : 'arrow-right'}
              size={20}
              color={canProceed ? '#fff' : colors.mutedForeground}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  blob: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    top: -120,
    right: -100,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  progressDot: {
    height: 8,
    borderRadius: 4,
  },
  slideWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
    paddingVertical: 24,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    marginBottom: 28,
  },
  slideBody: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  slideSub: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  input: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 18,
    fontSize: 20,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  inputMulti: {
    height: 100,
    fontSize: 16,
    fontWeight: '400',
    textAlignVertical: 'top',
    textAlign: 'left',
  },
  wheelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    marginTop: 12,
    gap: 0,
  },
  wheelCol: { alignItems: 'center', gap: 4 },
  wheelLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  wheelSep: { width: 1, height: ITEM_H * 2.4, marginHorizontal: 4, borderRadius: 1 },
  wheelBand: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: ITEM_H,
    height: ITEM_H,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderRadius: 8,
    zIndex: 10,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
  },
  ctaText: { fontSize: 17, fontWeight: '700' },
});
