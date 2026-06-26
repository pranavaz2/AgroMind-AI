import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { DRAWER_ROUTES, MAIN_ROUTES } from '../constants/routes';
import { theme } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const ICON_SIZE = 20;

function MenuItem({ icon, iconColor, label, onPress, badge }) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.menuIconBox, { backgroundColor: `${iconColor}18` }]}>
        <Ionicons name={icon} size={ICON_SIZE} color={iconColor} />
      </View>
      <Text style={styles.menuText} numberOfLines={1}>{label}</Text>
      {badge ? <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View> : null}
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
  const { t, currentLanguageMeta } = useLanguage();
  const navigation = useNavigation();
  const [locationStatus, setLocationStatus] = useState('Checking...');
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        setLocationStatus(status === 'granted' ? 'Allowed' : status === 'denied' ? 'Denied' : 'Not set');
      } catch {
        setLocationStatus('Unknown');
      }
    })();
  }, []);

  const go = (routeName) => {
    onClose?.();
    setTimeout(() => navigation.navigate(routeName), 50);
  };

  const goTab = (tabName) => {
    onClose?.();
    setTimeout(() => navigation.navigate(tabName), 50);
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
            <Ionicons name="leaf" size={22} color={theme.colors.primary} />
          </View>
          <View>
            <Text style={styles.brandName}>AgroMind AI</Text>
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
        {/* Main Menu */}
        <SectionHeader label={t('drawer.mainMenu') || 'Main Menu'} />
        <MenuItem icon="home-outline" iconColor={theme.colors.primary} label={t('tabs.home') || 'Home'} onPress={() => goTab(MAIN_ROUTES.HOME)} />
        <MenuItem icon="scan-outline" iconColor={theme.colors.success} label={t('tabs.scan') || 'Scan Crop'} onPress={() => goTab(MAIN_ROUTES.SCAN)} />
        <MenuItem icon="time-outline" iconColor={theme.colors.info} label={t('tabs.history') || 'Scan History'} onPress={() => goTab(MAIN_ROUTES.HISTORY)} />
        <MenuItem icon="person-outline" iconColor={theme.colors.textSecondary} label={t('tabs.profile') || 'Profile'} onPress={() => goTab(MAIN_ROUTES.PROFILE)} />

        {/* Support */}
        <SectionHeader label={t('drawer.support') || 'Support & Feedback'} />
        <MenuItem icon="star" iconColor="#F59E0B" label={t('drawer.rateApp') || 'Rate App'} onPress={() => go(DRAWER_ROUTES.RATE_APP)} />
        <MenuItem icon="chatbubble-ellipses-outline" iconColor={theme.colors.info} label={t('drawer.feedback') || 'Send Feedback'} onPress={() => go(DRAWER_ROUTES.FEEDBACK)} />
        <MenuItem icon="help-circle-outline" iconColor={theme.colors.success} label={t('drawer.helpCentre') || 'Help Centre'} onPress={() => go(DRAWER_ROUTES.HELP_CENTRE)} />
        <MenuItem icon="mail-outline" iconColor={theme.colors.textSecondary} label={t('drawer.contactSupport') || 'Contact Support'} onPress={() => go(DRAWER_ROUTES.CONTACT_SUPPORT)} />
        <MenuItem icon="share-social-outline" iconColor={theme.colors.primary} label={t('drawer.refer') || 'Refer AgroMind'} onPress={() => go(DRAWER_ROUTES.REFER)} />

        {/* Settings */}
        <SectionHeader label={t('drawer.settings') || 'Settings'} />

        {/* Dark mode toggle */}
        <View style={styles.settingRow}>
          <View style={[styles.menuIconBox, { backgroundColor: `${theme.colors.textMuted}18` }]}>
            <Ionicons name={darkMode ? 'moon' : 'sunny-outline'} size={ICON_SIZE} color={theme.colors.textMuted} />
          </View>
          <Text style={[styles.menuText, { flex: 1 }]}>{t('drawer.darkMode') || 'Dark Mode'}</Text>
          <Switch
            value={darkMode}
            onValueChange={setDarkMode}
            trackColor={{ false: theme.colors.border, true: `${theme.colors.primary}80` }}
            thumbColor={darkMode ? theme.colors.primary : '#888'}
          />
        </View>

        {/* Language */}
        <View style={styles.settingRow}>
          <View style={[styles.menuIconBox, { backgroundColor: `${theme.colors.info}18` }]}>
            <Ionicons name="language-outline" size={ICON_SIZE} color={theme.colors.info} />
          </View>
          <Text style={[styles.menuText, { flex: 1 }]}>{t('drawer.language') || 'Language'}</Text>
          <Text style={styles.settingValue}>{currentLanguageMeta?.nativeName || 'English'}</Text>
        </View>

        {/* Notifications */}
        <MenuItem icon="notifications-outline" iconColor={theme.colors.warning} label={t('drawer.notificationSettings') || 'Notifications'} onPress={() => go(DRAWER_ROUTES.NOTIFICATION_SETTINGS)} />

        {/* Location */}
        <View style={styles.settingRow}>
          <View style={[styles.menuIconBox, { backgroundColor: `${theme.colors.success}18` }]}>
            <Ionicons name="location-outline" size={ICON_SIZE} color={theme.colors.success} />
          </View>
          <Text style={[styles.menuText, { flex: 1 }]}>{t('drawer.location') || 'Location GPS'}</Text>
          <Text style={[styles.settingValue, locationStatus === 'Allowed' ? styles.allowedText : styles.deniedText]}>
            {locationStatus}
          </Text>
        </View>

        {/* Legal */}
        <SectionHeader label={t('drawer.legal') || 'Legal'} />
        <MenuItem icon="shield-checkmark-outline" iconColor={theme.colors.textMuted} label={t('drawer.privacyPolicy') || 'Privacy Policy'} onPress={() => go(DRAWER_ROUTES.PRIVACY_POLICY)} />
        <MenuItem icon="document-text-outline" iconColor={theme.colors.textMuted} label={t('drawer.terms') || 'Terms & Conditions'} onPress={() => go(DRAWER_ROUTES.TERMS_CONDITIONS)} />
        <MenuItem icon="information-circle-outline" iconColor={theme.colors.textMuted} label={t('drawer.about') || 'About AgroMind'} onPress={() => go(DRAWER_ROUTES.ABOUT)} />

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* ── Footer ── */}
      <View style={styles.footer}>
        <Text style={styles.footerVersion}>Version 1.0.0 (Build 42)</Text>
        <Text style={styles.footerCredit}>Made with ❤️ in India</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
    backgroundColor: '#151515',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: `${theme.colors.primary}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  brandTagline: {
    color: theme.colors.textMuted,
    fontSize: 10,
    marginTop: 1,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: `${theme.colors.primary}12`,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}25`,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: `${theme.colors.primary}50`,
  },
  avatarText: {
    color: theme.colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  userEmail: {
    color: theme.colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  activeBadge: {
    backgroundColor: `${theme.colors.primary}25`,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}40`,
  },
  activeBadgeText: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 6,
    gap: 10,
  },
  sectionHeader: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  sectionDivider: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginVertical: 1,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '500',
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
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginVertical: 1,
  },
  settingValue: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  allowedText: {
    color: theme.colors.success,
  },
  deniedText: {
    color: theme.colors.danger,
  },
  footer: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    backgroundColor: '#0a0a0a',
  },
  footerVersion: {
    color: theme.colors.textMuted,
    fontSize: 11,
  },
  footerCredit: {
    color: theme.colors.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
});
