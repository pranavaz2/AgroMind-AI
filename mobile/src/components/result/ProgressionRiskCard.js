/**
 * ProgressionRiskCard — Expandable card showing disease progression stages
 * if left untreated. Risk levels: Low (green) | Medium (yellow) | High (red).
 */
import { useState } from 'react';
import { LayoutAnimation, Platform, StyleSheet, Text, TouchableOpacity, UIManager, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';

// Enable LayoutAnimation on Android on Old Architecture (not required/no-op on New Architecture/Fabric)
const isNewArch = global.RN$Bridgeless || global.nativeFabricUIManager;
if (!isNewArch && Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const RISK_CONFIG = {
  Low:    { color: theme.colors.success, bg: theme.colors.successSoft, icon: 'checkmark-circle-outline' },
  Medium: { color: theme.colors.warning, bg: theme.colors.warningSoft, icon: 'warning-outline' },
  High:   { color: theme.colors.danger,  bg: theme.colors.dangerSoft,  icon: 'alert-circle-outline' },
};

export default function ProgressionRiskCard({ level = 'Medium', description = '', stages = [] }) {
  const [expanded, setExpanded] = useState(false);
  const config = RISK_CONFIG[level] || RISK_CONFIG.Medium;

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(v => !v);
  }

  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.header} onPress={toggle} activeOpacity={0.8}>
        <View style={styles.titleRow}>
          <Ionicons name="trending-up-outline" size={18} color={theme.colors.textMuted} />
          <Text style={styles.title}>Disease Progression Risk</Text>
        </View>
        <View style={styles.rightRow}>
          <View style={[styles.badge, { backgroundColor: config.bg, borderColor: `${config.color}50` }]}>
            <Ionicons name={config.icon} size={13} color={config.color} />
            <Text style={[styles.badgeText, { color: config.color }]}>{level} Risk</Text>
          </View>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.colors.textMuted}
          />
        </View>
      </TouchableOpacity>

      <Text style={styles.description}>{description}</Text>

      {expanded && stages.length > 0 && (
        <View style={styles.stagesContainer}>
          <View style={styles.divider} />
          <Text style={styles.stagesLabel}>What happens if untreated:</Text>
          {stages.map((stage, i) => (
            <View key={i} style={styles.stage}>
              <View style={styles.stageLeft}>
                <View style={[styles.dot, { backgroundColor: config.color }]} />
                {i < stages.length - 1 && <View style={[styles.line, { backgroundColor: `${config.color}30` }]} />}
              </View>
              <View style={styles.stageContent}>
                <Text style={[styles.stageLabel, { color: config.color }]}>{stage.label}</Text>
                <Text style={styles.stageDetail}>{stage.detail}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {!expanded && (
        <TouchableOpacity style={styles.expandHint} onPress={toggle} activeOpacity={0.7}>
          <Text style={styles.expandHintText}>See progression stages</Text>
          <Ionicons name="chevron-down" size={13} color={theme.colors.primary} />
        </TouchableOpacity>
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
    marginBottom: theme.spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flex: 1,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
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
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.black,
  },
  description: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  expandHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
  },
  expandHintText: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.borderSubtle,
    marginVertical: theme.spacing.md,
  },
  stagesContainer: {
    marginTop: theme.spacing.xs,
  },
  stagesLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
    marginBottom: theme.spacing.md,
  },
  stage: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  stageLeft: {
    alignItems: 'center',
    width: 14,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
    borderRadius: 1,
  },
  stageContent: {
    flex: 1,
    paddingBottom: theme.spacing.sm,
  },
  stageLabel: {
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
    marginBottom: 2,
  },
  stageDetail: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
});
