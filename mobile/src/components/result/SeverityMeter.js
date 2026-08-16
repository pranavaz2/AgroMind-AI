/**
 * SeverityMeter — Enhanced severity display with color-coded progress bar.
 * Shows Mild / Moderate / High / Critical with a filled progress track.
 */
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';

const SEVERITY_CONFIG = {
  None:             { label: 'None',     progress: 0.02, color: theme.colors.success,  icon: 'checkmark-circle',   description: 'No disease severity detected.' },
  Mild:             { label: 'Mild',     progress: 0.25, color: theme.colors.success,  icon: 'leaf-outline',       description: 'Early-stage infection. Prompt action can prevent spread.' },
  Moderate:         { label: 'Moderate', progress: 0.58, color: theme.colors.warning,  icon: 'warning-outline',    description: 'Established infection. Treat within 3–5 days.' },
  High:             { label: 'High',     progress: 0.82, color: theme.colors.danger,   icon: 'alert-circle',       description: 'Severe infection. Immediate treatment required.' },
  Critical:         { label: 'Critical', progress: 1.00, color: '#FF3B30',             icon: 'skull-outline',      description: 'Critical outbreak. Crop loss likely without urgent action.' },
  Unknown:          { label: 'Unknown',  progress: 0.30, color: theme.colors.textSoft, icon: 'help-circle-outline',description: 'Severity could not be determined from the image.' },
};

export default function SeverityMeter({ severity = 'Unknown', confidence = 0 }) {
  const config = SEVERITY_CONFIG[severity] || SEVERITY_CONFIG.Unknown;
  const confidencePct = Math.round((confidence <= 1 ? confidence * 100 : confidence));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="speedometer-outline" size={18} color={theme.colors.textMuted} />
          <Text style={styles.title}>Severity Detection</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: `${config.color}20`, borderColor: `${config.color}50` }]}>
          <Ionicons name={config.icon} size={13} color={config.color} />
          <Text style={[styles.badgeText, { color: config.color }]}>{config.label}</Text>
        </View>
      </View>

      {/* Progress track */}
      <View style={styles.trackWrapper}>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${config.progress * 100}%`, backgroundColor: config.color },
            ]}
          />
        </View>
        <View style={styles.trackLabels}>
          <Text style={styles.trackLabel}>Mild</Text>
          <Text style={styles.trackLabel}>Moderate</Text>
          <Text style={styles.trackLabel}>Critical</Text>
        </View>
      </View>

      <Text style={styles.description}>{config.description}</Text>

      {confidence > 0 && (
        <View style={styles.confidenceRow}>
          <Ionicons name="analytics-outline" size={13} color={theme.colors.textSoft} />
          <Text style={styles.confidenceText}>AI confidence: {confidencePct}%</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.round,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.black,
  },
  trackWrapper: {
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
  },
  trackLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  trackLabel: {
    color: theme.colors.textSoft,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.medium,
  },
  description: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  confidenceText: {
    color: theme.colors.textSoft,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
  },
});
