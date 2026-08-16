import React, { useState } from 'react';
import { LayoutAnimation, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';

// Developer details & portfolio links
const DEVELOPER_INFO = {
  name: 'Pranav AZ',
  role: 'Lead AI & Mobile Engineer',
  bio: 'Architected and developed AgroMind AI from scratch — integrating deep learning crop disease diagnostics, real-time farm weather, and multi-lingual voice assistance.',
  github: 'https://github.com/pranavaz2',
  linkedin: 'https://linkedin.com/in/pranavaz',
  website: 'https://github.com/pranavaz2',
  email: 'mailto:pranavaz6238@gmail.com',
};

const openExternalUrl = async (url) => {
  if (!url) return;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      console.warn('Cannot open URL:', url);
    }
  } catch (err) {
    console.error('Failed to open URL:', err);
  }
};

export default function AboutScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [showLicenses, setShowLicenses] = useState(false);

  const techStack = [
    { name: 'React Native & Expo', role: 'Mobile Framework', icon: 'logo-react' },
    { name: 'FastAPI', role: 'AI REST API', icon: 'code-working' },
    { name: 'TensorFlow & Keras', role: 'Deep Learning Inference', icon: 'stats-chart-outline' },
    { name: 'PostgreSQL', role: 'Database Storage', icon: 'server-outline' },
    { name: 'Cloudinary', role: 'Cloud Image Hosting', icon: 'cloud-upload-outline' },
    { name: 'Render', role: 'Cloud Server Deployment', icon: 'cloud-done-outline' },
    { name: 'Neon', role: 'Serverless PostgreSQL Hosting', icon: 'flash-outline' },
  ];

  const licenses = [
    { name: 'React Native', license: 'MIT License' },
    { name: 'FastAPI', license: 'MIT License' },
    { name: 'TensorFlow', license: 'Apache License 2.0' },
    { name: 'SQLAlchemy', license: 'MIT License' },
    { name: 'Pillow (PIL)', license: 'HPND License' },
    { name: 'Expo SDK', license: 'MIT License' },
  ];

  const handleToggleLicenses = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowLicenses(!showLicenses);
  };

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('drawer.about')}</Text>
        <View style={{ width: theme.spacing.xl }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Brand Header */}
        <View style={styles.brandBlock}>
          <View style={styles.logoContainer}>
            <Ionicons name="leaf" size={48} color={theme.colors.primary} />
          </View>
          <Text style={styles.appName}>{t('common.appName')}</Text>
          <Text style={styles.versionText}>{t('about.version')}</Text>
        </View>

        {/* Mission Statement Card */}
        <View style={styles.missionCard}>
          <Text style={styles.sectionTitle}>{t('about.missionTitle')}</Text>
          <Text style={styles.missionText}>
            {t('about.missionText')}
          </Text>
        </View>

        {/* Technology Stack */}
        <Text style={styles.listHeading}>{t('about.techTitle')}</Text>
        {techStack.map((tech) => (
          <View key={tech.name} style={styles.techItem}>
            <View style={styles.techIconBox}>
              <Ionicons name={tech.icon} size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.techInfo}>
              <Text style={styles.techName}>{tech.name}</Text>
              <Text style={styles.techRole}>{tech.role}</Text>
            </View>
          </View>
        ))}

        {/* Developer Info */}
        <Text style={styles.listHeading}>{t('about.devTitle')}</Text>
        <View style={styles.developerCard}>
          <View style={styles.devHeaderRow}>
            <View style={styles.devAvatarBox}>
              <Ionicons name="code-slash" size={24} color={theme.colors.primary} />
            </View>
            <View style={styles.devHeaderInfo}>
              <Text style={styles.devTitle}>{DEVELOPER_INFO.name}</Text>
              <Text style={styles.devSubtitle}>{DEVELOPER_INFO.role}</Text>
            </View>
          </View>
          <Text style={styles.devDesc}>
            {DEVELOPER_INFO.bio}
          </Text>

          <View style={styles.linksRow}>
            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => openExternalUrl(DEVELOPER_INFO.github)}
              activeOpacity={0.7}
            >
              <Ionicons name="logo-github" size={20} color={theme.colors.text} />
              <Text style={styles.linkButtonText}>GitHub</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => openExternalUrl(DEVELOPER_INFO.linkedin)}
              activeOpacity={0.7}
            >
              <Ionicons name="logo-linkedin" size={20} color="#0A66C2" />
              <Text style={styles.linkButtonText}>LinkedIn</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => openExternalUrl(DEVELOPER_INFO.email)}
              activeOpacity={0.7}
            >
              <Ionicons name="mail-outline" size={20} color={theme.colors.warning} />
              <Text style={styles.linkButtonText}>Email</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Open Source Licenses Collapsible */}
        <TouchableOpacity
          style={styles.licenseHeader}
          onPress={handleToggleLicenses}
          activeOpacity={0.8}
        >
          <Text style={styles.licenseHeaderTitle}>{t('about.licenseTitle')}</Text>
          <Ionicons
            name={showLicenses ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={theme.colors.textSecondary}
          />
        </TouchableOpacity>

        {showLicenses && (
          <View style={styles.licenseContainer}>
            {licenses.map((lic) => (
              <View key={lic.name} style={styles.licenseItem}>
                <Text style={styles.licenseName}>{lic.name}</Text>
                <Text style={styles.licenseType}>{lic.license}</Text>
              </View>
            ))}
          </View>
        )}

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
  brandBlock: {
    alignItems: 'center',
    marginVertical: theme.spacing.lg,
  },
  logoContainer: {
    width: 90,
    height: 90,
    borderRadius: theme.radius.md,
    backgroundColor: `${theme.colors.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  appName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xl,
    fontWeight: theme.typography.weight.black,
  },
  versionText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    marginTop: theme.spacing.xs,
  },
  missionCard: {
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: theme.spacing.xs,
    letterSpacing: 1.2,
  },
  missionText: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontStyle: 'italic',
    lineHeight: theme.typography.lineHeight.base,
    textAlign: 'center',
  },
  listHeading: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  techItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: theme.spacing.sm,
  },
  techIconBox: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    backgroundColor: `${theme.colors.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  techInfo: {
    flex: 1,
  },
  techName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
  },
  techRole: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    marginTop: theme.spacing.xxs,
  },
  developerCard: {
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: theme.spacing.lg,
  },
  devHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  devAvatarBox: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.sm,
    backgroundColor: `${theme.colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${theme.colors.primary}30`,
  },
  devHeaderInfo: {
    flex: 1,
  },
  devTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: 'bold',
  },
  devSubtitle: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: '600',
    marginTop: 2,
  },
  devDesc: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.md,
  },
  linksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    minHeight: 38,
  },
  linkButtonText: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
  },
  licenseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
    marginTop: theme.spacing.md,
    minHeight: 48,
  },
  licenseHeaderTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: 'bold',
  },
  licenseContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  licenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.xs,
  },
  licenseName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xs,
    fontWeight: 'bold',
  },
  licenseType: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
  },
});
