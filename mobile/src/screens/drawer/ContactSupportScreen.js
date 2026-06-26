import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { DRAWER_ROUTES } from '../../constants/routes';

export default function ContactSupportScreen() {
  const navigation = useNavigation();

  const handleEmailSupport = () => {
    Linking.openURL('mailto:support@agromind.ai?subject=AgroMind%20AI%20Customer%20Support');
  };

  const handleGitHubIssues = () => {
    Linking.openURL('https://github.com/pranavaz2/AgroMind-AI/issues/new');
  };

  const handleAction = (type) => {
    if (type === 'BUG') {
      navigation.navigate(DRAWER_ROUTES.FEEDBACK);
    } else if (type === 'FEATURE') {
      navigation.navigate(DRAWER_ROUTES.FEEDBACK);
    }
  };

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Contact Support</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.introText}>
          How can we help you today? Choose one of our support channels below.
        </Text>

        {/* Option 1: Email */}
        <TouchableOpacity style={styles.supportCard} onPress={handleEmailSupport} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: `${theme.colors.primary}12` }]}>
            <Ionicons name="mail" size={22} color={theme.colors.primary} />
          </View>
          <View style={styles.textBlock}>
            <Text style={styles.cardTitle}>Email Support</Text>
            <Text style={styles.cardDesc}>
              Email our support team directly. We resolve most crop queries within 24 hours.
            </Text>
            <Text style={styles.actionLink}>support@agromind.ai</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* Option 2: GitHub Issues */}
        <TouchableOpacity style={styles.supportCard} onPress={handleGitHubIssues} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: '#24292e15' }]}>
            <Ionicons name="logo-github" size={22} color={theme.colors.text} />
          </View>
          <View style={styles.textBlock}>
            <Text style={styles.cardTitle}>GitHub Issues</Text>
            <Text style={styles.cardDesc}>
              Open a public issue on our repository to report coding bugs or deployment questions.
            </Text>
            <Text style={styles.actionLink}>Create new issue</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        <Text style={styles.sectionLabel}>Quick Tools</Text>

        {/* Tool 1: Report Bug */}
        <TouchableOpacity style={styles.supportCard} onPress={() => handleAction('BUG')} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: `${theme.colors.danger}12` }]}>
            <Ionicons name="bug-outline" size={22} color={theme.colors.danger} />
          </View>
          <View style={styles.textBlock}>
            <Text style={styles.cardTitle}>Report a Bug</Text>
            <Text style={styles.cardDesc}>
              Encountered a crash, path error, or camera freeze? Submit details directly via our feedback page.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {/* Tool 2: Feature Request */}
        <TouchableOpacity style={styles.supportCard} onPress={() => handleAction('FEATURE')} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: `${theme.colors.info}12` }]}>
            <Ionicons name="bulb-outline" size={22} color={theme.colors.info} />
          </View>
          <View style={styles.textBlock}>
            <Text style={styles.cardTitle}>Request a Feature</Text>
            <Text style={styles.cardDesc}>
              Want to see new crops, Malayalam support expansion, or dark mode widgets? Let us know!
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        <View style={{ height: 40 }} />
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
    padding: theme.spacing.xs,
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
  },
  content: {
    padding: theme.spacing.lg,
  },
  introText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.lg,
  },
  supportCard: {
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
  cardTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: 'bold',
  },
  cardDesc: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    marginTop: 2,
  },
  actionLink: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: 'bold',
    marginTop: 4,
  },
  sectionLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: 'bold',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
});
