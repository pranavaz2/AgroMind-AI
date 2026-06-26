import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { t, currentLanguageMeta, currentLanguage, languages, setLanguage } = useLanguage();
  
  // Notification states
  const [weatherAlerts, setWeatherAlerts] = useState(true);
  const [diseaseAlerts, setDiseaseAlerts] = useState(true);
  const [reminders, setReminders] = useState(true);
  const [diagnostics, setDiagnostics] = useState(false);

  // Language modal state
  const [isLangModalVisible, setIsLangModalVisible] = useState(false);

  const handleLanguagePress = async (languageCode) => {
    await setLanguage(languageCode);
    setIsLangModalVisible(false);
  };

  const ToggleRow = ({ icon, iconColor, title, desc, value, onToggle }) => (
    <View style={styles.settingCard}>
      <View style={styles.settingInfo}>
        <View style={[styles.iconBox, { backgroundColor: `${iconColor}15` }]}>
          <Ionicons name={icon} size={22} color={iconColor} />
        </View>
        <View style={styles.textBlock}>
          <Text style={styles.settingTitle}>{title}</Text>
          <Text style={styles.settingDesc}>{desc}</Text>
        </View>
      </View>
      <TouchableOpacity
        onPress={onToggle}
        activeOpacity={0.8}
        style={styles.toggleTouchTarget}
      >
        <Ionicons
          name={value ? 'toggle' : 'toggle-outline'}
          size={40}
          color={value ? theme.colors.primary : theme.colors.border}
        />
      </TouchableOpacity>
    </View>
  );

  return (
    <ScreenContainer padded={false}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('settings.title') || 'App Settings'}</Text>
        <View style={styles.backButtonPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Language Selection Row */}
        <Text style={styles.sectionHeader}>{t('drawer.language') || 'Language'}</Text>
        <TouchableOpacity
          style={styles.languageRow}
          onPress={() => setIsLangModalVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.settingInfo}>
            <View style={[styles.iconBox, { backgroundColor: `${theme.colors.info}15` }]}>
              <Ionicons name="language-outline" size={22} color={theme.colors.info} />
            </View>
            <View style={styles.textBlock}>
              <Text style={styles.settingTitle}>{t('settings.languageTitle') || 'Preferred Language'}</Text>
              <Text style={styles.settingDesc}>
                {t('settings.languageDesc') || 'Change app labels and voice assistant defaults.'}
              </Text>
            </View>
          </View>
          <View style={styles.langValueBlock}>
            <Text style={styles.settingValue}>{currentLanguageMeta?.nativeName || 'English'}</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.colors.border} />
          </View>
        </TouchableOpacity>

        {/* Notifications Section */}
        <Text style={styles.sectionHeader}>{t('settings.notificationsTitle') || 'Notifications'}</Text>
        <Text style={styles.sectionDesc}>
          {t('settings.notificationsDesc') || 'Select which alerts you want to receive.'}
        </Text>

        <ToggleRow
          icon="thunderstorm-outline"
          iconColor={theme.colors.warning}
          title={t('settings.weatherAlerts') || 'Extreme Weather Alerts'}
          desc={t('settings.weatherAlertsDesc') || 'Get weather warnings near your farm location.'}
          value={weatherAlerts}
          onToggle={() => setWeatherAlerts(!weatherAlerts)}
        />

        <ToggleRow
          icon="warning-outline"
          iconColor={theme.colors.danger}
          title={t('settings.diseaseAlerts') || 'Disease Outbreak Alerts'}
          desc={t('settings.diseaseAlertsDesc') || 'Get alerts about disease outbreaks near your farm.'}
          value={diseaseAlerts}
          onToggle={() => setDiseaseAlerts(!diseaseAlerts)}
        />

        <ToggleRow
          icon="calendar-outline"
          iconColor={theme.colors.primary}
          title={t('settings.reminders') || 'Farming Task Reminders'}
          desc={t('settings.remindersDesc') || 'Reminders for scheduled watering, fertilization, etc.'}
          value={reminders}
          onToggle={() => setReminders(!reminders)}
        />

        {/* Developer Diagnostics (Shown only in __DEV__ builds) */}
        {__DEV__ && (
          <>
            <Text style={styles.sectionHeader}>Developer Diagnostics</Text>
            <ToggleRow
              icon="bug-outline"
              iconColor={theme.colors.textSecondary}
              title={t('settings.diagnostics') || 'Diagnostic Data Logging'}
              desc={t('settings.diagnosticsDesc') || 'Enable verbose logging of background tasks.'}
              value={diagnostics}
              onToggle={() => setDiagnostics(!diagnostics)}
            />
          </>
        )}

        <View style={{ height: theme.spacing.xl * 2 }} />
      </ScrollView>

      {/* Language Selector Modal */}
      <Modal
        animationType="fade"
        transparent
        visible={isLangModalVisible}
        onRequestClose={() => setIsLangModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.languageModal}>
            <View style={styles.languageModalHeader}>
              <View style={styles.languageModalTitleBlock}>
                <Text style={styles.languageModalTitle}>{t('language.title') || 'Select Language'}</Text>
                <Text style={styles.languageModalSub}>
                  {t('language.subtitle') || 'Choose your preferred language'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseButton}
                activeOpacity={0.8}
                onPress={() => setIsLangModalVisible(false)}
              >
                <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.languageList}>
              {languages.map((lang) => {
                const isSelected = lang.code === currentLanguage;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.languageRowModal, isSelected && styles.languageRowActive]}
                    activeOpacity={0.82}
                    onPress={() => handleLanguagePress(lang.code)}
                  >
                    <View>
                      <Text style={styles.languageNativeName}>{lang.nativeName}</Text>
                      <Text style={styles.languageLabel}>{lang.label}</Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={22} color={theme.colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
    backgroundColor: theme.colors.background,
  },
  backButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPlaceholder: {
    width: 48,
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
  },
  content: {
    padding: theme.spacing.lg,
  },
  sectionHeader: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
  },
  sectionDesc: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.md,
  },
  languageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    minHeight: 64,
  },
  langValueBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    minHeight: 74,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing.md,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
  },
  settingTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
  },
  settingDesc: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    lineHeight: 14,
    marginTop: 2,
  },
  settingValue: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
  },
  toggleTouchTarget: {
    width: 54,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  languageModal: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    overflow: 'hidden',
  },
  languageModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
  languageModalTitleBlock: {
    flex: 1,
    paddingRight: theme.spacing.md,
  },
  languageModalTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
  },
  languageModalSub: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    marginTop: 2,
  },
  modalCloseButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  languageList: {
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  languageRowModal: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: 'transparent',
    minHeight: 52,
  },
  languageRowActive: {
    backgroundColor: `${theme.colors.primary}08`,
    borderColor: `${theme.colors.primary}30`,
  },
  languageNativeName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
  },
  languageLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    marginTop: 1,
  },
});
