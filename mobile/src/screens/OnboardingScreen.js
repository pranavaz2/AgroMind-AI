/**
 * OnboardingScreen
 * ─────────────────
 * Three-slide onboarding shown only on first app launch.
 * Stored in AsyncStorage so it never shows again after completion.
 *
 * Slide 1 — Welcome & overview
 * Slide 2 — Request location permission (with farmer-friendly explanation)
 * Slide 3 — Language preference
 */

import { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';
import { theme } from '../constants/theme';
import { SUPPORTED_LANGUAGES } from '../localization/translations';
import { useLanguage } from '../context/LanguageContext';

const { width } = Dimensions.get('window');
const ONBOARDING_KEY = 'agromind_onboarding_done';

const SLIDES = [
  {
    id: 'welcome',
    icon: 'leaf',
    iconColor: theme.colors.primary,
    gradient: [theme.colors.primaryDark + '40', theme.colors.background],
    title: 'Welcome to\nAgroMind AI',
    subtitle:
      'Your intelligent farming companion — scan crop diseases, get weather alerts, talk to an AI farming assistant, and connect with other farmers.',
    features: [
      { icon: 'scan-outline', label: 'Instant disease detection' },
      { icon: 'chatbubble-ellipses-outline', label: 'AI farming assistant' },
      { icon: 'people-outline', label: 'Farmer community' },
    ],
  },
  {
    id: 'location',
    icon: 'location',
    iconColor: theme.colors.info,
    gradient: ['#0C1A2E', theme.colors.background],
    title: 'Know Your\nField\'s Weather',
    subtitle:
      'AgroMind uses your location to show live weather, rain forecasts, and disease-risk alerts for your exact farm location.',
    features: [
      { icon: 'rainy-outline', label: 'Rain & irrigation alerts' },
      { icon: 'thermometer-outline', label: 'Temperature & humidity' },
      { icon: 'warning-outline', label: 'Disease-risk conditions' },
    ],
    action: 'grantLocation',
  },
  {
    id: 'language',
    icon: 'language',
    iconColor: theme.colors.warning,
    gradient: ['#1A1400', theme.colors.background],
    title: 'Choose Your\nLanguage',
    subtitle:
      'AgroMind speaks your language. The AI assistant will respond in your preferred language.',
    action: 'pickLanguage',
  },
];

export default function OnboardingScreen({ onDone }) {
  const { currentLanguage, setLanguage } = useLanguage();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [locationGranted, setLocationGranted] = useState(false);
  const [selectedLang, setSelectedLang] = useState(currentLanguage);
  const flatListRef = useRef(null);

  async function goNext() {
    if (currentSlide < SLIDES.length - 1) {
      const next = currentSlide + 1;
      setCurrentSlide(next);
      flatListRef.current?.scrollToIndex({ index: next, animated: true });
    } else {
      // Finish onboarding
      console.log('[Onboarding] Get Started clicked.');
      try {
        if (selectedLang !== currentLanguage) {
          console.log('[Onboarding] Setting language:', selectedLang);
          await setLanguage(selectedLang);
        }
        console.log('[Onboarding] Saving onboarding flag to SecureStore');
        await SecureStore.setItemAsync(ONBOARDING_KEY, 'true');
        console.log('[Onboarding] SecureStore save successful, calling onDone');
        onDone?.();
      } catch (err) {
        console.error('[Onboarding] Error in completion:', err);
      }
    }
  }

  async function handleGrantLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setLocationGranted(status === 'granted');
    setTimeout(goNext, 400);
  }

  const slide = SLIDES[currentSlide];

  return (
    <View style={styles.container}>
      <LinearGradient colors={slide.gradient} style={StyleSheet.absoluteFill} />

      {/* Slides (horizontal scroll, gesture-disabled — controlled by buttons) */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            {/* Icon badge */}
            <View style={[styles.iconBadge, { borderColor: item.iconColor + '40' }]}>
              <LinearGradient
                colors={[item.iconColor + '25', item.iconColor + '08']}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name={item.icon} size={52} color={item.iconColor} />
            </View>

            {/* Title + subtitle */}
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>

            {/* Feature pills */}
            {item.features && (
              <View style={styles.features}>
                {item.features.map((f) => (
                  <View key={f.label} style={styles.featurePill}>
                    <Ionicons name={f.icon} size={16} color={item.iconColor} />
                    <Text style={styles.featureLabel}>{f.label}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Language picker for slide 3 */}
            {item.action === 'pickLanguage' && (
              <View style={styles.langGrid}>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.langBtn, selectedLang === lang.code && styles.langBtnActive]}
                    onPress={() => setSelectedLang(lang.code)}
                    activeOpacity={0.75}
                  >
                    {selectedLang === lang.code && (
                      <Ionicons name="checkmark-circle" size={14} color={theme.colors.primary} style={{ marginRight: 6 }} />
                    )}
                    <Text style={[styles.langBtnText, selectedLang === lang.code && styles.langBtnTextActive]}>
                      {lang.nativeName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}
      />

      {/* Bottom controls */}
      <View style={styles.footer}>
        {/* Dot indicators */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === currentSlide && styles.dotActive]} />
          ))}
        </View>

        {/* CTA Button */}
        {slide.action === 'grantLocation' ? (
          <View style={styles.btnGroup}>
            <TouchableOpacity onPress={handleGrantLocation} style={styles.primaryBtnOuter} activeOpacity={0.85}>
              <LinearGradient colors={[theme.colors.info, '#1565A0']} style={styles.primaryBtn}>
                <Ionicons name="location-outline" size={18} color="#fff" />
                <Text style={styles.primaryBtnText}>
                  {locationGranted ? 'Location Granted ✓' : 'Allow Location Access'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity onPress={goNext} style={styles.skipBtn}>
              <Text style={styles.skipText}>Skip for now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={goNext} style={styles.primaryBtnOuter} activeOpacity={0.85}>
            <LinearGradient colors={[theme.colors.primary, theme.colors.primaryDark]} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>
                {currentSlide === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
              </Text>
              <Ionicons name="arrow-forward" size={18} color={theme.colors.background} />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export { ONBOARDING_KEY };

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingTop: 60 },
  iconBadge: { width: 120, height: 120, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1, marginBottom: 32, overflow: 'hidden' },
  title: { fontSize: 34, fontWeight: '900', color: theme.colors.text, textAlign: 'center', lineHeight: 42, letterSpacing: -0.5, marginBottom: 16 },
  subtitle: { fontSize: 15, color: theme.colors.textMuted, textAlign: 'center', lineHeight: 23, marginBottom: 32 },
  features: { width: '100%', gap: 10 },
  featurePill: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.colors.glass, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  featureLabel: { color: theme.colors.text, fontSize: 14, fontWeight: '500' },
  langGrid: { width: '100%', gap: 10 },
  langBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.glass, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  langBtnActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryDark + '20' },
  langBtnText: { fontSize: 15, color: theme.colors.textMuted, fontWeight: '500' },
  langBtnTextActive: { color: theme.colors.text, fontWeight: '700' },
  footer: { paddingHorizontal: 24, paddingBottom: 40, gap: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.border },
  dotActive: { width: 24, backgroundColor: theme.colors.primary },
  primaryBtnOuter: { borderRadius: theme.radius.md, overflow: 'hidden' },
  primaryBtn: { height: theme.layout.buttonHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryBtnText: { color: theme.colors.background, fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  btnGroup: { gap: 10 },
  skipBtn: { alignItems: 'center', paddingVertical: 8 },
  skipText: { color: theme.colors.textMuted, fontSize: 13 },
});
