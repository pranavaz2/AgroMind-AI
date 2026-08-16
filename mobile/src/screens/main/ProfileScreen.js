import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDrawer } from '../../context/DrawerContext';
import { getUserScans } from '../../services/scanService';
import { SUPPORTED_LANGUAGES } from '../../localization/translations';

function getInitials(name) {
  if (!name) return '??';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function ProfileScreen({ navigation }) {
  const { open } = useDrawer();
  const { user, logout } = useAuth();
  const { t, currentLanguage, setLanguage } = useLanguage();
  const [scanStats, setScanStats] = useState({ total: 0, healthy: 0, issues: 0 });
  const [isLangModalVisible, setIsLangModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      getUserScans({ limit: 1000 })
        .then((data) => {
          if (!isMounted) return;
          const scans = data?.scans || [];
          // Handle both camelCase and snake_case field names from API
          const total = data?.total ?? scans.length;
          const healthy = scans.filter((s) =>
            s.analysis?.isHealthy === true ||
            s.analysis?.is_healthy === true ||
            s.result?.isHealthy === true
          ).length;
          const issues = total - healthy;
          setScanStats({ total, healthy, issues });
        })
        .catch((err) => console.log('Failed to fetch profile stats:', err.message));
      return () => { isMounted = false; };
    }, [])
  );

  const stats = [
    { label: t('profile.totalScans'), value: String(scanStats.total), icon: 'scan-outline', color: theme.colors.primary },
    { label: t('profile.healthy'), value: String(scanStats.healthy), icon: 'leaf-outline', color: theme.colors.success },
    { label: t('profile.issues'), value: String(scanStats.issues), icon: 'warning-outline', color: theme.colors.warning },
  ];

  return (
    <ScreenContainer padded={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>{t('profile.eyebrow')}</Text>
            <Text style={styles.title}>{t('profile.title')}</Text>
          </View>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={open}
            activeOpacity={0.8}
          >
            <Ionicons name="menu" size={26} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Profile card with gradient */}
        <View style={styles.profileCard}>
          <LinearGradient
            colors={[theme.colors.primaryDark, theme.colors.surfaceSoft]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.profileContent}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(user?.fullName)}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.fullName || t('common.farmer')}</Text>
              <Text style={styles.profileEmail}>{user?.email || ''}</Text>
              <View style={styles.roleBadge}>
                <Ionicons name="leaf" size={12} color={theme.colors.primary} />
                <Text style={styles.roleText}>{user?.role || 'FARMER'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Account info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconBox}>
              <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>{t('profile.memberSince')}</Text>
              <Text style={styles.infoValue}>
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
                  : '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats */}
        <Text style={[styles.sectionTitle, { marginTop: theme.spacing.xl, marginBottom: theme.spacing.md }]}>
          {t('profile.scanStats')}
        </Text>
        <View style={styles.statsGrid}>
          {stats.map((item) => (
            <View key={item.label} style={styles.statCard}>
              <View style={[styles.statIconBox, { backgroundColor: `${item.color}15` }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* App Settings */}
        <Text style={[styles.sectionTitle, { marginTop: theme.spacing.xl, marginBottom: theme.spacing.md }]}>
          {t('profile.appSettings')}
        </Text>
        <View style={styles.settingsCard}>
          <View style={styles.settingsList}>
            {/* Language */}
            <TouchableOpacity
              style={[styles.settingRow, styles.settingRowBorder]}
              onPress={() => setIsLangModalVisible(true)}
              activeOpacity={0.8}
            >
              <View style={styles.settingIconBox}>
                <Ionicons name="language-outline" size={20} color={theme.colors.info} />
              </View>
              <View style={styles.settingTextBlock}>
                <Text style={styles.settingLabel}>{t('profile.language')}</Text>
                <Text style={styles.settingValue}>
                  {SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage)?.nativeName || 'English'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>

            {/* Help Center */}
            <TouchableOpacity
              style={[styles.settingRow, styles.settingRowBorder]}
              activeOpacity={0.8}
            >
              <View style={styles.settingIconBox}>
                <Ionicons name="help-circle-outline" size={20} color={theme.colors.warning} />
              </View>
              <View style={styles.settingTextBlock}>
                <Text style={styles.settingLabel}>{t('profile.helpCenter')}</Text>
                <Text style={styles.settingValue}>{t('profile.helpValue')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>

            {/* Privacy */}
            <TouchableOpacity
              style={styles.settingRow}
              activeOpacity={0.8}
            >
              <View style={styles.settingIconBox}>
                <Ionicons name="shield-checkmark-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.settingTextBlock}>
                <Text style={styles.settingLabel}>{t('profile.privacy')}</Text>
                <Text style={styles.settingValue}>Privacy Policy</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity onPress={logout} activeOpacity={0.85} style={styles.logoutOuter}>
          <View style={styles.logoutInner}>
            <Ionicons name="log-out-outline" size={20} color={theme.colors.danger} />
            <Text style={styles.logoutText}>{t('profile.signOut')}</Text>
          </View>
        </TouchableOpacity>

        {/* Version */}
        <Text style={styles.versionText}>{t('profile.version')}</Text>

        {/* Language Modal */}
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
                  <Text style={styles.languageModalTitle}>Select Language</Text>
                  <Text style={styles.languageModalSub}>Choose your preferred language</Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setIsLangModalVisible(false)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <View style={styles.languageList}>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.languageRow, currentLanguage === lang.code && styles.languageRowActive]}
                    onPress={() => { setLanguage(lang.code); setIsLangModalVisible(false); }}
                    activeOpacity={0.82}
                  >
                    <View>
                      <Text style={styles.languageNativeName}>{lang.nativeName}</Text>
                      <Text style={styles.languageLabel}>{lang.label}</Text>
                    </View>
                    {currentLanguage === lang.code && (
                      <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.layout.tabBarBottomPadding,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wider,
  },
  title: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text,
    fontSize: theme.typography.size.xxl,
    fontWeight: theme.typography.weight.black,
    letterSpacing: theme.typography.letterSpacing.tight,
  },

  // ── Profile card ──
  profileCard: {
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
    ...theme.shadows.glow,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  avatar: {
    width: theme.layout.avatarSize,
    height: theme.layout.avatarSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.layout.avatarSize * 0.3,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.sm,
  },
  avatarText: {
    color: theme.colors.background,
    fontSize: theme.typography.size.xl,
    fontWeight: theme.typography.weight.black,
    letterSpacing: 1,
  },
  profileInfo: {
    flex: 1,
    marginLeft: theme.spacing.lg,
  },
  profileName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xl,
    fontWeight: theme.typography.weight.black,
  },
  profileEmail: {
    marginTop: 2,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xxs,
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.primaryGlow,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
  },
  roleText: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
  },

  // ── Account info ──
  infoCard: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoIconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.colors.primaryGlow,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  infoLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  infoValue: {
    marginTop: 2,
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.heavy,
  },

  // ── Stats ──
  statsGrid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  statIconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  statValue: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: theme.typography.size.xl,
    fontWeight: theme.typography.weight.black,
  },
  statLabel: {
    marginTop: 2,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
  },

  // ── Settings ──
  settingsCard: {
    marginTop: theme.spacing.xl,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  settingsList: {
    marginTop: theme.spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  settingRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
  },
  settingIconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceSoft,
  },
  settingTextBlock: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  settingLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
  },
  settingValue: {
    marginTop: 2,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
  },

  // ── Logout ──
  logoutOuter: {
    marginTop: theme.spacing.xl,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.dangerSoft,
    borderWidth: 1,
    borderColor: theme.colors.dangerBorder,
  },
  logoutInner: {
    height: theme.layout.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  logoutText: {
    color: theme.colors.danger,
    fontSize: theme.typography.size.base,
    fontWeight: theme.typography.weight.heavy,
  },

  // ── Version ──
  versionText: {
    marginTop: theme.spacing.lg,
    color: theme.colors.textSoft,
    fontSize: theme.typography.size.xs,
    textAlign: 'center',
    letterSpacing: theme.typography.letterSpacing.wide,
  },

  // ── Language Modal Styles ──
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.overlay || 'rgba(0,0,0,0.6)',
  },
  languageModal: {
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.backgroundElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.lg,
  },
  languageModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  languageModalTitleBlock: {
    flex: 1,
  },
  languageModalTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  languageModalSub: {
    marginTop: 3,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
  },
  modalCloseButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  languageList: {
    gap: theme.spacing.sm,
  },
  languageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  languageRowActive: {
    backgroundColor: theme.colors.primaryGlow,
    borderColor: theme.colors.primary,
  },
  languageNativeName: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.heavy,
  },
  languageLabel: {
    marginTop: 2,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
  },
});
