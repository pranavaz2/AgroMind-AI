import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';

export default function PrivacyPolicyScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();

  const renderBoldBullet = (key) => {
    const fullText = t(key) || '';
    if (!fullText) return null;
    const parts = fullText.split(': ');
    const label = parts[0];
    const desc = parts.slice(1).join(': ');
    return (
      <Text style={styles.bulletPoint}>
        • <Text style={styles.boldText}>{label}:</Text> {desc}
      </Text>
    );
  };

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('privacy.title')}</Text>
        <View style={{ width: theme.spacing.xl }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.lastUpdated}>{t('privacy.lastUpdated')}</Text>

        <Text style={styles.introduction}>
          {t('privacy.intro')}
        </Text>

        {/* Section 1 */}
        <Text style={styles.sectionHeading}>{t('privacy.sec1Title')}</Text>
        <Text style={styles.bodyText}>
          {t('privacy.sec1Text')}
        </Text>
        {renderBoldBullet('privacy.sec1Bullet1')}
        {renderBoldBullet('privacy.sec1Bullet2')}
        {renderBoldBullet('privacy.sec1Bullet3')}

        {/* Section 2 */}
        <Text style={styles.sectionHeading}>{t('privacy.sec2Title')}</Text>
        <Text style={styles.bodyText}>
          {t('privacy.sec2Text')}
        </Text>
        {renderBoldBullet('privacy.sec2Bullet1')}
        {renderBoldBullet('privacy.sec2Bullet2')}
        {renderBoldBullet('privacy.sec2Bullet3')}
        {renderBoldBullet('privacy.sec2Bullet4')}

        {/* Section 3 */}
        <Text style={styles.sectionHeading}>{t('privacy.sec3Title')}</Text>
        <Text style={styles.bodyText}>
          {t('privacy.sec3Text')}
        </Text>
        <Text style={styles.bulletPoint}>• {t('privacy.sec3Bullet1')}</Text>
        <Text style={styles.bulletPoint}>• {t('privacy.sec3Bullet2')}</Text>
        <Text style={styles.bulletPoint}>• {t('privacy.sec3Bullet3')}</Text>
        <Text style={styles.bulletPoint}>• {t('privacy.sec3Bullet4')}</Text>

        {/* Section 4 */}
        <Text style={styles.sectionHeading}>{t('privacy.sec4Title')}</Text>
        <Text style={styles.bodyText}>
          {t('privacy.sec4Text')}
        </Text>

        {/* Section 5 */}
        <Text style={styles.sectionHeading}>{t('privacy.sec5Title')}</Text>
        <Text style={styles.bodyText}>
          {t('privacy.sec5Text')}
        </Text>

        {/* Section 6 */}
        <Text style={styles.sectionHeading}>{t('privacy.sec6Title')}</Text>
        <Text style={styles.bodyText}>
          {t('privacy.sec6Text')}
        </Text>
        <Text style={styles.emailText}>{t('contact.emailAddress')}</Text>

        <View style={{ height: theme.spacing.xl }} />
      </ScrollView>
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
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
  },
  content: {
    padding: theme.spacing.lg,
  },
  lastUpdated: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    marginBottom: theme.spacing.sm,
  },
  introduction: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.lg,
  },
  sectionHeading: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  bodyText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.sm,
  },
  bulletPoint: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    paddingLeft: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  boldText: {
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  emailText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
    fontSize: theme.typography.size.sm,
    marginTop: theme.spacing.xs,
  },
});
