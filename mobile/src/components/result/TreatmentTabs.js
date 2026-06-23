/**
 * TreatmentTabs — Tab layout showing Organic and Chemical treatment options.
 * Each tab has: numbered steps, application method, and precaution warning.
 */
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';

const TABS = [
  { id: 'organic',   label: 'Organic',   icon: 'leaf-outline',         color: theme.colors.success },
  { id: 'chemical',  label: 'Chemical',  icon: 'flask-outline',        color: theme.colors.info    },
];

function StepList({ steps }) {
  return (
    <View style={styles.stepList}>
      {steps.map((step, i) => (
        <View key={i} style={styles.stepRow}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>{i + 1}</Text>
          </View>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

export default function TreatmentTabs({ organic, chemical }) {
  const [activeTab, setActiveTab] = useState('organic');
  const data = activeTab === 'organic' ? organic : chemical;

  if (!organic && !chemical) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="medical-outline" size={18} color={theme.colors.textMuted} />
        <Text style={styles.title}>Treatment Options</Text>
      </View>

      {/* Tab switcher */}
      <View style={styles.tabRow}>
        {TABS.map(tab => {
          const active = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, active && { backgroundColor: tab.color + '18', borderColor: tab.color + '60' }]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.8}
            >
              <Ionicons name={tab.icon} size={15} color={active ? tab.color : theme.colors.textSoft} />
              <Text style={[styles.tabText, active && { color: tab.color }]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {data && (
        <>
          <StepList steps={data.steps || []} />

          {data.method && (
            <View style={styles.methodBox}>
              <Ionicons name="information-circle-outline" size={15} color={theme.colors.info} />
              <View style={styles.methodContent}>
                <Text style={styles.methodLabel}>Application method</Text>
                <Text style={styles.methodText}>{data.method}</Text>
              </View>
            </View>
          )}

          {data.precaution && (
            <View style={styles.precautionBox}>
              <Ionicons name="warning-outline" size={15} color={theme.colors.warning} />
              <View style={styles.methodContent}>
                <Text style={styles.precautionLabel}>Precaution</Text>
                <Text style={styles.precautionText}>{data.precaution}</Text>
              </View>
            </View>
          )}
        </>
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
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  tabRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    backgroundColor: theme.colors.surfaceSoft,
  },
  tabText: {
    color: theme.colors.textSoft,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.black,
  },
  stepList: {
    gap: theme.spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  stepNumber: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceSoft,
    flexShrink: 0,
    marginTop: 1,
  },
  stepNumberText: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
  },
  stepText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  methodBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.lg,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.infoSoft,
    borderWidth: 1,
    borderColor: `${theme.colors.info}30`,
  },
  precautionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.warningSoft,
    borderWidth: 1,
    borderColor: `${theme.colors.warning}30`,
  },
  methodContent: {
    flex: 1,
    gap: 3,
  },
  methodLabel: {
    color: theme.colors.info,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  methodText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
  precautionLabel: {
    color: theme.colors.warning,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  precautionText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
});
