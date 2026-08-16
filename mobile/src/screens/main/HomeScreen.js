import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { MAIN_ROUTES } from '../../constants/routes';
import { theme } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getUserScans } from '../../services/scanService';
import { getUserFarms } from '../../services/farmService';
import { getCurrentWeather } from '../../services/weatherService';
import { getStoredLocation, saveCurrentLocation, saveManualLocation } from '../../services/locationService';
import { scheduleWeatherAlerts, triggerBackendWeatherAlerts } from '../../services/notificationService';
import { useDrawer } from '../../context/DrawerContext';
import { getTreatmentItems, getPendingTreatmentItems } from '../../services/treatmentTrackingService';

function getGreetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return 'home.greetingMorning';
  if (hour < 17) return 'home.greetingAfternoon';
  return 'home.greetingEvening';
}

// Converts raw AI names like 'Lemon___Citrus_Canker' → 'Lemon Citrus Canker'
function cleanDiseaseName(name) {
  return String(name || '').replace(/_+/g, ' ').replace(/ {2,}/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim();
}

function buildDailyAdvice(weather, pendingTreatments, recentScans) {
  if (pendingTreatments.length > 0) {
    const t = pendingTreatments[0];
    return {
      title: `Follow up: ${cleanDiseaseName(t.diseaseName)}`,
      body: t.actionPlan?.doToday?.[0] || 'Complete the pending treatment and schedule a follow-up scan.',
      icon: 'medkit-outline',
      color: theme.colors.warning,
    };
  }
  const recentIssue = recentScans.find(s => !s.analysis?.isHealthy);
  if (recentIssue) {
    const crop = cleanDiseaseName(recentIssue.analysis?.displayName || recentIssue.cropName);
    return {
      title: 'Check treated plants again',
      body: `Recent ${crop || 'crop'} issue found. Inspect nearby leaves and rescan if symptoms spread.`,
      icon: 'leaf-outline',
      color: theme.colors.info,
    };
  }
  const temp = Number(weather?.temperature || 0);
  const humid = Number(weather?.humidity || 0);
  if (humid >= 80) return { title: 'High fungal risk today', body: 'Humidity is high. Inspect lower leaves for early spots or mould.', icon: 'bug-outline', color: theme.colors.warning };
  if (temp > 38) return { title: 'Heat stress alert', body: 'High temperature detected. Irrigate early morning or evening only.', icon: 'flame-outline', color: theme.colors.danger };
  return { title: 'Good day for field work', body: 'Weather is suitable for scouting, light pruning, and routine crop care.', icon: 'checkmark-circle-outline', color: theme.colors.primary };
}

// Community replaces Scan in quick actions — Quick Scan CTA already handles scanning
const quickActions = [
  { id: 'community', icon: 'people-outline', labelKey: 'home.community', color: theme.colors.warning, route: MAIN_ROUTES.COMMUNITY },
  { id: 'history', icon: 'time-outline', labelKey: 'home.history', color: theme.colors.info, route: MAIN_ROUTES.HISTORY },
];

function getWeatherIcon(condition = '') {
  const normalized = condition.toLowerCase();
  if (normalized.includes('rain') || normalized.includes('drizzle')) return 'rainy';
  if (normalized.includes('thunder')) return 'thunderstorm';
  if (normalized.includes('cloud')) return 'cloudy';
  if (normalized.includes('clear')) return 'sunny';
  if (normalized.includes('mist') || normalized.includes('fog')) return 'cloud';
  return 'partly-sunny';
}

function getWeatherAccent(weather) {
  const status = weather?.insights?.status;
  if (status === 'Risky') return theme.colors.danger;
  if (status === 'Caution') return theme.colors.warning;
  if (status === 'Excellent') return theme.colors.primary;
  return theme.colors.success;
}

export default function HomeScreen({ navigation }) {
  const { open } = useDrawer();
  const { user } = useAuth();
  const { t } = useLanguage();
  const firstName = user?.fullName?.split(' ')[0] || t('common.farmer');
  const [stats, setStats] = useState({ scans: 0, farms: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState('');
  const [isWeatherLoading, setIsWeatherLoading] = useState(true);
  const [farmLocation, setFarmLocation] = useState(null);
  const [isLocationModalVisible, setIsLocationModalVisible] = useState(false);
  const [manualLocationQuery, setManualLocationQuery] = useState('');
  const [manualLocationError, setManualLocationError] = useState('');
  const [isManualLocationLoading, setIsManualLocationLoading] = useState(false);
  const [recentScans, setRecentScans] = useState([]);
  const [pendingTreatments, setPendingTreatments] = useState([]);
  const [completedTreatmentCount, setCompletedTreatmentCount] = useState(0);
  const lastWeatherAlertRef = useRef('');

  const loadWeather = useCallback(async ({ forceGps = false } = {}) => {
    setIsWeatherLoading(true);
    setWeatherError('');

    try {
      const location = forceGps
        ? await saveCurrentLocation()
        : (await getStoredLocation()) || await saveCurrentLocation();

      setFarmLocation(location);

      const weatherData = await getCurrentWeather({
        latitude: location.latitude,
        longitude: location.longitude,
      });

      const nextWeather = weatherData.weather;

      setWeather({
        ...nextWeather,
        location: {
          ...nextWeather.location,
          name: location.label || nextWeather.location?.name || 'Current location',
          providerName: nextWeather.location?.name,
        },
        accuracy: location.accuracy,
      });

      const alertSignature = `${location.latitude}:${location.longitude}:${nextWeather.insights?.alerts?.map((alert) => alert.title).join('|')}`;
      if (nextWeather.insights?.alerts?.length && lastWeatherAlertRef.current !== alertSignature) {
        lastWeatherAlertRef.current = alertSignature;
        scheduleWeatherAlerts(nextWeather).catch(() => null);
        triggerBackendWeatherAlerts({
          latitude: location.latitude,
          longitude: location.longitude,
        }).catch(() => null);
      }
    } catch (error) {
      setWeather(null);
      setWeatherError(error.message || 'Unable to load live weather.');
    } finally {
      setIsWeatherLoading(false);
    }
  }, []);

  const handleUseGpsLocation = useCallback(async () => {
    setIsLocationModalVisible(false);
    await loadWeather({ forceGps: true });
  }, [loadWeather]);

  const handleSaveManualLocation = useCallback(async () => {
    setIsManualLocationLoading(true);
    setManualLocationError('');

    try {
      const location = await saveManualLocation(manualLocationQuery);
      setFarmLocation(location);
      setIsLocationModalVisible(false);
      setManualLocationQuery('');
      await loadWeather();
    } catch (error) {
      setManualLocationError(error.message || 'Could not save that location.');
    } finally {
      setIsManualLocationLoading(false);
    }
  }, [loadWeather, manualLocationQuery]);

  // Fetch dashboard data when screen is focused.
  useFocusEffect(
    useCallback(() => {
      loadDashboard();
      loadWeather();
    }, [loadWeather, loadDashboard])
  );

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const [scanData, farmData] = await Promise.allSettled([
        getUserScans(),
        getUserFarms(),
      ]);
      const scans = scanData.status === 'fulfilled' ? (scanData.value?.scans || []) : [];
      const farms = farmData.status === 'fulfilled' ? (farmData.value?.farms || []) : [];
      setStats({ scans: scans.length, farms: farms.length });
      setRecentScans(scans.slice(0, 3));

      const [pending, tracked] = await Promise.all([
        getPendingTreatmentItems().catch(() => []),
        getTreatmentItems().catch(() => []),
      ]);
      setPendingTreatments(pending);
      setCompletedTreatmentCount(tracked.filter(i => i.status === 'COMPLETED').length);
    } catch { /* silently fail */ }
    setIsLoading(false);
  }, []);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.allSettled([
      loadDashboard(),
      loadWeather()
    ]);
    setIsRefreshing(false);
  }, [loadDashboard, loadWeather]);

  const weatherAccent = getWeatherAccent(weather);
  const dailyAdvice = buildDailyAdvice(weather, pendingTreatments, recentScans);

  return (
    <ScreenContainer padded={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {/* Greeting header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>AgroMind AI</Text>
            <Text style={styles.greeting}>{t(getGreetingKey())},</Text>
            <Text style={styles.name}>{firstName} 👋</Text>
          </View>
          <TouchableOpacity
            style={styles.avatarBox}
            onPress={open}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[theme.colors.primaryDark, theme.colors.primarySoft]}
              style={StyleSheet.absoluteFill}
            />
            <Ionicons name="menu" size={24} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Main scan CTA */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate(MAIN_ROUTES.SCAN)}
          style={styles.ctaOuter}
        >
          <LinearGradient
            colors={[theme.colors.primaryDark, theme.colors.surfaceSoft]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaGradient}
          >
            <View style={styles.ctaContent}>
              <View style={styles.ctaTextBlock}>
                <View style={styles.ctaBadge}>
                  <Ionicons name="sparkles" size={12} color={theme.colors.primary} />
                  <Text style={styles.ctaBadgeText}>AI Powered</Text>
                </View>
                <Text style={styles.ctaTitle}>{t('home.scanCtaTitle')}</Text>
                <Text style={styles.ctaSubtitle}>
                  {t('home.scanCtaSub')}
                </Text>
              </View>
              <View style={styles.ctaIconContainer}>
                <View style={styles.ctaIconOuter}>
                  <Ionicons name="camera" size={28} color={theme.colors.primary} />
                </View>
              </View>
            </View>
            <View style={styles.ctaButtonRow}>
              <View style={styles.ctaButton}>
                <Ionicons name="scan" size={18} color={theme.colors.background} />
                <Text style={styles.ctaButtonText}>{t('home.quickScan')}</Text>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Quick actions grid */}
        <View style={styles.quickActionsRow}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={styles.quickAction}
              activeOpacity={0.8}
              onPress={() => action.route && navigation.navigate(action.route)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: `${action.color}15` }]}>
                <Ionicons name={action.icon} size={22} color={action.color} />
              </View>
              <Text style={styles.quickActionLabel}>{t(action.labelKey)}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Today's farm advice */}
        <View style={styles.todayCard}>
          <LinearGradient
            colors={[`${dailyAdvice.color}20`, theme.colors.surface]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.todayHeader}>
            <View style={[styles.todayIcon, { backgroundColor: `${dailyAdvice.color}18` }]}>
              <Ionicons name={dailyAdvice.icon} size={20} color={dailyAdvice.color} />
            </View>
            <View style={styles.todayTextBlock}>
              <Text style={styles.todayLabel}>TODAY'S FARM ADVICE</Text>
              <Text style={styles.todayTitle}>{dailyAdvice.title}</Text>
              <Text style={styles.todayBody}>{dailyAdvice.body}</Text>
            </View>
          </View>
        </View>

        {/* Pending reminders */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionLabel}>PENDING REMINDERS</Text>
              <Text style={styles.sectionTitle}>
                {pendingTreatments.length
                  ? `${pendingTreatments.length} treatment follow-up${pendingTreatments.length === 1 ? '' : 's'}`
                  : 'No urgent treatment pending'}
              </Text>
            </View>
            {completedTreatmentCount > 0 && (
              <View style={styles.donePill}>
                <Ionicons name="checkmark-done-outline" size={13} color={theme.colors.success} />
                <Text style={styles.donePillText}>{completedTreatmentCount} done</Text>
              </View>
            )}
          </View>
          {pendingTreatments.slice(0, 2).map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.rowItem}
              onPress={() => navigation.navigate(MAIN_ROUTES.SCAN)}
              activeOpacity={0.82}
            >
              <Ionicons name="alarm-outline" size={17} color={theme.colors.warning} />
              <View style={styles.rowTextBlock}>
                <Text style={styles.rowTitle}>{cleanDiseaseName(item.diseaseName)}</Text>
                <Text style={styles.rowSub}>{item.actionPlan?.rescan || 'Rescan after treatment to track recovery.'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
            </TouchableOpacity>
          ))}
          {!pendingTreatments.length && (
            <Text style={styles.emptyText}>Treatment follow-ups will appear here after scanning.</Text>
          )}
        </View>

        {/* Recent activity */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionLabel}>RECENT ACTIVITY</Text>
              <Text style={styles.sectionTitle}>Scans and farm updates</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate(MAIN_ROUTES.HISTORY)} activeOpacity={0.8}>
              <Text style={styles.viewAllText}>View all</Text>
            </TouchableOpacity>
          </View>
          {recentScans.length ? recentScans.map((scan) => (
            <View key={scan.id || scan.createdAt} style={styles.rowItem}>
              <Ionicons
                name={scan.analysis?.isHealthy ? 'checkmark-circle-outline' : 'warning-outline'}
                size={17}
                color={scan.analysis?.isHealthy ? theme.colors.success : theme.colors.warning}
              />
              <View style={styles.rowTextBlock}>
                <Text style={styles.rowTitle}>{scan.analysis?.displayName || cleanDiseaseName(scan.cropName) || 'Crop scan'}</Text>
                <Text style={styles.rowSub}>
                  {scan.createdAt ? new Date(scan.createdAt).toLocaleDateString() : 'Recent'}
                  {scan.confidence ? ` · ${Math.round(Number(scan.confidence) * 100)}% match` : ''}
                </Text>
              </View>
            </View>
          )) : (
            <Text style={styles.emptyText}>Your latest scans will appear here after analysis.</Text>
          )}
        </View>

        {/* Weather card */}
        <View style={[styles.weatherCard, { borderColor: `${weatherAccent}55` }]}> 
          <LinearGradient
            colors={[`${weatherAccent}22`, theme.colors.surface]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.weatherTopRow}>
            <View style={styles.weatherTitleBlock}>
              <Text style={styles.weatherLabel}>{t('home.liveWeather')}</Text>
              <Text style={styles.weatherLocation}>
                {weather?.location?.name || t('home.currentFieldLocation')}
              </Text>
              {farmLocation && (
                <Text style={styles.weatherLocationMeta}>
                  {farmLocation.source === 'manual' ? t('home.manualLocation') : t('home.gpsLocation')}
                  {farmLocation.accuracy ? ` - ${farmLocation.accuracy}m accuracy` : ''}
                </Text>
              )}
            </View>
            <View style={styles.weatherActionRow}>
              <TouchableOpacity
                style={styles.weatherRefreshButton}
                onPress={() => setIsLocationModalVisible(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="location-outline" size={17} color={theme.colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.weatherRefreshButton} onPress={() => loadWeather()} activeOpacity={0.8}>
                <Ionicons name="refresh" size={17} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {isWeatherLoading ? (
            <View style={styles.weatherLoading}>
              <ActivityIndicator color={theme.colors.primary} />
              <Text style={styles.weatherMuted}>{t('home.gettingWeather')}</Text>
            </View>
          ) : weatherError ? (
            <View style={styles.weatherErrorBox}>
              <Ionicons name="location-outline" size={20} color={theme.colors.warning} />
              <Text style={styles.weatherErrorText}>{weatherError}</Text>
            </View>
          ) : (
            <>
              <View style={styles.weatherHeroRow}>
                <View style={[styles.weatherIconBox, { backgroundColor: `${weatherAccent}18` }]}>
                  <Ionicons name={getWeatherIcon(weather.condition)} size={34} color={weatherAccent} />
                </View>
                <View style={styles.weatherReadingBlock}>
                  <Text style={styles.weatherTemp}>{weather.temperature}{'\u00B0C'}</Text>
                  <Text style={styles.weatherDescription}>{weather.description}</Text>
                </View>
                <View style={[styles.weatherPill, { borderColor: weatherAccent, backgroundColor: `${weatherAccent}18` }]}>
                  <Text style={[styles.weatherPillText, { color: weatherAccent }]}>
                    {weather.insights.status}
                  </Text>
                </View>
              </View>

              <View style={styles.weatherMetricGrid}>
                <View style={styles.weatherMetric}>
                  <Ionicons name="water-outline" size={16} color={theme.colors.info} />
                  <Text style={styles.weatherMetricLabel}>{t('home.humidity')}</Text>
                  <Text style={styles.weatherMetricValue}>{weather.humidity}%</Text>
                </View>
                <View style={styles.weatherMetric}>
                  <Ionicons name="thermometer-outline" size={16} color={theme.colors.warning} />
                  <Text style={styles.weatherMetricLabel}>{t('home.feels')}</Text>
                  <Text style={styles.weatherMetricValue}>{weather.feelsLike}{'\u00B0C'}</Text>
                </View>
                <View style={styles.weatherMetric}>
                  <Ionicons name="rainy-outline" size={16} color={theme.colors.info} />
                  <Text style={styles.weatherMetricLabel}>{t('home.rain')}</Text>
                  <Text style={styles.weatherMetricValue}>{weather.rainLastHour} mm</Text>
                </View>
              </View>

              {weather.insights.alerts.length > 0 && (
                <View style={styles.weatherAlertList}>
                  {weather.insights.alerts.slice(0, 2).map((alert) => (
                    <View key={`${alert.type}-${alert.title}`} style={styles.weatherAlert}>
                      <Ionicons
                        name={alert.type === 'heat' ? 'flame-outline' : 'warning-outline'}
                        size={16}
                        color={alert.severity === 'danger' ? theme.colors.danger : theme.colors.warning}
                      />
                      <Text style={styles.weatherAlertText}>{alert.title}: {alert.message}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.weatherSuggestionBox}>
                <Ionicons name="leaf-outline" size={17} color={theme.colors.primary} />
                <Text style={styles.weatherTip}>{weather.insights.summary}</Text>
              </View>

              <View style={styles.locationControlRow}>
                <TouchableOpacity style={styles.locationControlButton} onPress={handleUseGpsLocation} activeOpacity={0.82}>
                  <Ionicons name="navigate-outline" size={16} color={theme.colors.primary} />
                  <Text style={styles.locationControlText}>{t('home.useGps')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.locationControlButton}
                  onPress={() => setIsLocationModalVisible(true)}
                  activeOpacity={0.82}
                >
                  <Ionicons name="create-outline" size={16} color={theme.colors.info} />
                  <Text style={styles.locationControlText}>{t('home.setManually')}</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        <Modal
          animationType="fade"
          transparent
          visible={isLocationModalVisible}
          onRequestClose={() => setIsLocationModalVisible(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.locationModal}>
              <View style={styles.locationModalHeader}>
                <View>
                  <Text style={styles.locationModalTitle}>{t('home.farmLocation')}</Text>
                  <Text style={styles.locationModalSub}>{farmLocation?.label || t('home.noSavedLocation')}</Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setIsLocationModalVisible(false)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.gpsLocationButton} onPress={handleUseGpsLocation} activeOpacity={0.85}>
                <View style={styles.gpsLocationIcon}>
                  <Ionicons name="navigate" size={19} color={theme.colors.primary} />
                </View>
                <View style={styles.gpsLocationTextBlock}>
                  <Text style={styles.gpsLocationTitle}>{t('home.autoDetectGps')}</Text>
                  <Text style={styles.gpsLocationSub}>{t('home.preciseGps')}</Text>
                </View>
              </TouchableOpacity>

              <Text style={styles.manualLocationLabel}>{t('home.manualLocation')}</Text>
              <TextInput
                value={manualLocationQuery}
                onChangeText={setManualLocationQuery}
                placeholder={t('home.enterLocationPlaceholder')}
                placeholderTextColor={theme.colors.textSoft}
                autoCapitalize="words"
                style={styles.manualLocationInput}
              />
              {manualLocationError ? (
                <Text style={styles.manualLocationError}>{manualLocationError}</Text>
              ) : null}

              <TouchableOpacity
                style={[styles.saveLocationButton, isManualLocationLoading && styles.disabledLocationButton]}
                onPress={handleSaveManualLocation}
                activeOpacity={0.86}
                disabled={isManualLocationLoading}
              >
                {isManualLocationLoading ? (
                  <ActivityIndicator size="small" color={theme.colors.background} />
                ) : (
                  <Ionicons name="checkmark" size={18} color={theme.colors.background} />
                )}
                <Text style={styles.saveLocationButtonText}>{t('home.saveLocation')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
        {/* AI assistant card */}
        <View style={styles.assistantCard}>
          <View style={styles.assistantRow}>
            <View style={styles.assistantIconBox}>
              <Ionicons name="sparkles" size={22} color={theme.colors.info} />
            </View>
            <View style={styles.assistantTextBlock}>
              <Text style={styles.assistantTitle}>{t('home.aiAssistant')}</Text>
              <Text style={styles.assistantSub}>
                {t('home.aiAssistantSub')}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.assistantCta}
            onPress={() => navigation.navigate(MAIN_ROUTES.ASSISTANT)}
            activeOpacity={0.8}
          >
            <Text style={styles.assistantCtaText}>{t('home.askCta') || 'Ask AgroMind AI'}</Text>
            <Ionicons name="arrow-forward" size={16} color={theme.colors.background} />
          </TouchableOpacity>
        </View>

      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.layout.tabBarBottomPadding,
  },

  // ── Today's Farm Advice ──
  todayCard: {
    overflow: 'hidden',
    marginTop: theme.spacing.xl,
    marginBottom: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  todayHeader: { flexDirection: 'row', gap: theme.spacing.md, alignItems: 'flex-start' },
  todayIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  todayTextBlock: { flex: 1 },
  todayLabel: { color: theme.colors.textMuted, fontSize: theme.typography.size.xs, fontWeight: theme.typography.weight.heavy, letterSpacing: theme.typography.letterSpacing.wide, marginBottom: 3 },
  todayTitle: { color: theme.colors.text, fontSize: theme.typography.size.md, fontWeight: theme.typography.weight.black, lineHeight: theme.typography.lineHeight.md },
  todayBody: { marginTop: theme.spacing.xxs, color: theme.colors.textSecondary, fontSize: theme.typography.size.sm, lineHeight: theme.typography.lineHeight.sm },

  // ── Section cards ──
  sectionCard: { marginBottom: theme.spacing.md, padding: theme.spacing.md, borderRadius: theme.radius.lg, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.borderSubtle },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.spacing.md, marginBottom: theme.spacing.sm },
  sectionLabel: { color: theme.colors.textMuted, fontSize: theme.typography.size.xs, fontWeight: theme.typography.weight.heavy, letterSpacing: theme.typography.letterSpacing.wide },
  sectionTitle: { marginTop: 3, color: theme.colors.text, fontSize: theme.typography.size.md, fontWeight: theme.typography.weight.black },
  donePill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: theme.spacing.sm, paddingVertical: 3, borderRadius: theme.radius.round, backgroundColor: theme.colors.successSoft },
  donePillText: { color: theme.colors.success, fontSize: theme.typography.size.xs, fontWeight: theme.typography.weight.bold },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle },
  rowTextBlock: { flex: 1 },
  rowTitle: { color: theme.colors.textSecondary, fontSize: theme.typography.size.sm, fontWeight: theme.typography.weight.bold },
  rowSub: { marginTop: 2, color: theme.colors.textMuted, fontSize: theme.typography.size.xs, lineHeight: 16 },
  viewAllText: { color: theme.colors.primary, fontSize: theme.typography.size.sm, fontWeight: theme.typography.weight.bold },
  emptyText: { marginTop: theme.spacing.xs, color: theme.colors.textMuted, fontSize: theme.typography.size.sm, lineHeight: theme.typography.lineHeight.sm },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xl,
  },
  headerText: { flex: 1 },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wider,
  },
  greeting: {
    marginTop: theme.spacing.xxs,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.medium,
  },
  name: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xxl,
    fontWeight: theme.typography.weight.black,
    letterSpacing: theme.typography.letterSpacing.tight,
  },
  avatarBox: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
  },

  // ── CTA ──
  ctaOuter: {
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
    ...theme.shadows.glow,
  },
  ctaGradient: {
    padding: theme.spacing.lg,
  },
  ctaContent: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  ctaTextBlock: { flex: 1 },
  ctaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xxs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xxs,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.primaryGlow,
    marginBottom: theme.spacing.sm,
  },
  ctaBadgeText: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
  },
  ctaTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xl,
    fontWeight: theme.typography.weight.black,
    lineHeight: theme.typography.lineHeight.lg,
  },
  ctaSubtitle: {
    marginTop: theme.spacing.xs,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  ctaIconContainer: {
    justifyContent: 'center',
  },
  ctaIconOuter: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: theme.colors.primaryGlow,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
  },
  ctaButtonRow: {
    marginTop: theme.spacing.lg,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.primary,
  },
  ctaButtonText: {
    color: theme.colors.background,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.heavy,
  },

  // ── Quick actions ──
  quickActionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  quickActionLabel: {
    marginTop: theme.spacing.xs,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
  },

  // ── Weather ──
  weatherCard: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    overflow: 'hidden',
  },
  weatherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weatherTitleBlock: {
    flex: 1,
  },
  weatherIconBox: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  weatherReadingBlock: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  weatherRefreshButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: theme.colors.glass,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  weatherLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  weatherLocation: {
    marginTop: 2,
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  weatherLocationMeta: {
    marginTop: 3,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
  },
  weatherActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginLeft: theme.spacing.sm,
  },
  weatherHeroRow: {
    marginTop: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  weatherTemp: {
    color: theme.colors.text,
    fontSize: 34,
    fontWeight: theme.typography.weight.black,
  },
  weatherDescription: {
    marginTop: 2,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
    textTransform: 'capitalize',
  },
  weatherPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.round,
    borderWidth: 1,
  },
  weatherPillText: {
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
  },
  weatherMetricGrid: {
    marginTop: theme.spacing.lg,
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  weatherMetric: {
    flex: 1,
    minHeight: 78,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.glass,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  weatherMetricLabel: {
    marginTop: theme.spacing.xxs,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
  },
  weatherMetricValue: {
    marginTop: 2,
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
  },
  weatherAlertList: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  weatherAlert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.warningSoft,
    borderWidth: 1,
    borderColor: theme.colors.warning,
  },
  weatherAlertText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
  weatherSuggestionBox: {
    marginTop: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primaryGlow,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  weatherTip: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.md,
  },
  weatherLoading: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  weatherMuted: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
  },
  weatherErrorBox: {
    marginTop: theme.spacing.lg,
    minHeight: 120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.warningSoft,
    borderWidth: 1,
    borderColor: theme.colors.warning,
  },
  weatherErrorText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.md,
  },
  locationControlRow: {
    marginTop: theme.spacing.md,
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  locationControlButton: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.glass,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
  locationControlText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.overlay,
  },
  locationModal: {
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.backgroundElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.lg,
  },
  locationModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  locationModalTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  locationModalSub: {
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
  gpsLocationButton: {
    marginTop: theme.spacing.lg,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  gpsLocationIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.colors.primaryGlow,
  },
  gpsLocationTextBlock: {
    flex: 1,
  },
  gpsLocationTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
  },
  gpsLocationSub: {
    marginTop: 2,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
  },
  manualLocationLabel: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  manualLocationInput: {
    minHeight: 52,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
  },
  manualLocationError: {
    marginTop: theme.spacing.xs,
    color: theme.colors.danger,
    fontSize: theme.typography.size.sm,
  },
  saveLocationButton: {
    marginTop: theme.spacing.md,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  disabledLocationButton: {
    opacity: 0.7,
  },
  saveLocationButtonText: {
    color: theme.colors.background,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
  },

  // ── Assistant ──
  assistantCard: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  assistantRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  assistantIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.colors.infoSoft,
  },
  assistantTextBlock: { flex: 1 },
  assistantTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  assistantSub: {
    marginTop: theme.spacing.xxs,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  assistantCta: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  assistantCtaText: {
    color: theme.colors.background,
    fontWeight: 'bold',
    fontSize: theme.typography.size.sm,
  },


});

