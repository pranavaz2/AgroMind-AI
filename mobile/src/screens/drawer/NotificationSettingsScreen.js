import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';

export default function NotificationSettingsScreen() {
  const navigation = useNavigation();
  const [diseaseAlerts, setDiseaseAlerts] = useState(true);
  const [weatherAlerts, setWeatherAlerts] = useState(true);
  const [reminders, setReminders] = useState(true);
  const [scanLogs, setScanLogs] = useState(false);

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notification Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionDesc}>
          Select which notifications you would like to receive. Weather and disease warnings help you take proactive measures for your crops.
        </Text>

        {/* Setting 1: Extreme Weather */}
        <View style={styles.settingCard}>
          <View style={styles.settingInfo}>
            <View style={[styles.iconBox, { backgroundColor: `${theme.colors.warning}15` }]}>
              <Ionicons name="thunderstorm-outline" size={20} color={theme.colors.warning} />
            </View>
            <View style={styles.textBlock}>
              <Text style={styles.settingTitle}>Extreme Weather Alerts</Text>
              <Text style={styles.settingDesc}>
                Get warnings about heavy rainfall, high wind speeds, and heat waves near your farm location.
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => setWeatherAlerts(!weatherAlerts)} activeOpacity={0.8}>
            <Ionicons
              name={weatherAlerts ? 'toggle' : 'toggle-outline'}
              size={36}
              color={weatherAlerts ? theme.colors.primary : theme.colors.border}
            />
          </TouchableOpacity>
        </View>

        {/* Setting 2: Disease Outbreaks */}
        <View style={styles.settingCard}>
          <View style={styles.settingInfo}>
            <View style={[styles.iconBox, { backgroundColor: `${theme.colors.danger}15` }]}>
              <Ionicons name="warning-outline" size={20} color={theme.colors.danger} />
            </View>
            <View style={styles.textBlock}>
              <Text style={styles.settingTitle}>Disease Outbreak Alerts</Text>
              <Text style={styles.settingDesc}>
                Receive alerts if neighboring farms report high occurrences of potato blight, tomato leaf spot, etc.
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => setDiseaseAlerts(!diseaseAlerts)} activeOpacity={0.8}>
            <Ionicons
              name={diseaseAlerts ? 'toggle' : 'toggle-outline'}
              size={36}
              color={diseaseAlerts ? theme.colors.primary : theme.colors.border}
            />
          </TouchableOpacity>
        </View>

        {/* Setting 3: Farming Reminders */}
        <View style={styles.settingCard}>
          <View style={styles.settingInfo}>
            <View style={[styles.iconBox, { backgroundColor: `${theme.colors.primary}15` }]}>
              <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.textBlock}>
              <Text style={styles.settingTitle}>Farming Task Reminders</Text>
              <Text style={styles.settingDesc}>
                Reminders for scheduled fertilization, irrigation, crop rotation, and soil testing tasks.
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => setReminders(!reminders)} activeOpacity={0.8}>
            <Ionicons
              name={reminders ? 'toggle' : 'toggle-outline'}
              size={36}
              color={reminders ? theme.colors.primary : theme.colors.border}
            />
          </TouchableOpacity>
        </View>

        {/* Setting 4: Scan Log Completion */}
        <View style={styles.settingCard}>
          <View style={styles.settingInfo}>
            <View style={[styles.iconBox, { backgroundColor: `${theme.colors.info}15` }]}>
              <Ionicons name="checkmark-done-circle-outline" size={20} color={theme.colors.info} />
            </View>
            <View style={styles.textBlock}>
              <Text style={styles.settingTitle}>Scan Completion Logs</Text>
              <Text style={styles.settingDesc}>
                Send a summary notification when background scans finish processing and saving to history.
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => setScanLogs(!scanLogs)} activeOpacity={0.8}>
            <Ionicons
              name={scanLogs ? 'toggle' : 'toggle-outline'}
              size={36}
              color={scanLogs ? theme.colors.primary : theme.colors.border}
            />
          </TouchableOpacity>
        </View>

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
  sectionDesc: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.lg,
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  settingInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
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
    fontWeight: 'bold',
  },
  settingDesc: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    marginTop: 2,
  },
});
