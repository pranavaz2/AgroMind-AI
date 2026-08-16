import AsyncStorage from '@react-native-async-storage/async-storage';

const TRACKING_KEY = 'AGROMIND_TREATMENT_TRACKING_V1';

async function readItems() {
  try {
    const raw = await AsyncStorage.getItem(TRACKING_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function writeItems(items) {
  await AsyncStorage.setItem(TRACKING_KEY, JSON.stringify(items));
}

function getTrackingId(scanData = {}, fallback = '') {
  return scanData?.scan?.id
    || scanData?.analysis?.predictionTimestamp
    || scanData?.analysis?.diseaseName
    || fallback
    || `scan-${Date.now()}`;
}

export async function upsertTreatmentPlan({ scanData, imageUri, actionPlan }) {
  const items = await readItems();
  const id = getTrackingId(scanData, imageUri);
  const existing = items.find((item) => item.id === id);
  const analysis = scanData?.analysis || {};
  const scan = scanData?.scan || {};
  const next = {
    ...(existing || {}),
    id,
    scanId: scan?.id || null,
    imageUri: imageUri || existing?.imageUri || null,
    diseaseName: analysis.displayName || analysis.diseaseName || scan.cropName || 'Crop issue',
    cropName: analysis.cropName || scan.cropName || 'Crop',
    severity: analysis.severity || 'Unknown',
    confidence: analysis.confidence ?? scan.confidence ?? null,
    actionPlan,
    status: existing?.status || 'PENDING',
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: existing?.completedAt || null,
    followUpScanAt: existing?.followUpScanAt || null,
  };

  await writeItems([next, ...items.filter((item) => item.id !== id)].slice(0, 30));
  return next;
}

export async function markTreatmentComplete(id) {
  const items = await readItems();
  const completedAt = new Date().toISOString();
  const next = items.map((item) => (
    item.id === id
      ? { ...item, status: 'COMPLETED', completedAt, updatedAt: completedAt }
      : item
  ));
  await writeItems(next);
  return next.find((item) => item.id === id) || null;
}

export async function markFollowUpScan(id) {
  const items = await readItems();
  const followUpScanAt = new Date().toISOString();
  const next = items.map((item) => (
    item.id === id
      ? { ...item, followUpScanAt, updatedAt: followUpScanAt }
      : item
  ));
  await writeItems(next);
  return next.find((item) => item.id === id) || null;
}

export async function getTreatmentItems() {
  return readItems();
}

export async function getPendingTreatmentItems() {
  const items = await readItems();
  return items.filter((item) => item.status !== 'COMPLETED').slice(0, 5);
}
