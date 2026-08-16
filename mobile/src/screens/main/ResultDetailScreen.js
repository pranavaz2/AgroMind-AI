/**
 * ResultDetailScreen
 * ──────────────────
 * A sub-screen that displays one specific section of the scan result in full detail.
 * Navigated to from ResultScreen via card taps.
 *
 * type param can be:
 *   'organic'     — Organic treatment steps, method, precaution
 *   'chemical'    — Chemical treatment steps, method, precaution
 *   'action_plan' — Do today / Next 3 days / Avoid / When to rescan
 *   'disease_info'— Symptoms, progression risk, recovery timeline
 *   'smart_alerts'— Smart alerts list
 */

import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenContainer from '../../components/ScreenContainer';
import ProgressionRiskCard from '../../components/result/ProgressionRiskCard';
import RecoveryTimeline from '../../components/result/RecoveryTimeline';
import SmartAlerts from '../../components/result/SmartAlerts';
import { theme } from '../../constants/theme';

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionHeader({ icon, label, title, accentColor }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={[styles.sectionIconBox, { backgroundColor: `${accentColor}20` }]}>
        <Ionicons name={icon} size={22} color={accentColor} />
      </View>
      <View>
        <Text style={[styles.sectionEyebrow, { color: accentColor }]}>{label}</Text>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
    </View>
  );
}

function StepList({ steps, accentColor }) {
  return (
    <View style={styles.stepList}>
      {steps.map((step, i) => (
        <View key={i} style={styles.stepRow}>
          <View style={[styles.stepNumber, { backgroundColor: `${accentColor}20` }]}>
            <Text style={[styles.stepNumberText, { color: accentColor }]}>{i + 1}</Text>
          </View>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

function InfoBox({ icon, label, value, color }) {
  return (
    <View style={[styles.infoBox, { borderColor: `${color}40`, backgroundColor: `${color}10` }]}>
      <Ionicons name={icon} size={18} color={color} />
      <View style={styles.infoBoxText}>
        <Text style={[styles.infoBoxLabel, { color }]}>{label}</Text>
        <Text style={styles.infoBoxValue}>{value}</Text>
      </View>
    </View>
  );
}

function NumberedList({ items }) {
  return (
    <View style={styles.numberedList}>
      {items.map((item, i) => (
        <View key={i} style={styles.numberedRow}>
          <View style={styles.numberCircle}>
            <Text style={styles.numberText}>{i + 1}</Text>
          </View>
          <Text style={styles.numberedText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

// ── Section renderers ─────────────────────────────────────────────────────────

function OrganicView({ organic }) {
  if (!organic) return <Text style={styles.emptyMsg}>No organic treatment data available.</Text>;
  return (
    <>
      <SectionHeader
        icon="leaf"
        label="Natural & Organic"
        title="Organic Treatment"
        accentColor={theme.colors.success}
      />
      <Text style={styles.intro}>
        These are natural, eco-friendly methods that are safer for soil health and biodiversity. Best for early-stage infections or preventive care.
      </Text>
      <Text style={styles.subheading}>Treatment Steps</Text>
      <StepList steps={organic.steps || []} accentColor={theme.colors.success} />
      {organic.method && (
        <InfoBox
          icon="information-circle-outline"
          label="How to Apply"
          value={organic.method}
          color={theme.colors.info}
        />
      )}
      {organic.precaution && (
        <InfoBox
          icon="warning-outline"
          label="Precaution"
          value={organic.precaution}
          color={theme.colors.warning}
        />
      )}
    </>
  );
}

function ChemicalView({ chemical }) {
  if (!chemical) return <Text style={styles.emptyMsg}>No chemical treatment data available.</Text>;
  return (
    <>
      <SectionHeader
        icon="flask"
        label="Conventional & Chemical"
        title="Chemical Treatment"
        accentColor={theme.colors.info}
      />
      <Text style={styles.intro}>
        Chemical fungicides, bactericides, or insecticides provide faster, more potent control — especially for moderate to severe infections. Always follow label directions.
      </Text>
      <Text style={styles.subheading}>Treatment Steps</Text>
      <StepList steps={chemical.steps || []} accentColor={theme.colors.info} />
      {chemical.method && (
        <InfoBox
          icon="information-circle-outline"
          label="How to Apply"
          value={chemical.method}
          color={theme.colors.info}
        />
      )}
      {chemical.precaution && (
        <InfoBox
          icon="warning-outline"
          label="Safety Precaution"
          value={chemical.precaution}
          color={theme.colors.warning}
        />
      )}
    </>
  );
}

function ActionPlanView({ actionPlan, cropName }) {
  return (
    <>
      <SectionHeader
        icon="clipboard"
        label="Step-by-Step Farmer Guide"
        title="Treatment Action Plan"
        accentColor={theme.colors.primary}
      />

      <View style={styles.planSection}>
        <View style={styles.planSectionHeader}>
          <Ionicons name="today-outline" size={18} color={theme.colors.primary} />
          <Text style={styles.planSectionTitle}>Do Today</Text>
        </View>
        <NumberedList items={actionPlan.doToday} />
      </View>

      <View style={styles.planSection}>
        <View style={styles.planSectionHeader}>
          <Ionicons name="calendar-outline" size={18} color={theme.colors.info} />
          <Text style={[styles.planSectionTitle, { color: theme.colors.info }]}>Next 3 Days</Text>
        </View>
        <NumberedList items={actionPlan.nextThreeDays} />
      </View>

      <View style={styles.planSection}>
        <View style={styles.planSectionHeader}>
          <Ionicons name="close-circle-outline" size={18} color={theme.colors.warning} />
          <Text style={[styles.planSectionTitle, { color: theme.colors.warning }]}>Avoid Doing</Text>
        </View>
        <NumberedList items={actionPlan.avoid} />
      </View>

      <View style={styles.rescanBox}>
        <View style={styles.rescanHeader}>
          <Ionicons name="repeat-outline" size={20} color={theme.colors.primary} />
          <Text style={styles.rescanTitle}>When to Rescan</Text>
        </View>
        <Text style={styles.rescanText}>{actionPlan.rescan}</Text>
      </View>
    </>
  );
}

function DiseaseInfoView({ symptoms, progressionRisk, recoveryTimeline, diseaseCategory, diseaseName }) {
  return (
    <>
      <SectionHeader
        icon="medkit-outline"
        label="Disease Intelligence"
        title="Disease Information"
        accentColor={theme.colors.danger}
      />

      <Text style={styles.intro}>
        This section shows how the detected disease behaves, how fast it progresses without treatment, and how long recovery typically takes with treatment. These are based on established agronomic knowledge for this disease category.
      </Text>

      {/* Symptoms */}
      {symptoms.length > 0 && (
        <View style={styles.planSection}>
          <View style={styles.planSectionHeader}>
            <Ionicons name="eye-outline" size={18} color={theme.colors.warning} />
            <Text style={[styles.planSectionTitle, { color: theme.colors.warning }]}>Symptoms Observed</Text>
          </View>
          <View style={styles.symptomList}>
            {symptoms.map((s, i) => (
              <View key={i} style={styles.symptomRow}>
                <View style={styles.symptomDot} />
                <Text style={styles.symptomText}>{s}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Progression Risk explanation */}
      <View style={styles.explainerBox}>
        <Ionicons name="trending-up-outline" size={18} color={theme.colors.danger} />
        <View style={styles.explainerText}>
          <Text style={[styles.explainerLabel, { color: theme.colors.danger }]}>About Disease Progression Risk</Text>
          <Text style={styles.explainerDesc}>
            This shows how the disease is likely to spread across your crop if left untreated — based on the disease type (fungal/bacterial/viral) and current severity. It helps you understand urgency, not the exact outcome.
          </Text>
        </View>
      </View>
      <ProgressionRiskCard
        level={progressionRisk.level}
        description={progressionRisk.description}
        stages={progressionRisk.stages}
      />

      {/* Recovery Timeline explanation */}
      <View style={[styles.explainerBox, { marginTop: theme.spacing.lg }]}>
        <Ionicons name="time-outline" size={18} color={theme.colors.success} />
        <View style={styles.explainerText}>
          <Text style={[styles.explainerLabel, { color: theme.colors.success }]}>About Recovery Timeline</Text>
          <Text style={styles.explainerDesc}>
            These are estimated recovery timeframes based on similar disease types and severity levels from agronomic research. Actual recovery depends on your local weather conditions, how early treatment begins, and how consistently it is applied.
          </Text>
        </View>
      </View>
      <RecoveryTimeline
        minDays={recoveryTimeline.minDays}
        maxDays={recoveryTimeline.maxDays}
        milestones={recoveryTimeline.milestones}
        category={diseaseCategory}
      />
    </>
  );
}

function SmartAlertsView({ alerts }) {
  return (
    <>
      <SectionHeader
        icon="notifications-outline"
        label="AI-Powered Warnings"
        title="Smart Alerts"
        accentColor={theme.colors.warning}
      />
      <Text style={styles.intro}>
        These alerts are automatically generated based on the disease detected, its severity, and current confidence level. They help you act faster and safer.
      </Text>
      <SmartAlerts alerts={alerts} />
    </>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function ResultDetailScreen({ navigation, route }) {
  const { type, organic, chemical, actionPlan, symptoms, progressionRisk, recoveryTimeline,
    diseaseCategory, diseaseName, cropName, smartAlerts } = route.params || {};

  function renderContent() {
    switch (type) {
      case 'organic':   return <OrganicView organic={organic} />;
      case 'chemical':  return <ChemicalView chemical={chemical} />;
      case 'action_plan': return <ActionPlanView actionPlan={actionPlan} cropName={cropName} />;
      case 'disease_info': return (
        <DiseaseInfoView
          symptoms={symptoms || []}
          progressionRisk={progressionRisk || {}}
          recoveryTimeline={recoveryTimeline || {}}
          diseaseCategory={diseaseCategory}
          diseaseName={diseaseName}
        />
      );
      case 'smart_alerts': return <SmartAlertsView alerts={smartAlerts || []} />;
      default: return <Text style={styles.emptyMsg}>Unknown section.</Text>;
    }
  }

  return (
    <ScreenContainer padded={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Back */}
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
        </TouchableOpacity>

        {renderContent()}
      </ScrollView>
    </ScreenContainer>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: theme.spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  sectionIconBox: {
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  sectionEyebrow: {
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  sectionTitle: {
    marginTop: 2,
    color: theme.colors.text,
    fontSize: theme.typography.size.xl,
    fontWeight: theme.typography.weight.black,
  },
  intro: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
    marginBottom: theme.spacing.lg,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primaryDark,
  },
  subheading: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
    marginBottom: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  stepList: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  stepNumber: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    flexShrink: 0,
  },
  stepNumberText: {
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.heavy,
  },
  stepText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm,
  },
  infoBoxText: { flex: 1 },
  infoBoxLabel: {
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  infoBoxValue: {
    marginTop: 4,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
  planSection: {
    marginBottom: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  planSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  planSectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  numberedList: { gap: theme.spacing.md },
  numberedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  numberCircle: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceSoft,
    marginRight: theme.spacing.md,
    marginTop: 1,
    flexShrink: 0,
  },
  numberText: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
  },
  numberedText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  rescanBox: {
    padding: theme.spacing.lg,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.primaryGlow,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
  },
  rescanHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  rescanTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: theme.typography.weight.black,
  },
  rescanText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  symptomList: { gap: theme.spacing.sm },
  symptomRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  symptomDot: {
    width: 6,
    height: 6,
    marginTop: 7,
    marginRight: theme.spacing.md,
    borderRadius: 3,
    backgroundColor: theme.colors.warning,
  },
  symptomText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  explainerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: theme.spacing.sm,
  },
  explainerText: { flex: 1 },
  explainerLabel: {
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.black,
    marginBottom: 4,
  },
  explainerDesc: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
  emptyMsg: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.md,
    textAlign: 'center',
    marginTop: theme.spacing.xl,
  },
});
