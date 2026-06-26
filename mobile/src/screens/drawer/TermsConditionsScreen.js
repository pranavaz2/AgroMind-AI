import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';

export default function TermsConditionsScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('terms.title')}</Text>
        <View style={{ width: theme.spacing.xl }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.lastUpdated}>{t('terms.lastUpdated')}</Text>

        <Text style={styles.introduction}>
          {t('terms.intro')}
        </Text>

        {/* Section 1 */}
        <Text style={styles.sectionHeading}>{t('terms.sec1Title')}</Text>
        <Text style={styles.bodyText}>
          {t('terms.sec1Text')}
        </Text>

        {/* Section 2 */}
        <Text style={styles.sectionHeading}>{t('terms.sec2Title')}</Text>
        <View style={styles.warningBox}>
          <Ionicons name="warning-outline" size={20} color={theme.colors.warning} />
          <Text style={styles.warningText}>
            {t('terms.sec2Warning')}
          </Text>
        </View>
        <Text style={styles.bodyText}>
          {t('terms.sec2Text')}
        </Text>

        {/* Section 3 */}
        <Text style={styles.sectionHeading}>{t('terms.sec3Title')}</Text>
        <Text style={styles.bodyText}>
          {t('terms.sec3Text1')}
        </Text>
        <Text style={styles.bodyText}>
          {t('terms.sec3Text2')}
        </Text>

        {/* Section 4 */}
        <Text style={styles.sectionHeading}>{t('terms.sec4Title')}</Text>
        <Text style={styles.bodyText}>
          {t('terms.sec4Text')}
        </Text>
        <Text style={styles.bulletPoint}>
          • {t('terms.sec4Bullet1')}
        </Text>
        <Text style={styles.bulletPoint}>
          • {t('terms.sec4Bullet2')}
        </Text>
        <Text style={styles.bulletPoint}>
          • {t('terms.sec4Bullet3')}
        </Text>

        {/* Section 5 */}
        <Text style={styles.sectionHeading}>{t('terms.sec5Title')}</Text>
        <Text style={styles.bodyText}>
          {t('terms.sec5Text')}
        </Text>

        {/* Section 6 */}
        <Text style={styles.sectionHeading}>{t('terms.sec6Title')}</Text>
        <Text style={styles.bodyText}>
          {t('terms.sec6Text')}
        </Text>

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
  warningBox: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    backgroundColor: `${theme.colors.warning}10`,
    borderWidth: 1,
    borderColor: `${theme.colors.warning}30`,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginVertical: theme.spacing.sm,
  },
  warningText: {
    flex: 1,
    color: theme.colors.warning,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    fontWeight: '500',
  },
});
