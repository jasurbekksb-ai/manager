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
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';

// ── Wheel Picker ─────────────────────────────────────────────────────────────

const ITEM_H = 52;

function WheelPicker({
  items,
  selectedIdx,
  onSelect,
  width = 90,
}: {
  items: string[];
  selectedIdx: number;
  onSelect: (i: number) => void;
  width?: number;
}) {
  const [idx, setIdx] = useState(selectedIdx);
  const scrollRef = useRef<ScrollView>(null);

  return (
    <View style={{ width, height: ITEM_H * 3, overflow: 'hidden' }}>
      {/* Selection highlight */}
      <View
        style={[styles.wheelHighlight]}
        pointerEvents="none"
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
                color: i === idx ? '#00BFA5' : 'rgba(241,245,249,0.3)',
                fontSize: i === idx ? 24 : 16,
                fontWeight: i === idx ? '700' : '400',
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

// ── Date Data ─────────────────────────────────────────────────────────────────

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 100 }, (_, i) => String(currentYear - i));

// ── Main Component ────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const { setProfile, t } = useApp();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [slide, setSlide] = useState(0);
  const [name, setName] = useState('');
  const [day, setDay] = useState(0);
  const [month, setMonth] = useState(0);
  const [year, setYear] = useState(20); // ~20 years ago default
  const [goal, setGoal] = useState('');

  // Slide animation
  const translateX = useSharedValue(0);
  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  function goNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    translateX.value = withTiming(-40, { duration: 200, easing: Easing.out(Easing.ease) }, () => {
      translateX.value = 40;
      translateX.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.ease) });
    });
    setSlide((s) => s + 1);
    Keyboard.dismiss();
  }

  function handleDone() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const dayNum = day + 1;
    const monthNum = month + 1;
    const yearNum = parseInt(YEARS[year], 10);
    const birthDate = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    setProfile({ name: name.trim() || 'Friend', birthDate, goal: goal.trim() });
    router.replace('/(tabs)/');
  }

  const isLastSlide = slide === 2;
  const canProceed = slide === 0 ? name.trim().length > 0 : slide === 2 ? goal.trim().length > 0 : true;

  return (
    <LinearGradient
      colors={['#080D1A', '#0D1B35', '#091428']}
      style={{ flex: 1 }}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Stars */}
      {[...Array(14)].map((_, i) => (
        <View
          key={i}
          style={[
            styles.star,
            {
              top: `${(i * 19 + 7) % 80}%`,
              left: `${(i * 27 + 5) % 92}%`,
              opacity: 0.15 + (i % 4) * 0.08,
              width: i % 4 === 0 ? 3 : 2,
              height: i % 4 === 0 ? 3 : 2,
            },
          ]}
        />
      ))}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
          {/* Progress dots */}
          <View style={styles.dots}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[styles.dot, i === slide && styles.dotActive, i < slide && styles.dotDone]}
              />
            ))}
          </View>

          <Animated.View style={[styles.slideContainer, slideStyle]}>
            {/* Slide 1: Name */}
            {slide === 0 && (
              <View style={styles.slide}>
                <View style={[styles.iconCircle, { backgroundColor: 'rgba(0,191,165,0.12)' }]}>
                  <Ionicons name="person-outline" size={44} color="#00BFA5" />
                </View>
                <Text style={styles.slideTitle}>{t('whatsYourName')}</Text>
                <Text style={styles.slideSubtitle}>{t('nameSubtitle')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={t('namePlaceholder')}
                  placeholderTextColor="rgba(241,245,249,0.3)"
                  value={name}
                  onChangeText={setName}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => canProceed && goNext()}
                  maxLength={40}
                />
              </View>
            )}

            {/* Slide 2: Birthday */}
            {slide === 1 && (
              <View style={styles.slide}>
                <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,179,0,0.12)' }]}>
                  <Ionicons name="calendar-outline" size={44} color="#FFB300" />
                </View>
                <Text style={styles.slideTitle}>{t('whenWereBorn')}</Text>
                <Text style={styles.slideSubtitle}>{t('birthdaySubtitle')}</Text>

                <View style={styles.wheelRow}>
                  {/* Day */}
                  <View style={styles.wheelGroup}>
                    <Text style={styles.wheelLabel}>Day</Text>
                    <WheelPicker items={DAYS} selectedIdx={day} onSelect={setDay} width={76} />
                  </View>
                  <View style={styles.wheelDivider} />
                  {/* Month */}
                  <View style={styles.wheelGroup}>
                    <Text style={styles.wheelLabel}>Month</Text>
                    <WheelPicker items={MONTHS} selectedIdx={month} onSelect={setMonth} width={82} />
                  </View>
                  <View style={styles.wheelDivider} />
                  {/* Year */}
                  <View style={styles.wheelGroup}>
                    <Text style={styles.wheelLabel}>Year</Text>
                    <WheelPicker items={YEARS} selectedIdx={year} onSelect={setYear} width={84} />
                  </View>
                </View>
              </View>
            )}

            {/* Slide 3: Goal */}
            {slide === 2 && (
              <View style={styles.slide}>
                <View style={[styles.iconCircle, { backgroundColor: 'rgba(99,102,241,0.12)' }]}>
                  <Ionicons name="star-outline" size={44} color="#6366F1" />
                </View>
                <Text style={styles.slideTitle}>{t('yourGoal')}</Text>
                <Text style={styles.slideSubtitle}>{t('goalSubtitle')}</Text>
                <TextInput
                  style={[styles.input, styles.inputGoal]}
                  placeholder={t('goalPlaceholder')}
                  placeholderTextColor="rgba(241,245,249,0.3)"
                  value={goal}
                  onChangeText={setGoal}
                  multiline
                  autoFocus
                  maxLength={120}
                />
              </View>
            )}
          </Animated.View>

          {/* CTA Button */}
          <TouchableOpacity
            style={[styles.cta, !canProceed && styles.ctaDisabled]}
            onPress={isLastSlide ? handleDone : goNext}
            disabled={!canProceed}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={canProceed ? ['#00BFA5', '#007A6B'] : ['#2D3748', '#2D3748']}
              style={styles.ctaGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.ctaText}>{isLastSlide ? t('letsGo') : t('next')}</Text>
              <Ionicons name={isLastSlide ? 'rocket-outline' : 'arrow-forward'} size={20} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  star: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: '#fff',
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  dotActive: {
    width: 24,
    backgroundColor: '#00BFA5',
  },
  dotDone: {
    backgroundColor: 'rgba(0,191,165,0.4)',
  },
  slideContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  slide: {
    alignItems: 'center',
    gap: 16,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#F1F5F9',
    textAlign: 'center',
  },
  slideSubtitle: {
    fontSize: 15,
    color: 'rgba(241,245,249,0.5)',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1.5,
    borderColor: 'rgba(0,191,165,0.25)',
    borderRadius: 16,
    padding: 18,
    fontSize: 20,
    color: '#F1F5F9',
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  inputGoal: {
    fontSize: 16,
    fontWeight: '400',
    height: 100,
    textAlignVertical: 'top',
    textAlign: 'left',
  },
  wheelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginTop: 8,
    gap: 4,
  },
  wheelGroup: {
    alignItems: 'center',
    gap: 6,
  },
  wheelLabel: {
    fontSize: 11,
    color: 'rgba(241,245,249,0.4)',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  wheelHighlight: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: ITEM_H,
    height: ITEM_H,
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: 'rgba(0,191,165,0.4)',
    borderRadius: 8,
    zIndex: 10,
  },
  wheelDivider: {
    width: 1,
    height: ITEM_H * 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 4,
    alignSelf: 'center',
  },
  cta: {
    borderRadius: 18,
    overflow: 'hidden',
    marginTop: 16,
  },
  ctaDisabled: {
    opacity: 0.5,
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
});
