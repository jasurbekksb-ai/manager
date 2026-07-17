import React, { useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { Language } from '@/constants/i18n';

const LANGUAGES: { code: Language; label: string; native: string; flag: string }[] = [
  { code: 'en', label: 'English', native: 'United States', flag: '🇺🇸' },
  { code: 'ru', label: 'Русский', native: 'Россия', flag: '🇷🇺' },
  { code: 'uz', label: "O'zbek", native: "O'zbekiston", flag: '🇺🇿' },
];

function LanguageCard({
  language,
  selected,
  onPress,
  colors,
}: {
  language: (typeof LANGUAGES)[0];
  selected: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useColors>;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  function handlePress() {
    scale.value = withSpring(0.96, {}, () => { scale.value = withSpring(1); });
    Haptics.selectionAsync();
    onPress();
  }

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        style={[
          styles.card,
          {
            backgroundColor: selected ? colors.primary + '14' : colors.card,
            borderColor: selected ? colors.primary : colors.border,
          },
        ]}
      >
        <Text style={styles.flag}>{language.flag}</Text>
        <View style={styles.cardText}>
          <Text style={[styles.cardLabel, { color: selected ? colors.primary : colors.foreground }]}>
            {language.label}
          </Text>
          <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>{language.native}</Text>
        </View>
        <View
          style={[
            styles.radio,
            { borderColor: selected ? colors.primary : colors.border },
          ]}
        >
          {selected && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function LanguageScreen() {
  const colors = useColors();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const { setLanguage, markLanguageSelected } = useApp();
  const [selected, setSelected] = useState<Language>('en');
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const gradColors: [string, string, string] = isDark
    ? ['#07111F', '#0C1E38', '#071828']
    : ['#EBF5FF', '#E0F2EF', '#F0F7FF'];

  function handleContinue() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLanguage(selected);
    markLanguageSelected();
    router.replace('/onboarding');
  }

  return (
    <LinearGradient colors={gradColors} style={styles.root} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Decorative circles */}
      <View style={[styles.circle1, { backgroundColor: colors.primary + '14' }]} />
      <View style={[styles.circle2, { backgroundColor: colors.accent + '0F' }]} />

      <View style={[styles.inner, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 32 }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.iconWrap, { backgroundColor: colors.primary + '1A', borderColor: colors.primary + '30' }]}>
            <Feather name="globe" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Choose Language</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            You can change this anytime in Settings
          </Text>
        </View>

        {/* Cards */}
        <View style={styles.cardList}>
          {LANGUAGES.map((lang) => (
            <LanguageCard
              key={lang.code}
              language={lang}
              selected={selected === lang.code}
              onPress={() => setSelected(lang.code)}
              colors={colors}
            />
          ))}
        </View>

        {/* Continue */}
        <TouchableOpacity
          style={[styles.cta, { backgroundColor: colors.primary }]}
          onPress={handleContinue}
          activeOpacity={0.85}
        >
          <Text style={[styles.ctaText, { color: colors.primaryForeground }]}>Continue</Text>
          <Feather name="arrow-right" size={20} color={colors.primaryForeground} />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  circle1: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    top: -80,
    right: -80,
  },
  circle2: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    bottom: 60,
    left: -60,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: { alignItems: 'center', gap: 12 },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    marginBottom: 8,
  },
  title: { fontSize: 30, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  cardList: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 14,
  },
  flag: { fontSize: 36 },
  cardText: { flex: 1 },
  cardLabel: { fontSize: 18, fontWeight: '700' },
  cardSub: { fontSize: 13, marginTop: 2 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 12, height: 12, borderRadius: 6 },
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
