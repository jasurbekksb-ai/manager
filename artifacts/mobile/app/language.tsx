import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '@/context/AppContext';
import { Language } from '@/constants/i18n';

const LANGUAGES: { code: Language; label: string; sublabel: string; flag: string }[] = [
  { code: 'en', label: 'English', sublabel: 'United States', flag: '🇺🇸' },
  { code: 'ru', label: 'Русский', sublabel: 'Russia', flag: '🇷🇺' },
  { code: 'uz', label: "O'zbek", sublabel: 'Uzbekistan', flag: '🇺🇿' },
];

function LanguageOption({
  language,
  selected,
  onPress,
}: {
  language: (typeof LANGUAGES)[0];
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  function handlePress() {
    scale.value = withSpring(0.95, {}, () => {
      scale.value = withSpring(1);
    });
    Haptics.selectionAsync();
    onPress();
  }

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        style={[
          styles.langOption,
          selected && styles.langOptionSelected,
        ]}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={selected ? ['rgba(0,191,165,0.15)', 'rgba(0,191,165,0.05)'] : ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.02)']}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        <Text style={styles.flag}>{language.flag}</Text>
        <View style={styles.langTextGroup}>
          <Text style={[styles.langLabel, selected && styles.langLabelSelected]}>{language.label}</Text>
          <Text style={styles.langSublabel}>{language.sublabel}</Text>
        </View>
        <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
          {selected && <View style={styles.radioInner} />}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function LanguageScreen() {
  const { setLanguage, markLanguageSelected } = useApp();
  const [selected, setSelected] = useState<Language>('en');
  const insets = useSafeAreaInsets();
  const router = useRouter();

  function handleContinue() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLanguage(selected);
    markLanguageSelected();
    router.replace('/onboarding');
  }

  return (
    <LinearGradient
      colors={['#080D1A', '#0F1629', '#091428']}
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" />

      {/* Stars decoration */}
      {[...Array(18)].map((_, i) => (
        <View
          key={i}
          style={[
            styles.star,
            {
              top: `${(i * 17 + 5) % 85}%`,
              left: `${(i * 23 + 10) % 90}%`,
              width: i % 3 === 0 ? 3 : 2,
              height: i % 3 === 0 ? 3 : 2,
              opacity: 0.2 + (i % 5) * 0.1,
            },
          ]}
        />
      ))}

      <View style={[styles.inner, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}>
        {/* Header */}
        <View style={styles.headerGroup}>
          <View style={styles.logoCircle}>
            <Ionicons name="globe-outline" size={36} color="#00BFA5" />
          </View>
          <Text style={styles.title}>Choose Your Language</Text>
          <Text style={styles.subtitle}>You can change this later in Settings</Text>
        </View>

        {/* Language options */}
        <View style={styles.langList}>
          {LANGUAGES.map((lang) => (
            <LanguageOption
              key={lang.code}
              language={lang}
              selected={selected === lang.code}
              onPress={() => setSelected(lang.code)}
            />
          ))}
        </View>

        {/* Continue button */}
        <TouchableOpacity style={styles.continueBtn} onPress={handleContinue} activeOpacity={0.85}>
          <LinearGradient
            colors={['#00BFA5', '#007A6B']}
            style={styles.continueBtnGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.continueBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  star: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: '#fff',
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  headerGroup: {
    alignItems: 'center',
    gap: 12,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0,191,165,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,191,165,0.3)',
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#F1F5F9',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(241,245,249,0.5)',
    textAlign: 'center',
  },
  langList: {
    gap: 12,
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    gap: 16,
  },
  langOptionSelected: {
    borderColor: '#00BFA5',
  },
  flag: {
    fontSize: 32,
  },
  langTextGroup: {
    flex: 1,
  },
  langLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(241,245,249,0.7)',
  },
  langLabelSelected: {
    color: '#F1F5F9',
  },
  langSublabel: {
    fontSize: 13,
    color: 'rgba(241,245,249,0.4)',
    marginTop: 2,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#00BFA5',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#00BFA5',
  },
  continueBtn: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  continueBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  continueBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
});
