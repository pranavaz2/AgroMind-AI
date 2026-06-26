import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  StyleSheet,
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

export default function CustomDrawerContent({ onClose }) {
  const { user } = useAuth();
  const { t, currentLanguageMeta } = useLanguage();
  const navigation = useNavigation();
  const [locationStatus, setLocationStatus] = useState('Checking...');
  const [darkMode, setDarkMode] = useState(true); // future-ready

  useEffect(() => {
    async function checkPermission() {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          setLocationStatus('Allowed');
        } else if (status === 'denied') {
          setLocationStatus('Denied');
        } else {
          setLocationStatus('Not set');
        }
      } catch {
        setLocationStatus('Unknown');
      }
    }
    checkPermission();
  }, []);

  const navigateTo = (routeName) => {
    if (onClose) onClose();
    navigation.navigate(routeName);
  };

  const navigateTab = (tabName) => {
    if (onClose) onClose();
    navigation.navigate(MAIN_ROUTES.HOME); // Go to main tab
    setTimeout(() => {
      navigation.navigate(tabName);
    }, 100);
  };

  const getInitials = (name) => {
    if (!name) return 'AM';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <View style={styles.container}>
      {/* Header Block */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoBox}>
            <Ionicons name="leaf" size={24} color={theme.colors.primary} />
          </View>
          <View style={styles.titleBox}>
            <Text style={styles.appName}>AgroMind AI</Text>
            <Text style={styles.tagline}>AI Powered Smart Farming</Text>
          </View>
        </View>

        {/* User Card */}
        {user ? (
          <View style={styles.userCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(user?.fullName)}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.fullName}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user?.email}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Section: Main Menu */}
        <Text style={styles.sectionHeader}>{t('drawer.mainMenu') || 'Main Menu'}</Text>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTab(MAIN_ROUTES.HOME)}>
          <Ionicons name="home-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.menuText}>{t('tabs.home') || 'Home'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTab(MAIN_ROUTES.SCAN)}>
          <Ionicons name="scan-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.menuText}>{t('tabs.scan') || 'Scan Crop'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTab(MAIN_ROUTES.HISTORY)}>
          <Ionicons name="time-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.menuText}>{t('tabs.history') || 'Scan History'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTab(MAIN_ROUTES.PROFILE)}>
          <Ionicons name="person-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.menuText}>{t('tabs.profile') || 'Profile'}</Text>
        </TouchableOpacity>

        {/* Section: Support */}
        <Text style={styles.sectionHeader}>{t('drawer.support') || 'Support & Feedback'}</Text>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.RATE_APP)}>
          <Ionicons name="star-outline" size={20} color={theme.colors.warning} />
          <Text style={styles.menuText}>{t('drawer.rateApp') || 'Rate App'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.FEEDBACK)}>
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme.colors.info} />
          <Text style={styles.menuText}>{t('drawer.feedback') || 'Send Feedback'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.HELP_CENTRE)}>
          <Ionicons name="help-circle-outline" size={20} color={theme.colors.success} />
          <Text style={styles.menuText}>{t('drawer.helpCentre') || 'Help Centre'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.CONTACT_SUPPORT)}>
          <Ionicons name="mail-outline" size={20} color={theme.colors.textSecondary} />
          <Text style={styles.menuText}>{t('drawer.contactSupport') || 'Contact Support'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.REFER)}>
          <Ionicons name="share-social-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.menuText}>{t('drawer.refer') || 'Refer AgroMind'}</Text>
        </TouchableOpacity>

        {/* Section: Settings */}
        <Text style={styles.sectionHeader}>{t('drawer.settings') || 'Settings'}</Text>
        <View style={styles.settingsItem}>
          <View style={styles.settingsLabelRow}>
            <Ionicons name={darkMode ? 'moon' : 'sunny-outline'} size={20} color={theme.colors.textSecondary} />
            <Text style={styles.menuText}>{t('drawer.darkMode') || 'Dark Mode'}</Text>
          </View>
          <TouchableOpacity onPress={() => setDarkMode(!darkMode)}>
            <Ionicons
              name={darkMode ? 'toggle' : 'toggle-outline'}
              size={32}
              color={darkMode ? theme.colors.primary : theme.colors.border}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.settingsItem}>
          <View style={styles.settingsLabelRow}>
            <Ionicons name="language-outline" size={20} color={theme.colors.textSecondary} />
            <Text style={styles.menuText}>{t('drawer.language') || 'Language'}</Text>
          </View>
          <Text style={styles.settingsValue}>{currentLanguageMeta?.nativeName || 'English'}</Text>
        </View>

        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.NOTIFICATION_SETTINGS)}>
          <Ionicons name="notifications-outline" size={20} color={theme.colors.textSecondary} />
          <Text style={styles.menuText}>{t('drawer.notificationSettings') || 'Notifications'}</Text>
        </TouchableOpacity>

        <View style={styles.settingsItem}>
          <View style={styles.settingsLabelRow}>
            <Ionicons name="location-outline" size={20} color={theme.colors.textSecondary} />
            <Text style={styles.menuText}>{t('drawer.location') || 'Location GPS'}</Text>
          </View>
          <Text style={[styles.settingsValue, locationStatus === 'Allowed' ? styles.allowedText : styles.deniedText]}>
            {locationStatus}
          </Text>
        </View>

        {/* Section: Legal */}
        <Text style={styles.sectionHeader}>{t('drawer.legal') || 'Legal'}</Text>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.PRIVACY_POLICY)}>
          <Ionicons name="shield-checkmark-outline" size={20} color={theme.colors.textMuted} />
          <Text style={styles.menuText}>{t('drawer.privacyPolicy') || 'Privacy Policy'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.TERMS_CONDITIONS)}>
          <Ionicons name="document-text-outline" size={20} color={theme.colors.textMuted} />
          <Text style={styles.menuText}>{t('drawer.terms') || 'Terms & Conditions'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => navigateTo(DRAWER_ROUTES.ABOUT)}>
          <Ionicons name="information-circle-outline" size={20} color={theme.colors.textMuted} />
          <Text style={styles.menuText}>{t('drawer.about') || 'About AgroMind'}</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerVersion}>Version 1.0.0 (Build 42)</Text>
        <Text style={styles.footerCredit}>Made with ❤️ in India</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    paddingTop: 50,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: `${theme.colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBox: {
    flex: 1,
  },
  appName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.bold,
  },
  tagline: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    marginTop: theme.spacing.xs,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
  },
  userEmail: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
  },
  scroll: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
  },
  sectionHeader: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
    letterSpacing: 1.2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.sm,
  },
  menuText: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
  },
  settingsLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  settingsValue: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    fontWeight: 'bold',
  },
  allowedText: {
    color: theme.colors.success,
  },
  deniedText: {
    color: theme.colors.danger,
  },
  footer: {
    padding: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a0a0a',
  },
  footerVersion: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
  },
  footerCredit: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    marginTop: theme.spacing.xxs,
  },
});
