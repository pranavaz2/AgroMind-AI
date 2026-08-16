/**
 * ResultScreen — Smart Single-Scroll Design
 * ──────────────────────────────────────────
 * Progressive disclosure layout:
 *   1. Leaf image + disease hero card
 *   2. "Act Now" priority banner (always visible)
 *   3. Organic / Chemical treatment tabs (inline, always visible)
 *   4. Collapsible: Action Plan details
 *   5. Collapsible: Disease Info (progression, recovery, symptoms)
 *   6. Collapsible: Smart Alerts
 *   7. Action toolbar + secondary actions
 *
 * AI confidence is dev-only (console.log), not shown to users.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Animated, Easing, Image, Modal, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ScreenContainer from '../../components/ScreenContainer';
import SeverityMeter from '../../components/result/SeverityMeter';
import ProgressionRiskCard from '../../components/result/ProgressionRiskCard';
import RecoveryTimeline from '../../components/result/RecoveryTimeline';
import TreatmentTabs from '../../components/result/TreatmentTabs';
import { MAIN_ROUTES, ROOT_ROUTES } from '../../constants/routes';
import { theme } from '../../constants/theme';
import { createCommunityPost } from '../../services/communityService';
import { createBackendReminder, scheduleLocalNotification } from '../../services/notificationService';
import { markFollowUpScan, markTreatmentComplete, upsertTreatmentPlan } from '../../services/treatmentTrackingService';
import { getProgressionRisk, getOrganicTreatments, getChemicalTreatments, getRecoveryTimeline, getCategoryFieldNote } from '../../services/diseaseInsights';
import { severityColors } from '../../constants/severity';

// ── Helpers ───────────────────────────────────────────────────────────────────

function getSourceLabel(source) {
  if (source === 'on-device' || source === 'tensorflow') return 'On-Device AI';
  if (source === 'tensorflow_fastapi' || source === 'server') return 'Cloud AI';
  if (source === 'gemini') return 'Smart Engine';
  return 'AI Engine';
}

function formatCleanDiseaseTitle(name) {
  if (!name) return 'Unknown Symptom';
  let clean = String(name).replace(/___/g, ' — ').replace(/_/g, ' ');
  clean = clean.replace(/\(maize\)/gi, 'Corn').replace(/\s+/g, ' ').trim();
  return clean;
}

function formatSeverityLabel(sev) {
  if (!sev || sev === 'Unknown') return 'Unknown';
  const lower = String(sev).replace(/_/g, ' ').trim().toLowerCase();
  if (lower === 'needs attention' || lower === 'needs_attention') return 'Moderate';
  if (lower === 'none' || lower === 'healthy') return 'None';
  const s = String(sev).replace(/_/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildActionPlan({ cropName, diseaseName, severity, isHealthy, prevention }) {
  const crop = cropName || 'crop';
  if (isHealthy) {
    return {
      actNow: `Your ${crop} looks healthy. Continue regular monitoring.`,
      doToday: [`No treatment needed. Inspect ${crop} leaves during routine field walk.`],
      nextThreeDays: ['Keep normal irrigation and nutrition schedule.', 'Rescan only if new spots, curling, or mould appears.'],
      avoid: [`Avoid unnecessary pesticide or fungicide use on healthy ${crop} leaves.`],
      rescan: 'Rescan in 7 days, or sooner if symptoms appear.',
      rescanDays: 7,
    };
  }
  const severe = ['high', 'critical'].some(k => String(severity || '').toLowerCase().includes(k));
  return {
    actNow: severe
      ? `Urgent: Inspect all ${crop} plants now and isolate affected ones.`
      : `Prune infected ${crop} leaves and begin treatment within 24 hours.`,
    doToday: [
      `Inspect all nearby ${crop} plants for similar ${diseaseName} symptoms.`,
      'Prune and safely destroy severely infected leaves — do NOT compost them.',
    ],
    nextThreeDays: [
      'Monitor nearby healthy foliage to check if symptoms are spreading.',
      prevention[0] || 'Improve airflow between plants and keep foliage dry during watering.',
    ],
    avoid: [
      'Do not spray during rain, strong wind, or peak afternoon heat.',
      'Do not apply chemicals without checking label directions or local agronomist guidance.',
    ],
    rescan: severe
      ? `Rescan the same ${crop} plant in 3 days to verify recovery.`
      : `Rescan in 5 days to confirm improvement.`,
    rescanDays: severe ? 3 : 5,
  };
}

// ── Collapsible Section ───────────────────────────────────────────────────────

function CollapsibleSection({ icon, title, iconColor, defaultOpen = false, badge, children }) {
  const [open, setOpen] = useState(defaultOpen);
  const anim = useRef(new Animated.Value(defaultOpen ? 1 : 0)).current;

  function toggle() {
    const toValue = open ? 0 : 1;
    Animated.timing(anim, {
      toValue,
      duration: 280,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
    setOpen(!open);
  }

  const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <View style={styles.collapsible}>
      <TouchableOpacity style={styles.collapsibleHeader} onPress={toggle} activeOpacity={0.8}>
        <View style={[styles.collapsibleIconBox, { backgroundColor: `${iconColor}18` }]}>
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
        <Text style={styles.collapsibleTitle}>{title}</Text>
        {badge != null && (
          <View style={[styles.collapsibleBadge, { backgroundColor: iconColor }]}>
            <Text style={styles.collapsibleBadgeText}>{badge}</Text>
          </View>
        )}
        <Animated.View style={{ transform: [{ rotate }], marginLeft: 'auto' }}>
          <Ionicons name="chevron-down" size={18} color={theme.colors.textSoft} />
        </Animated.View>
      </TouchableOpacity>

      {open && (
        <View style={styles.collapsibleBody}>
          {children}
        </View>
      )}
    </View>
  );
}

// ── Numbered List ─────────────────────────────────────────────────────────────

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

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function ResultScreen({ navigation, route }) {
  const imageUri = route?.params?.imageUri;
  const scanData = route?.params?.scanData;

  const analysis = scanData?.analysis || {};
  const scan = scanData?.scan || {};
  const topPredictions = analysis.topPredictions || analysis.rawPrediction?.top_predictions || [];

  const diseaseName = formatCleanDiseaseTitle(
    analysis.diseaseName || analysis.displayName || scan.cropName || 'Unknown'
  );
  const cropName = scan.cropName || analysis.cropName || '';
  const severityRaw = analysis.severity || 'Unknown';
  const severity = formatSeverityLabel(severityRaw);
  const rawConfidence = Number(analysis.confidence);
  const confidencePercent = Number.isFinite(rawConfidence)
    ? (rawConfidence <= 1 ? rawConfidence * 100 : rawConfidence)
    : 100;
  const confidence = Number.isFinite(rawConfidence) ? `${Math.round(confidencePercent)}%` : '--';
  const isLowConfidence = confidencePercent < 70;
  const description = analysis.description || '';
  const symptoms = analysis.symptoms || [];
  const prevention = Array.isArray(analysis.prevention)
    ? analysis.prevention
    : analysis.prevention ? [analysis.prevention] : [];
  const isHealthy = analysis.isHealthy || diseaseName.toLowerCase().includes('healthy');
  const sourceLabel = getSourceLabel(analysis.predictionSource || analysis.source);
  const predictionTimeMs = analysis.predictionTimeMs;
  const sevColor = severityColors[severity] || theme.colors.warning;
  const isSevere = ['high', 'critical'].some(k => severity.toLowerCase().includes(k));

  const diseaseCategory = analysis.category || analysis.diseaseCategory || 'unknown';

  const fieldNote = useMemo(() => getCategoryFieldNote(diseaseCategory, diseaseName, isHealthy), [diseaseCategory, diseaseName, isHealthy]);
  const progressionRisk = useMemo(() => getProgressionRisk(diseaseCategory, severity, diseaseName), [diseaseCategory, severity, diseaseName]);
  const organicTreatments = useMemo(() => getOrganicTreatments(diseaseCategory, diseaseName), [diseaseCategory, diseaseName]);
  const chemicalTreatments = useMemo(() => getChemicalTreatments(diseaseCategory, diseaseName), [diseaseCategory, diseaseName]);
  const recoveryTimeline = useMemo(() => getRecoveryTimeline(diseaseCategory, severity, diseaseName), [diseaseCategory, severity, diseaseName]);
  const actionPlan = useMemo(
    () => buildActionPlan({ cropName, diseaseName, severity, isHealthy, prevention }),
    [cropName, diseaseName, severity, isHealthy, prevention.join('|')]
  );

  // Dev-only logging
  useEffect(() => {
    if (__DEV__) {
      console.log('[AgroMind Debug]', {
        source: analysis.predictionSource || analysis.source,
        confidence: confidencePercent.toFixed(1) + '%',
        predictionTimeMs,
        topPredictions: topPredictions.slice(0, 3),
        severity: severityRaw,
        diseaseName,
        category: diseaseCategory,
        fieldNote,
      });
    }
  }, []);

  // ── State ─────────────────────────────────────────────────────────────────
  const [shareVisible, setShareVisible] = useState(false);
  const [shareText, setShareText] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [trackingItem, setTrackingItem] = useState(null);
  const [isTreatmentDone, setIsTreatmentDone] = useState(false);
  const [isReminderSaving, setIsReminderSaving] = useState(false);

  useEffect(() => {
    upsertTreatmentPlan({ scanData, imageUri, actionPlan })
      .then((item) => { setTrackingItem(item); setIsTreatmentDone(item?.status === 'COMPLETED'); })
      .catch(() => null);
  }, []);

  const defaultShareBody = isHealthy
    ? `My ${cropName || 'crop'} looks healthy! AgroMind confirmed it with ${confidence} confidence.`
    : `AgroMind detected "${diseaseName}" in my ${cropName || 'crop'} (${confidence} confidence). Has anyone dealt with this before?`;

  // ── Handlers ──────────────────────────────────────────────────────────────

  async function handleSetReminder() {
    setIsReminderSaving(true);
    const scheduled = new Date(Date.now() + actionPlan.rescanDays * 24 * 60 * 60 * 1000);
    try {
      await createBackendReminder({ title: `Rescan ${diseaseName}`, body: actionPlan.rescan, scheduledFor: scheduled.toISOString(), isRecurring: false });
      await scheduleLocalNotification({ title: 'Follow-up reminder saved', body: actionPlan.rescan, data: { type: 'FARMING_REMINDER', diseaseName }, seconds: 2 }).catch(() => null);
      Alert.alert('Reminder set ✓', `You'll be reminded on ${scheduled.toLocaleDateString()}.`);
    } catch (err) {
      Alert.alert('Reminder not saved', err.message || 'Could not create the reminder. Please try again.');
    } finally {
      setIsReminderSaving(false);
    }
  }

  async function handleMarkTreatmentDone() {
    if (!trackingItem?.id) {
      Alert.alert('Not tracked', 'Scan again to start tracking this plant.');
      return;
    }
    const updated = await markTreatmentComplete(trackingItem.id);
    setTrackingItem(updated);
    setIsTreatmentDone(true);
    Alert.alert('Treatment marked done ✓', 'Rescan this plant in a few days to confirm full recovery.');
  }

  async function handleFollowUpScan() {
    if (trackingItem?.id) await markFollowUpScan(trackingItem.id).catch(() => null);
    navigation.navigate(ROOT_ROUTES.MAIN, { screen: MAIN_ROUTES.SCAN });
  }

  function handleAskAssistant() {
    const q = isHealthy
      ? `My ${cropName || 'crop'} scan: ${diseaseName}, ${confidence} confidence. How do I keep it healthy?`
      : `AgroMind detected "${diseaseName}" (Severity: ${severity}, Confidence: ${confidence}) in my ${cropName || 'crop'}. What treatment should I follow?`;
    navigation.navigate(ROOT_ROUTES.MAIN, { screen: MAIN_ROUTES.ASSISTANT, params: { prefillQuestion: q } });
  }

  async function handleShareToCommunity() {
    if (!shareText.trim()) { Alert.alert('Empty message', 'Please write something before sharing.'); return; }
    setIsSharing(true);
    try {
      await createCommunityPost({ type: isHealthy ? 'POST' : 'QUESTION', title: isHealthy ? '' : `Help: ${diseaseName} detected`, body: shareText, cropName: cropName || '', imageUri: imageUri || null });
      setShareVisible(false);
      Alert.alert('Posted!', 'Shared with the farming community.');
    } catch { Alert.alert('Share failed', 'Could not share. Please try again.'); }
    finally { setIsSharing(false); }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <ScreenContainer padded={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ── Back button ── */}
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
        </TouchableOpacity>

        {/* ── Low Confidence Warning ── */}
        {isLowConfidence && (
          <View style={styles.warningBox}>
            <Ionicons name="warning" size={18} color={theme.colors.warning} />
            <Text style={styles.warningText} numberOfLines={2}>
              Low confidence ({confidence}) — inspect the plant before treating.
            </Text>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.warningRetakeBtn} activeOpacity={0.82}>
              <Text style={styles.warningRetakeText}>Rescan</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Hero: Image + Disease Card ── */}
        <View style={styles.heroCard}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.heroImage} />
          ) : (
            <View style={styles.heroImageEmpty}>
              <Ionicons name="leaf-outline" size={36} color={theme.colors.primary} />
            </View>
          )}

          {/* Confidence overlay on image */}
          <View style={[styles.confidenceOverlay, { borderColor: sevColor }]}>
            <Text style={[styles.confidenceOverlayValue, { color: sevColor }]}>{confidence}</Text>
            <Text style={styles.confidenceOverlayLabel}>match</Text>
          </View>

          {/* Disease info below image, inside same card */}
          <View style={styles.heroBody}>
            <View style={styles.heroBodyTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>{isHealthy ? 'Crop Status' : 'Detected Disease'}</Text>
                <Text style={styles.heroDiseaseName} numberOfLines={2}>{diseaseName}</Text>
              </View>
            </View>

            <View style={styles.pillsRow}>
              {/* Severity pill */}
              <View style={[styles.pill, { backgroundColor: `${sevColor}20`, borderColor: sevColor }]}>
                <View style={[styles.pillDot, { backgroundColor: sevColor }]} />
                <Text style={[styles.pillText, { color: sevColor }]}>{severity}</Text>
              </View>
              {/* Healthy/Disease pill */}
              {isHealthy ? (
                <View style={[styles.pill, { backgroundColor: `${theme.colors.success}20`, borderColor: theme.colors.success }]}>
                  <Ionicons name="checkmark-circle" size={13} color={theme.colors.success} />
                  <Text style={[styles.pillText, { color: theme.colors.success }]}>Healthy</Text>
                </View>
              ) : (
                <View style={[styles.pill, { backgroundColor: theme.colors.dangerSoft, borderColor: theme.colors.danger }]}>
                  <Ionicons name="alert-circle" size={13} color={theme.colors.danger} />
                  <Text style={[styles.pillText, { color: theme.colors.danger }]}>Needs Treatment</Text>
                </View>
              )}
              {/* Source badge */}
              <View style={styles.sourceBadge}>
                <Ionicons name="hardware-chip-outline" size={11} color={theme.colors.info} />
                <Text style={styles.sourceText}>{sourceLabel}</Text>
              </View>
            </View>

            {/* Description — 2 lines max */}
            {!!description && (
              <Text style={styles.heroDescription} numberOfLines={2}>{description}</Text>
            )}
          </View>
        </View>

        {/* ── "Act Now" priority banner — always visible ── */}
        <View style={[styles.actNowBanner, isSevere && styles.actNowBannerUrgent]}>
          <View style={[styles.actNowIcon, { backgroundColor: isSevere ? `${theme.colors.danger}25` : theme.colors.primaryGlow }]}>
            <Ionicons
              name={isSevere ? 'warning' : 'flash'}
              size={20}
              color={isSevere ? theme.colors.danger : theme.colors.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actNowLabel, { color: isSevere ? theme.colors.danger : theme.colors.primary }]}>
              {isSevere ? 'Urgent Action' : 'Act Now'}
            </Text>
            <Text style={styles.actNowText}>{actionPlan.actNow}</Text>
          </View>
        </View>

        {/* ── Severity Meter ── */}
        {!isHealthy && (
          <SeverityMeter severity={severity} confidence={rawConfidence} />
        )}

        {/* ── Inline Treatment Tabs (most critical — always visible) ── */}
        {!isHealthy && (
          <TreatmentTabs organic={organicTreatments} chemical={chemicalTreatments} />
        )}

        {/* ── Category Field Note (compact, inline — replaces SmartAlerts) ── */}
        {!isHealthy && !!fieldNote && (
          <View style={[styles.fieldNote, { borderLeftColor: fieldNote.color }]}>
            <Ionicons name={fieldNote.icon} size={16} color={fieldNote.color} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldNoteTitle, { color: fieldNote.color }]}>{fieldNote.title}</Text>
              <Text style={styles.fieldNoteText}>{fieldNote.message}</Text>
            </View>
          </View>
        )}

        {/* ── Collapsible: Action Plan ── */}
        <CollapsibleSection
          icon="clipboard-outline"
          title="Full Action Plan"
          iconColor={theme.colors.primary}
          defaultOpen={false}
        >
          <View style={styles.planSection}>
            <View style={styles.planSectionHeader}>
              <Ionicons name="today-outline" size={15} color={theme.colors.primary} />
              <Text style={[styles.planSectionTitle, { color: theme.colors.primary }]}>Do Today</Text>
            </View>
            <NumberedList items={actionPlan.doToday} />
          </View>
          <View style={styles.planSection}>
            <View style={styles.planSectionHeader}>
              <Ionicons name="calendar-outline" size={15} color={theme.colors.info} />
              <Text style={[styles.planSectionTitle, { color: theme.colors.info }]}>Next 3 Days</Text>
            </View>
            <NumberedList items={actionPlan.nextThreeDays} />
          </View>
          <View style={styles.planSection}>
            <View style={styles.planSectionHeader}>
              <Ionicons name="close-circle-outline" size={15} color={theme.colors.warning} />
              <Text style={[styles.planSectionTitle, { color: theme.colors.warning }]}>Avoid</Text>
            </View>
            <NumberedList items={actionPlan.avoid} />
          </View>
          <View style={styles.rescanBox}>
            <Ionicons name="repeat-outline" size={16} color={theme.colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rescanTitle}>When to Rescan</Text>
              <Text style={styles.rescanText}>{actionPlan.rescan}</Text>
            </View>
          </View>
        </CollapsibleSection>

        {/* ── Collapsible: Disease Info ── */}
        {!isHealthy && (
          <CollapsibleSection
            icon="medkit-outline"
            title="Disease Info"
            iconColor={theme.colors.danger}
            defaultOpen={false}
          >
            {symptoms.length > 0 && (
              <View style={styles.planSection}>
                <View style={styles.planSectionHeader}>
                  <Ionicons name="eye-outline" size={15} color={theme.colors.warning} />
                  <Text style={[styles.planSectionTitle, { color: theme.colors.warning }]}>Symptoms</Text>
                </View>
                {symptoms.map((s, i) => (
                  <View key={i} style={styles.symptomRow}>
                    <View style={styles.symptomDot} />
                    <Text style={styles.symptomText}>{s}</Text>
                  </View>
                ))}
              </View>
            )}
            <ProgressionRiskCard
              level={progressionRisk.level}
              description={progressionRisk.description}
              stages={progressionRisk.stages}
            />
            <RecoveryTimeline
              minDays={recoveryTimeline.minDays}
              maxDays={recoveryTimeline.maxDays}
              milestones={recoveryTimeline.milestones}
              category={diseaseCategory}
            />
          </CollapsibleSection>
        )}

        {/* ── Collapsible: Prevention Tips ── */}
        {prevention.length > 0 && (
          <CollapsibleSection
            icon="shield-checkmark-outline"
            title="Prevention Tips"
            iconColor={theme.colors.success}
            defaultOpen={false}
          >
            <NumberedList items={prevention} />
          </CollapsibleSection>
        )}


        {/* ── Action Toolbar ── */}
        <View style={styles.actionToolbar}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleSetReminder} activeOpacity={0.8} disabled={isReminderSaving}>
            <View style={[styles.actionBtnIcon, { backgroundColor: theme.colors.primaryGlow }]}>
              <Ionicons name="alarm-outline" size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionBtnLabel}>{isReminderSaving ? 'Saving...' : 'Remind Me'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionBtn, isTreatmentDone && styles.actionBtnDone]} onPress={handleMarkTreatmentDone} activeOpacity={0.8} disabled={isTreatmentDone}>
            <View style={[styles.actionBtnIcon, { backgroundColor: theme.colors.successSoft }]}>
              <Ionicons name="checkmark-done-outline" size={20} color={theme.colors.success} />
            </View>
            <Text style={styles.actionBtnLabel}>{isTreatmentDone ? '✓ Done' : 'Mark Done'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleAskAssistant} activeOpacity={0.8}>
            <View style={[styles.actionBtnIcon, { backgroundColor: theme.colors.infoSoft }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme.colors.info} />
            </View>
            <Text style={styles.actionBtnLabel}>Ask AI</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={() => { setShareText(defaultShareBody); setShareVisible(true); }} activeOpacity={0.8}>
            <View style={[styles.actionBtnIcon, { backgroundColor: `${theme.colors.info}15` }]}>
              <Ionicons name="share-social-outline" size={20} color={theme.colors.info} />
            </View>
            <Text style={styles.actionBtnLabel}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* ── Scan Again + Follow-up row ── */}
        <TouchableOpacity
          onPress={() => navigation.navigate(ROOT_ROUTES.MAIN, { screen: MAIN_ROUTES.SCAN })}
          activeOpacity={0.85}
          style={styles.scanAgainOuter}
        >
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.primaryDark]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.scanAgainGradient}
          >
            <Ionicons name="scan" size={20} color={theme.colors.background} />
            <Text style={styles.scanAgainText}>Scan Another Crop</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity style={styles.followUpBtn} onPress={handleFollowUpScan} activeOpacity={0.82}>
          <Ionicons name="scan-outline" size={15} color={theme.colors.primary} />
          <Text style={styles.followUpText}>Follow-up Scan (same plant)</Text>
        </TouchableOpacity>

        {/* ── Agronomist Disclaimer ── */}
        <View style={styles.disclaimerBox}>
          <Ionicons name="shield-checkmark-outline" size={15} color={theme.colors.textSoft} />
          <Text style={styles.disclaimerText}>
            AgroMind is an AI-powered screening tool. Results are indicative and may not be 100% accurate. Always verify diagnosis and treatment with a certified agronomist, local agricultural extension officer, or licensed crop consultant before applying any chemical treatment.
          </Text>
        </View>

      </ScrollView>

      {/* ── Share Modal ── */}
      <Modal visible={shareVisible} transparent animationType="slide" onRequestClose={() => setShareVisible(false)}>
        <View style={styles.shareBackdrop}>
          <View style={styles.shareSheet}>
            <View style={styles.shareSheetHeader}>
              <Text style={styles.shareSheetTitle}>Share to Community</Text>
              <TouchableOpacity style={styles.shareSheetClose} onPress={() => setShareVisible(false)}>
                <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.shareTag}>
              <Ionicons name={isHealthy ? 'checkmark-circle' : 'alert-circle'} size={14} color={isHealthy ? theme.colors.success : theme.colors.danger} />
              <Text style={styles.shareTagText}>{diseaseName}</Text>
              <View style={styles.shareTagDivider} />
              <Text style={styles.shareTagConfidence}>{confidence}</Text>
            </View>
            <TextInput value={shareText} onChangeText={setShareText} multiline style={styles.shareInput} placeholderTextColor={theme.colors.textSoft} placeholder="Add a message to your community..." textAlignVertical="top" />
            {imageUri && (
              <View style={styles.shareImageNote}>
                <Ionicons name="image-outline" size={13} color={theme.colors.textMuted} />
                <Text style={styles.shareImageNoteText}>Leaf image will be included</Text>
              </View>
            )}
            <TouchableOpacity style={styles.shareSubmitButton} onPress={handleShareToCommunity} disabled={isSharing} activeOpacity={0.85}>
              <LinearGradient colors={[theme.colors.primary, theme.colors.primaryDark]} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
              {isSharing ? <ActivityIndicator size="small" color={theme.colors.background} /> : <Ionicons name="paper-plane" size={16} color={theme.colors.background} />}
              <Text style={styles.shareSubmitText}>{isSharing ? 'Posting...' : 'Post to Community'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    marginBottom: theme.spacing.md,
  },

  // ── Warning ──
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: `${theme.colors.warning}15`,
    borderWidth: 1,
    borderColor: theme.colors.warning,
  },
  warningText: {
    flex: 1,
    color: theme.colors.warning,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
    lineHeight: 16,
  },
  warningRetakeBtn: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.warning,
  },
  warningRetakeText: {
    color: theme.colors.background,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.black,
  },

  // ── Hero Card ──
  heroCard: {
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
    ...theme.shadows.md,
  },
  heroImage: {
    width: '100%',
    height: 220,
  },
  heroImageEmpty: {
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceSoft,
  },
  confidenceOverlay: {
    position: 'absolute',
    top: theme.spacing.md,
    right: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(0,0,0,0.70)',
    borderWidth: 2,
  },
  confidenceOverlayValue: {
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
  },
  confidenceOverlayLabel: {
    color: theme.colors.textMuted,
    fontSize: 9,
    fontWeight: theme.typography.weight.bold,
    marginTop: -2,
  },
  heroBody: {
    padding: theme.spacing.lg,
  },
  heroBodyTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  heroEyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wider,
  },
  heroDiseaseName: {
    marginTop: 2,
    color: theme.colors.text,
    fontSize: theme.typography.size.xl,
    fontWeight: theme.typography.weight.black,
    lineHeight: theme.typography.lineHeight.lg,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 5,
    borderRadius: theme.radius.round,
    borderWidth: 1,
  },
  pillDot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontSize: theme.typography.size.xs, fontWeight: theme.typography.weight.bold },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 5,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.infoSoft,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  sourceText: {
    color: theme.colors.info,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
  },
  heroDescription: {
    marginTop: theme.spacing.sm,
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },

  // ── Act Now Banner ──
  actNowBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primaryGlow,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
  },
  actNowBannerUrgent: {
    backgroundColor: theme.colors.dangerSoft,
    borderColor: theme.colors.danger,
  },
  actNowIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    flexShrink: 0,
  },
  actNowLabel: {
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  actNowText: {
    marginTop: 2,
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
    lineHeight: theme.typography.lineHeight.sm,
  },

  // ── Collapsible ──
  collapsible: {
    marginTop: theme.spacing.md,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    overflow: 'hidden',
  },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
  },
  collapsibleIconBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    flexShrink: 0,
  },
  collapsibleTitle: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.black,
  },
  collapsibleBadge: {
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    paddingHorizontal: 6,
  },
  collapsibleBadgeText: {
    color: theme.colors.background,
    fontSize: 10,
    fontWeight: theme.typography.weight.heavy,
  },
  collapsibleBody: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderTopWidth: 1,
    borderColor: theme.colors.borderSubtle,
    paddingTop: theme.spacing.md,
  },

  // ── Plan sections ──
  planSection: {
    marginBottom: theme.spacing.md,
  },
  planSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  planSectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.black,
  },
  numberedList: { gap: theme.spacing.sm },
  numberedRow: { flexDirection: 'row', alignItems: 'flex-start' },
  numberCircle: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: theme.colors.surfaceSoft,
    marginRight: theme.spacing.sm,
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
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },
  rescanBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primaryGlow,
    borderWidth: 1,
    borderColor: theme.colors.primaryDark,
    marginTop: theme.spacing.xs,
  },
  rescanTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.black,
  },
  rescanText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    lineHeight: 15,
  },
  symptomRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  symptomDot: { width: 6, height: 6, marginTop: 6, marginRight: theme.spacing.sm, borderRadius: 3, backgroundColor: theme.colors.warning },
  symptomText: { flex: 1, color: theme.colors.textSecondary, fontSize: theme.typography.size.sm, lineHeight: theme.typography.lineHeight.sm },

  // ── Action Toolbar ──
  actionToolbar: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xl,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadows.sm,
  },
  actionBtnDone: {
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.successSoft,
  },
  actionBtnIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    marginBottom: 5,
  },
  actionBtnLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
    textAlign: 'center',
  },

  // ── Scan again ──
  scanAgainOuter: {
    marginTop: theme.spacing.lg,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    ...theme.shadows.glow,
  },
  scanAgainGradient: {
    height: theme.layout.buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  scanAgainText: {
    color: theme.colors.background,
    fontSize: theme.typography.size.base,
    fontWeight: theme.typography.weight.heavy,
    letterSpacing: theme.typography.letterSpacing.wide,
  },
  followUpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  followUpText: {
    color: theme.colors.primary,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
  },

  // ── Share Modal ──
  shareBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: theme.colors.overlay },
  shareSheet: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    backgroundColor: theme.colors.backgroundElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  shareSheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.lg },
  shareSheetTitle: { color: theme.colors.text, fontSize: theme.typography.size.xl, fontWeight: theme.typography.weight.black },
  shareSheetClose: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: theme.colors.surface },
  shareTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: theme.spacing.md,
  },
  shareTagText: { color: theme.colors.text, fontSize: theme.typography.size.sm, fontWeight: theme.typography.weight.black },
  shareTagDivider: { width: 1, height: 12, backgroundColor: theme.colors.border },
  shareTagConfidence: { color: theme.colors.textMuted, fontSize: theme.typography.size.xs, fontWeight: theme.typography.weight.semibold },
  shareInput: {
    minHeight: 110,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    lineHeight: theme.typography.lineHeight.md,
  },
  shareImageNote: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.sm },
  shareImageNoteText: { color: theme.colors.textMuted, fontSize: theme.typography.size.xs, fontWeight: theme.typography.weight.semibold },
  shareSubmitButton: {
    marginTop: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    height: theme.layout.buttonHeight,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    ...theme.shadows.glow,
  },
  shareSubmitText: {
    color: theme.colors.background,
    fontSize: theme.typography.size.base,
    fontWeight: theme.typography.weight.heavy,
    letterSpacing: theme.typography.letterSpacing.wide,
  },

  // ── Field Note ──
  fieldNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderLeftWidth: 3,
  },
  fieldNoteTitle: {
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.heavy,
    textTransform: 'uppercase',
    letterSpacing: theme.typography.letterSpacing.wide,
    marginBottom: 3,
  },
  fieldNoteText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.sm,
  },

  // ── Agronomist Disclaimer ──
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xl,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    opacity: 0.75,
  },
  disclaimerText: {
    flex: 1,
    color: theme.colors.textSoft,
    fontSize: 11,
    lineHeight: 16,
  },
});

