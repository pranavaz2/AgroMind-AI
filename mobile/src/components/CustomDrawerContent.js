import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { DRAWER_ROUTES, MAIN_ROUTES, ROOT_ROUTES } from '../constants/routes';
import { theme } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const ICON_SIZE = 22;

function MenuItem({ icon, iconColor, label, onPress, badge }) {
  return (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.menuIconBox, { backgroundColor: `${iconColor}15` }]}>
        <Ionicons name={icon} size={ICON_SIZE} color={iconColor} />
      </View>
      <Text style={styles.menuText} numberOfLines={1}>{label}</Text>
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={14} color={theme.colors.border} />
    </TouchableOpacity>
  );
}

function SectionHeader({ label }) {
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={styles.sectionHeader}>{label}</Text>
      <View style={styles.sectionDivider} />
    </View>
  );
}

export default function CustomDrawerContent({ onClose }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigation = useNavigation();

  const go = (routeName) => {
    onClose?.();
    setTimeout(() => navigation.navigate(routeName), 50);
  };

  const goTab = (tabName) => {
    onClose?.();
    setTimeout(() => {
      navigation.navigate(ROOT_ROUTES.MAIN, {
        screen: tabName,
      });
    }, 50);
  };

  const getInitials = (name) => {
    if (!name) return 'AM';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  };

  return (
    <View style={styles.root}>
      {/* ── Header ── */}
      <View style={styles.header}>
        {/* App branding */}
        <View style={styles.brandRow}>
          <View style={styles.brandIcon}>
            <Ionicons name="leaf" size={24} color={theme.colors.primary} />
          </View>
          <View>
            <Text style={styles.brandName}>{t('common.appName')}</Text>
            <Text style={styles.brandTagline}>AI Powered Smart Farming</Text>
          </View>
        </View>

        {/* User card */}
        {user && (
          <View style={styles.userCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(user?.fullName)}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>{user?.fullName}</Text>
              <Text style={styles.userEmail} numberOfLines={1}>{user?.email}</Text>
            </View>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>PRO</Text>
            </View>
          </View>
        )}
      </View>

      {/* ── Scrollable menu ── */}
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Main Navigation */}
        <SectionHeader label={t('drawer.mainMenu') || 'Main Navigation'} />
        <MenuItem icon="home-outline" iconColor={theme.colors.primary} label={t('tabs.home') || 'Home'} onPress={() => goTab(MAIN_ROUTES.HOME)} />
        <MenuItem icon="scan-outline" iconColor={theme.colors.success} label={t('tabs.scan') || 'Scan Crop'} onPress={() => goTab(MAIN_ROUTES.SCAN)} />
        <MenuItem icon="time-outline" iconColor={theme.colors.info} label={t('tabs.history') || 'Scan History'} onPress={() => goTab(MAIN_ROUTES.HISTORY)} />
        <MenuItem icon="person-outline" iconColor={theme.colors.textSecondary} label={t('tabs.profile') || 'Profile'} onPress={() => goTab(MAIN_ROUTES.PROFILE)} />

        {/* Settings */}
        <SectionHeader label={t('drawer.settings') || 'Settings'} />
        <MenuItem icon="settings-outline" iconColor={theme.colors.info} label={t('settings.title') || 'App Settings'} onPress={() => go(DRAWER_ROUTES.SETTINGS)} />

        {/* Help & Support */}
        <SectionHeader label={t('drawer.support') || 'Help & Support'} />
        <MenuItem icon="help-circle-outline" iconColor={theme.colors.success} label={t('drawer.helpCentre') || 'Help Centre'} onPress={() => go(DRAWER_ROUTES.HELP_CENTRE)} />
        <MenuItem icon="chatbubble-ellipses-outline" iconColor={theme.colors.info} label={t('drawer.feedback') || 'Send Feedback'} onPress={() => go(DRAWER_ROUTES.FEEDBACK)} />
        <MenuItem icon="star-outline" iconColor="#F59E0B" label={t('drawer.rateApp') || 'Rate App'} onPress={() => go(DRAWER_ROUTES.RATE_APP)} />
        <MenuItem icon="mail-outline" iconColor={theme.colors.textSecondary} label={t('drawer.contactSupport') || 'Contact Support'} onPress={() => go(DRAWER_ROUTES.CONTACT_SUPPORT)} />
        <MenuItem icon="share-social-outline" iconColor={theme.colors.primary} label={t('drawer.refer') || 'Refer AgroMind'} onPress={() => go(DRAWER_ROUTES.REFER)} />

        {/* Legal */}
        <SectionHeader label={t('drawer.legal') || 'Legal'} />
        <MenuItem icon="shield-checkmark-outline" iconColor={theme.colors.textMuted} label={t('drawer.privacyPolicy') || 'Privacy Policy'} onPress={() => go(DRAWER_ROUTES.PRIVACY_POLICY)} />
        <MenuItem icon="document-text-outline" iconColor={theme.colors.textMuted} label={t('drawer.terms') || 'Terms & Conditions'} onPress={() => go(DRAWER_ROUTES.TERMS_CONDITIONS)} />
        <MenuItem icon="information-circle-outline" iconColor={theme.colors.textMuted} label={t('drawer.about') || 'About AgroMind'} onPress={() => go(DRAWER_ROUTES.ABOUT)} />

        <View style={{ height: theme.spacing.md }} />
      </ScrollView>

      {/* ── Footer ── */}
      <View style={styles.footer}>
        <Text style={styles.footerCredit}>Made with ❤️ in India</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingTop: theme.spacing.xl + 20,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
    backgroundColor: theme.colors.surface,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  brandIcon: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    backgroundColor: `${theme.colors.primary}18`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
    letterSpacing: theme.typography.letterSpacing.normal,
  },
  brandTagline: {
    color: theme.colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: `${theme.colors.primary}10`,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}20`,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: `${theme.colors.primary}40`,
  },
  avatarText: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weight.bold,
    fontSize: theme.typography.size.sm,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
  },
  userEmail: {
    color: theme.colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  activeBadge: {
    backgroundColor: `${theme.colors.primary}20`,
    borderRadius: theme.radius.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}30`,
  },
  activeBadgeText: {
    color: theme.colors.primary,
    fontSize: 9,
    fontWeight: theme.typography.weight.bold,
    letterSpacing: 0.5,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.sm,
  },
  sectionHeader: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: theme.typography.weight.bold,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  sectionDivider: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.borderSubtle,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.md,
    marginVertical: 1,
    minHeight: 48,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
    flex: 1,
  },
  badge: {
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  badgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '700',
  },
  footer: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceSoft,
  },
  footerCredit: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
  },
});
