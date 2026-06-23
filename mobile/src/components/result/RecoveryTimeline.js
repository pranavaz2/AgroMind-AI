/**
 * RecoveryTimeline — Visual timeline showing recovery milestones.
 * Shows estimated duration and key checkpoints with icons.
 */
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';

function TimelineItem({ milestone, isLast, isFirst }) {
  return (
    <View style={styles.item}>
      {/* Left column: line + dot */}
      <View style={styles.lineColumn}>
        {/* Top line */}
        <View style={[styles.line, isFirst && styles.lineInvisible]} />
        {/* Icon circle */}
        <View style={[styles.iconCircle, isFirst && styles.iconCircleActive]}>
          <Ionicons
            name={milestone.icon}
            size={16}
            color={isFirst ? theme.colors.background : theme.colors.primary}
          />
        </View>
        {/* Bottom line */}
        {!isLast && <View style={styles.line} />}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, isFirst && styles.labelActive]}>{milestone.label}</Text>
          {milestone.day > 0 && (
            <View style={styles.dayBadge}>
              <Text style={styles.dayText}>Day {milestone.day}</Text>
            </View>
          )}
        </View>
        <Text style={styles.detail}>{milestone.detail}</Text>
      </View>
    </View>
  );
}

export default function RecoveryTimeline({ minDays, maxDays, milestones = [], category = 'unknown' }) {
  if (!milestones || milestones.length === 0) return null;

  const isViral = category === 'viral';
  const durationText = isViral
    ? 'No recovery — virus cannot be cured'
    : minDays === maxDays
      ? `~${minDays} days with treatment`
      : `${minDays}–${maxDays} days with treatment`;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="time-outline" size={18} color={theme.colors.textMuted} />
          <Text style={styles.title}>Recovery Timeline</Text>
        </View>
        <View style={[styles.durationBadge, isViral && styles.durationBadgeDanger]}>
          <Ionicons
            name={isViral ? 'alert-circle-outline' : 'calendar-outline'}
            size={13}
            color={isViral ? theme.colors.danger : theme.colors.primary}
          />
          <Text style={[styles.durationText, isViral && styles.durationTextDanger]}>
            {durationText}
          </Text>
        </View>
      </View>

      <Text style={styles.note}>
        {isViral
          ? 'Viral infections cannot be cured. Focus on containment and replanting.'
          : 'Estimated recovery with consistent treatment. Results vary by crop and conditions.'}
      </Text>

      <View style={styles.timeline}>
        {milestones.map((m, i) => (
          <TimelineItem
            key={i}
            milestone={m}
            isFirst={i === 0}
            isLast={i === milestones.length - 1}
          />
        ))}
      </View>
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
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
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.primaryGlow,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}40`,
    flexShrink: 1,
  },
  durationBadgeDanger: {
    backgroundColor: theme.colors.dangerSoft,
    borderColor: `${theme.colors.danger}40`,
  },
  durationText: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.black,
    flexShrink: 1,
  },
  durationTextDanger: {
    color: theme.colors.danger,
  },
  note: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
    marginBottom: theme.spacing.lg,
    fontStyle: 'italic',
  },
  timeline: {
    gap: 0,
  },
  item: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    minHeight: 72,
  },
  lineColumn: {
    alignItems: 'center',
    width: 36,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: theme.colors.borderSubtle,
    borderRadius: 1,
  },
  lineInvisible: {
    backgroundColor: 'transparent',
  },
  iconCircle: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: theme.colors.surfaceSoft,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}40`,
  },
  iconCircleActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  content: {
    flex: 1,
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.lg,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: 4,
  },
  label: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
  },
  labelActive: {
    color: theme.colors.primary,
  },
  dayBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.surfaceMuted,
  },
  dayText: {
    color: theme.colors.textSoft,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
  },
  detail: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
});
