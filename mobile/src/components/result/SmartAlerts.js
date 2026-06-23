/**
 * SmartAlerts — Contextual alert cards derived from disease type and severity.
 * Priority: info (blue) | warning (yellow) | critical (red)
 */
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';

const PRIORITY_STYLES = {
  info: {
    bg: theme.colors.infoSoft,
    border: `${theme.colors.info}40`,
    icon: theme.colors.info,
    text: theme.colors.info,
  },
  warning: {
    bg: theme.colors.warningSoft,
    border: `${theme.colors.warning}50`,
    icon: theme.colors.warning,
    text: theme.colors.warning,
  },
  critical: {
    bg: theme.colors.dangerSoft,
    border: `${theme.colors.danger}50`,
    icon: theme.colors.danger,
    text: theme.colors.danger,
  },
};

function AlertCard({ alert, onDismiss }) {
  const s = PRIORITY_STYLES[alert.priority] || PRIORITY_STYLES.info;

  return (
    <View style={[styles.card, { backgroundColor: s.bg, borderColor: s.border }]}>
      <View style={styles.cardIconBox}>
        <Ionicons name={alert.icon} size={20} color={s.icon} />
      </View>
      <View style={styles.cardBody}>
        <Text style={[styles.cardTitle, { color: s.text }]}>{alert.title}</Text>
        <Text style={styles.cardMessage}>{alert.message}</Text>
      </View>
      <TouchableOpacity style={styles.dismissButton} onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="close" size={15} color={theme.colors.textSoft} />
      </TouchableOpacity>
    </View>
  );
}

export default function SmartAlerts({ alerts = [] }) {
  const [dismissed, setDismissed] = useState(new Set());

  const visible = alerts.filter((_, i) => !dismissed.has(i));
  if (visible.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Ionicons name="notifications-outline" size={16} color={theme.colors.textMuted} />
        <Text style={styles.sectionLabel}>Smart Alerts</Text>
      </View>
      {alerts.map((alert, i) =>
        dismissed.has(i) ? null : (
          <AlertCard
            key={i}
            alert={alert}
            onDismiss={() => setDismissed(prev => new Set([...prev, i]))}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  sectionLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wider,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
  },
  cardIconBox: {
    marginTop: 1,
  },
  cardBody: {
    flex: 1,
    gap: 3,
  },
  cardTitle: {
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.black,
  },
  cardMessage: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
  dismissButton: {
    marginTop: 1,
  },
});
