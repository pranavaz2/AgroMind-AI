/**
 * AgroMind — Disease Insights Service
 * ─────────────────────────────────────
 * Local knowledge base that derives rich disease intelligence
 * from the analysis object returned by the server.
 *
 * No backend changes required — all data is derived from:
 *   - disease category (fungal / bacterial / viral / unknown)
 *   - severity string (Mild / Moderate / High / Critical / None)
 *   - confidence (0.0 – 1.0)
 *   - cropName string
 *   - isHealthy boolean
 */

// ── Progression Risk ─────────────────────────────────────────────────

const PROGRESSION_DATA = {
  fungal: {
    Mild: {
      level: 'Low',
      description: 'Fungal infection is in early stages. Spread is limited to a few leaves.',
      stages: [
        { label: 'Early spots', detail: 'Small lesions appear on lower/older leaves.' },
        { label: 'Spread to canopy', detail: 'Without treatment, spores spread to neighbouring leaves within 7–10 days.' },
        { label: 'Defoliation', detail: 'Severe infection causes leaf drop, reducing photosynthesis by up to 40%.' },
        { label: 'Yield loss', detail: 'Untreated fungal disease can reduce yield by 20–60% in a single season.' },
      ],
    },
    Moderate: {
      level: 'Medium',
      description: 'Fungal infection has spread across multiple leaves. Immediate action recommended.',
      stages: [
        { label: 'Active spread', detail: 'Spores are actively moving to nearby plants via wind and water splash.' },
        { label: 'Crown/stem infection', detail: 'Disease may move to the stem, threatening the whole plant.' },
        { label: 'Canopy loss', detail: 'Significant defoliation reduces the plant\'s ability to fruit properly.' },
        { label: 'Field outbreak', detail: 'Without treatment, the entire field may be infected within 2–3 weeks.' },
      ],
    },
    High: {
      level: 'High',
      description: 'Severe fungal outbreak detected. Crop loss is likely without urgent intervention.',
      stages: [
        { label: 'Field-wide infection', detail: 'Spores are established throughout the canopy and surrounding soil.' },
        { label: 'Secondary infections', detail: 'Weakened plants invite bacterial and viral co-infections.' },
        { label: 'Total yield loss', detail: 'Severe cases can result in complete crop failure for the season.' },
        { label: 'Soil contamination', detail: 'Fungal spores persist in soil, affecting next-season planting.' },
      ],
    },
  },
  bacterial: {
    Mild: {
      level: 'Low',
      description: 'Early bacterial infection. Localised to a few leaves — containable with prompt action.',
      stages: [
        { label: 'Leaf spotting', detail: 'Water-soaked spots appear, often with a yellow halo.' },
        { label: 'Lesion expansion', detail: 'Spots enlarge and merge as bacteria multiply in warm, wet conditions.' },
        { label: 'Stem cankers', detail: 'Bacteria may enter wounds and form cankers on stems.' },
        { label: 'Wilting', detail: 'Systemic infection causes whole-plant wilting and eventual death.' },
      ],
    },
    Moderate: {
      level: 'Medium',
      description: 'Bacterial infection is spreading. Water and insects are active vectors.',
      stages: [
        { label: 'Rapid spread', detail: 'Bacteria spread 3x faster in rain and humid conditions.' },
        { label: 'Vascular invasion', detail: 'Bacteria enter the water-conducting system, causing wilting.' },
        { label: 'Fruit infection', detail: 'Infected plants produce unmarketable fruit with bacterial rots.' },
        { label: 'Crop failure', detail: 'Untreated bacterial wilt can kill 80% of susceptible plants.' },
      ],
    },
    High: {
      level: 'High',
      description: 'Critical bacterial infection. Spread to neighbouring farms is a real risk.',
      stages: [
        { label: 'Systemic infection', detail: 'Bacteria present in the vascular system of most plants.' },
        { label: 'Cross-contamination', detail: 'Tools, workers, and water are spreading the pathogen.' },
        { label: 'Total crop loss', detail: 'Heavily infected fields may need to be destroyed to prevent spread.' },
        { label: 'Soil reservoir', detail: 'Bacterial pathogens survive in soil and crop debris for years.' },
      ],
    },
  },
  viral: {
    Mild: {
      level: 'Medium',
      description: 'Viral symptoms detected. Viruses cannot be cured — vector control is critical.',
      stages: [
        { label: 'Initial symptoms', detail: 'Mosaic patterns, leaf curl, or stunting appear on new growth.' },
        { label: 'Vector spread', detail: 'Aphids, whiteflies, or thrips carry the virus to nearby plants.' },
        { label: 'Systemic infection', detail: 'The entire plant becomes infected — no targeted treatment exists.' },
        { label: 'Field epidemic', detail: 'A single infected plant can infect dozens more via insect vectors.' },
      ],
    },
    Moderate: {
      level: 'High',
      description: 'Moderate viral infection. Remove affected plants immediately to protect the field.',
      stages: [
        { label: 'Rapid vector activity', detail: 'Insect vectors are actively spreading virus across the field.' },
        { label: 'Yield collapse', detail: 'Infected fruit are stunted, distorted, and unsaleable.' },
        { label: 'Secondary hosts', detail: 'Weeds nearby may be reservoir hosts — removal is critical.' },
        { label: 'Season loss', detail: 'Viral infections usually result in total loss for that planting cycle.' },
      ],
    },
    High: {
      level: 'High',
      description: 'Severe viral outbreak. Containment of insect vectors is the only effective intervention.',
      stages: [
        { label: 'Epidemic spread', detail: 'High insect pressure means new plants will be infected within days.' },
        { label: 'Total field loss', detail: 'Remove and destroy all infected plants to protect neighbouring farms.' },
        { label: 'Replant with resistance', detail: 'Use certified virus-resistant varieties in next planting cycle.' },
        { label: 'Long-term monitoring', detail: 'Scout for vector insects and symptoms for next 2–3 seasons.' },
      ],
    },
  },
  unknown: {
    Mild: {
      level: 'Low',
      description: 'Unclassified disease detected. Scout nearby plants for similar symptoms.',
      stages: [
        { label: 'Symptom monitoring', detail: 'Check 10 nearby plants for the same symptoms over the next 3 days.' },
        { label: 'Confirm diagnosis', detail: 'Take a clearer close-up photo or consult a local agronomist.' },
        { label: 'Spread assessment', detail: 'Determine whether symptoms are spreading to new leaves or plants.' },
        { label: 'Seek expert advice', detail: 'Contact your local agricultural extension office for lab testing.' },
      ],
    },
    Moderate: { level: 'Medium', description: 'Unclassified moderate-severity disease. Seek expert diagnosis.', stages: [] },
    High: { level: 'High', description: 'Severe unclassified disease. Isolate affected plants and seek immediate expert help.', stages: [] },
  },
};

export function getProgressionRisk(category = 'unknown', severity = 'Moderate') {
  const catData = PROGRESSION_DATA[category] || PROGRESSION_DATA.unknown;
  return catData[severity] || catData.Moderate || catData.Mild || {
    level: 'Medium',
    description: 'Disease progression risk assessed as moderate.',
    stages: [],
  };
}

// ── Organic & Chemical Treatments ────────────────────────────────────

const ORGANIC_TREATMENTS = {
  fungal: {
    steps: [
      'Mix 1 tsp baking soda + 1 tsp liquid soap in 1 L water. Spray on affected leaves every 3 days.',
      'Apply neem oil solution (5 ml per litre of water) in the early morning or evening.',
      'Remove and destroy heavily infected leaves — do not compost them.',
      'Spray diluted milk (1:9 milk to water) on foliage weekly as a preventive measure.',
      'Improve airflow between plants by pruning dense foliage.',
    ],
    method: 'Foliar spray in early morning or evening. Repeat every 5–7 days.',
    precaution: 'Test on a small area first. Avoid spraying in direct sunlight to prevent leaf burn.',
  },
  bacterial: {
    steps: [
      'Remove infected leaves and branches with sterilised scissors. Dip in 10% bleach between cuts.',
      'Apply copper-based organic spray (copper sulphate + lime, Bordeaux mixture) to affected areas.',
      'Avoid overhead irrigation — use drip or furrow irrigation to keep foliage dry.',
      'Mulch the base of plants to prevent soil splash back onto leaves.',
      'Apply compost tea to strengthen plant immunity.',
    ],
    method: 'Spray Bordeaux mixture on leaves and stems. Reapply after rain.',
    precaution: 'Wear gloves when handling infected plants. Disinfect all tools after use.',
  },
  viral: {
    steps: [
      'Remove and destroy severely infected plants immediately to prevent virus spread.',
      'Control insect vectors: spray neem oil or insecticidal soap to manage aphids and whiteflies.',
      'Install yellow sticky traps around the field to monitor and catch flying insects.',
      'Avoid planting near weeds — clear a 2–3 metre boundary around the crop.',
      'Use reflective mulch to repel aphids and whiteflies from the crop canopy.',
    ],
    method: 'Focus on vector control. No direct treatment for the virus itself is available.',
    precaution: 'Viruses have no cure. Remove infected plants promptly to protect healthy ones.',
  },
  unknown: {
    steps: [
      'Isolate affected plants from healthy ones where possible.',
      'Apply neem oil spray as a broad-spectrum organic measure.',
      'Improve drainage and reduce leaf wetness.',
      'Monitor daily and take a close-up photo to help with accurate diagnosis.',
    ],
    method: 'General supportive care until diagnosis is confirmed.',
    precaution: 'Avoid applying any treatment until disease type is confirmed to prevent worsening.',
  },
};

const CHEMICAL_TREATMENTS = {
  fungal: {
    steps: [
      'Apply a registered fungicide (mancozeb, chlorothalonil, or azoxystrobin) as per label.',
      'Begin treatment at first sign of disease — do not wait for severe infection.',
      'Rotate between different fungicide groups to prevent resistance.',
      'Ensure complete coverage of upper and lower leaf surfaces.',
      'Stop application at least 7–14 days before harvest (check product label).',
    ],
    method: 'Foliar spray at 7–10 day intervals during active infection. Reduce to 14 days in dry conditions.',
    precaution: '⚠️ Wear full PPE (gloves, mask, goggles). Follow label rates exactly. Never apply near water sources.',
  },
  bacterial: {
    steps: [
      'Apply copper-based bactericide (copper hydroxide or copper oxychloride) per label instructions.',
      'Combine with mancozeb for improved disease control (if permitted in your region).',
      'Apply immediately after pruning infected material to protect wounds.',
      'Avoid application in high temperatures (>30°C) or strong wind conditions.',
      'Do not apply within the pre-harvest interval stated on the product label.',
    ],
    method: 'Spray at first symptom appearance and repeat every 7–14 days during wet weather.',
    precaution: '⚠️ Copper accumulates in soil — minimise usage. Consult a local agronomist before applying.',
  },
  viral: {
    steps: [
      'Apply a registered insecticide (imidacloprid, thiamethoxam) to control aphid/whitefly vectors.',
      'Use systemic insecticides for longer residual protection against sucking insects.',
      'Apply at 7-day intervals during peak vector season.',
      'Combine with mineral oil spray to reduce virus transmission efficiency.',
      'Record all chemical applications in your farm diary for compliance.',
    ],
    method: 'Target insect vectors, not the virus itself. Spray at first sign of vector pressure.',
    precaution: '⚠️ Observe pollinator safety — avoid applying when crops are in flower. Read the label carefully.',
  },
  unknown: {
    steps: [
      'Do not apply chemical treatments until disease type is confirmed.',
      'Contact your local agricultural extension service for a soil/leaf sample test.',
      'If urgency requires action, a broad-spectrum copper fungicide-bactericide may be used as a precaution.',
    ],
    method: 'Await confirmed diagnosis before committing to a chemical programme.',
    precaution: '⚠️ Incorrect chemical application can worsen the condition and create resistance. Confirm first.',
  },
};

export function getOrganicTreatments(category = 'unknown') {
  return ORGANIC_TREATMENTS[category] || ORGANIC_TREATMENTS.unknown;
}

export function getChemicalTreatments(category = 'unknown') {
  return CHEMICAL_TREATMENTS[category] || CHEMICAL_TREATMENTS.unknown;
}

// ── Recovery Timeline ─────────────────────────────────────────────────

const RECOVERY_TIMELINES = {
  fungal: {
    Mild:     { minDays: 7,  maxDays: 14, milestones: [
      { day: 1,  label: 'Treatment start',  icon: 'medkit-outline',          detail: 'Apply first treatment and remove infected leaves.' },
      { day: 4,  label: 'Spread halted',    icon: 'shield-checkmark-outline', detail: 'New lesion formation should slow significantly.' },
      { day: 10, label: 'Recovery visible', icon: 'leaf-outline',             detail: 'New healthy growth emerges. Existing lesions dry out.' },
      { day: 14, label: 'Full recovery',    icon: 'checkmark-circle-outline', detail: 'Plant returns to normal growth rhythm.' },
    ]},
    Moderate: { minDays: 14, maxDays: 28, milestones: [
      { day: 1,  label: 'Treatment start',   icon: 'medkit-outline',          detail: 'Begin fungicide programme and sanitation.' },
      { day: 7,  label: 'Spread controlled', icon: 'shield-checkmark-outline', detail: 'Disease spread should be contained to current area.' },
      { day: 18, label: 'Regrowth',          icon: 'leaf-outline',             detail: 'Healthy new leaves emerge above the infection zone.' },
      { day: 28, label: 'Recovery complete', icon: 'checkmark-circle-outline', detail: 'Plant is functionally recovered. Continue monitoring.' },
    ]},
    High:     { minDays: 28, maxDays: 60, milestones: [
      { day: 1,  label: 'Emergency action',  icon: 'medkit-outline',          detail: 'Intensive pruning, fungicide, and isolation required.' },
      { day: 14, label: 'Stabilisation',     icon: 'shield-checkmark-outline', detail: 'Active spread halted. Plant begins stabilising.' },
      { day: 35, label: 'Slow recovery',     icon: 'leaf-outline',             detail: 'New growth visible. Continued treatment required.' },
      { day: 60, label: 'Assessment',        icon: 'checkmark-circle-outline', detail: 'Evaluate plant viability. Removal may be needed.' },
    ]},
  },
  bacterial: {
    Mild:     { minDays: 10, maxDays: 21, milestones: [
      { day: 1,  label: 'Sanitation',        icon: 'medkit-outline',          detail: 'Remove infected tissue and sterilise tools.' },
      { day: 5,  label: 'Spread stopped',    icon: 'shield-checkmark-outline', detail: 'No new lesions appearing on previously healthy leaves.' },
      { day: 14, label: 'Healing',           icon: 'leaf-outline',             detail: 'Wounds callus and new healthy leaves emerge.' },
      { day: 21, label: 'Recovery',          icon: 'checkmark-circle-outline', detail: 'Plant shows full vigour. Monitor for recurrence.' },
    ]},
    Moderate: { minDays: 21, maxDays: 45, milestones: [
      { day: 1,  label: 'Treatment start',   icon: 'medkit-outline',          detail: 'Apply bactericide and remove all visibly infected parts.' },
      { day: 10, label: 'Containment',       icon: 'shield-checkmark-outline', detail: 'Bacterial spread contained. New infections rare.' },
      { day: 25, label: 'Healing phase',     icon: 'leaf-outline',             detail: 'Plant producing healthy new growth above infection.' },
      { day: 45, label: 'Recovery',          icon: 'checkmark-circle-outline', detail: 'Full recovery achieved with continued observation.' },
    ]},
    High:     { minDays: 45, maxDays: 90, milestones: [
      { day: 1,  label: 'Critical action',   icon: 'medkit-outline',          detail: 'Aggressive removal of infected plants. Copper treatment.' },
      { day: 21, label: 'Stabilisation',     icon: 'shield-checkmark-outline', detail: 'Spread to new plants has stopped.' },
      { day: 50, label: 'Partial recovery',  icon: 'leaf-outline',             detail: 'Surviving plants show signs of recovery.' },
      { day: 90, label: 'Assessment',        icon: 'checkmark-circle-outline', detail: 'Field-level assessment of crop viability.' },
    ]},
  },
  viral: {
    Mild:     { minDays: 0, maxDays: 0, milestones: [
      { day: 0,  label: 'No cure available', icon: 'alert-circle-outline',    detail: 'Viruses cannot be cured. Focus on vector control and prevention.' },
      { day: 7,  label: 'Vector control',    icon: 'shield-checkmark-outline', detail: 'Reduce insect vector populations to slow spread.' },
      { day: 21, label: 'Remove plants',     icon: 'trash-outline',            detail: 'Severely infected plants should be removed and destroyed.' },
      { day: 60, label: 'Next planting',     icon: 'leaf-outline',             detail: 'Replant with certified virus-resistant varieties.' },
    ]},
    Moderate: { minDays: 0, maxDays: 0, milestones: [
      { day: 0,  label: 'Act immediately',   icon: 'alert-circle-outline',    detail: 'Remove infected plants now to protect the rest of the field.' },
      { day: 7,  label: 'Field clean-up',    icon: 'trash-outline',            detail: 'Destroy removed plants. Do not compost.' },
      { day: 30, label: 'Vector suppression',icon: 'shield-checkmark-outline', detail: 'Continue intensive insect control for 30+ days.' },
      { day: 90, label: 'Replant',           icon: 'leaf-outline',             detail: 'Replant with resistant varieties after fallow period.' },
    ]},
    High: { minDays: 0, maxDays: 0, milestones: [
      { day: 0,  label: 'Emergency',         icon: 'alert-circle-outline',    detail: 'Notify local agricultural authority. Isolate the field.' },
      { day: 7,  label: 'Mass removal',      icon: 'trash-outline',            detail: 'Remove and destroy all visibly infected plants.' },
      { day: 60, label: 'Fallow period',     icon: 'shield-checkmark-outline', detail: 'Keep field fallow to starve virus reservoirs.' },
      { day: 120,label: 'New season',        icon: 'leaf-outline',             detail: 'Replant only with certified resistant planting material.' },
    ]},
  },
  unknown: {
    Mild: { minDays: 7, maxDays: 21, milestones: [
      { day: 1,  label: 'Diagnosis',         icon: 'search-outline',           detail: 'Confirm disease type before treatment.' },
      { day: 7,  label: 'Treatment start',   icon: 'medkit-outline',           detail: 'Begin treatment once confirmed.' },
      { day: 14, label: 'Monitoring',        icon: 'eye-outline',              detail: 'Track response and adjust treatment if needed.' },
      { day: 21, label: 'Review',            icon: 'checkmark-circle-outline', detail: 'Assess outcome and plan next steps.' },
    ]},
    Moderate: { minDays: 14, maxDays: 35, milestones: [] },
    High:     { minDays: 30, maxDays: 60, milestones: [] },
  },
};

export function getRecoveryTimeline(category = 'unknown', severity = 'Moderate') {
  const catData = RECOVERY_TIMELINES[category] || RECOVERY_TIMELINES.unknown;
  return catData[severity] || catData.Moderate || catData.Mild || {
    minDays: 14,
    maxDays: 30,
    milestones: [],
  };
}

// ── Smart Alerts ──────────────────────────────────────────────────────

/**
 * @returns {{ priority: 'info'|'warning'|'critical', title: string, message: string, icon: string }[]}
 */
export function getSmartAlerts({ diseaseName = '', category = 'unknown', severity = 'Moderate', confidence = 0.8, isHealthy = false }) {
  if (isHealthy) {
    return [{
      priority: 'info',
      title: 'Crop looks healthy!',
      message: 'No disease signs detected. Continue routine monitoring and maintain good crop hygiene.',
      icon: 'checkmark-circle-outline',
    }];
  }

  const alerts = [];
  const confidencePercent = confidence <= 1 ? confidence * 100 : confidence;

  // Low confidence alert
  if (confidencePercent < 65) {
    alerts.push({
      priority: 'warning',
      title: 'Low confidence prediction',
      message: `The AI is only ${Math.round(confidencePercent)}% confident. Retake the photo in better light or consult a local agronomist before treatment.`,
      icon: 'help-circle-outline',
    });
  }

  // Severity-based alerts
  if (severity === 'High' || severity === 'Critical') {
    alerts.push({
      priority: 'critical',
      title: 'Urgent action required',
      message: `${diseaseName || 'This disease'} at ${severity.toLowerCase()} severity can cause significant yield loss. Begin treatment immediately.`,
      icon: 'alert-circle-outline',
    });
  } else if (severity === 'Moderate') {
    alerts.push({
      priority: 'warning',
      title: 'Treatment recommended soon',
      message: `Moderate ${category} infection detected. Treat within 3–5 days to prevent escalation.`,
      icon: 'warning-outline',
    });
  }

  // Category-specific alerts
  if (category === 'viral') {
    alerts.push({
      priority: 'critical',
      title: 'No chemical cure available',
      message: 'Viral diseases cannot be cured with pesticides. Focus on removing infected plants and controlling insect vectors immediately.',
      icon: 'bug-outline',
    });
  }

  if (category === 'bacterial') {
    alerts.push({
      priority: 'warning',
      title: 'Avoid wet conditions',
      message: 'Bacterial infections spread rapidly in rain and humidity. Avoid overhead irrigation and working in wet crops.',
      icon: 'water-outline',
    });
  }

  if (category === 'fungal') {
    alerts.push({
      priority: 'info',
      title: 'Check nearby plants',
      message: 'Fungal spores spread via wind. Scout 10–15 nearby plants for early symptoms within the next 24 hours.',
      icon: 'search-outline',
    });
  }

  // Always add safety note for diseased plants
  alerts.push({
    priority: 'info',
    title: 'AI screening tool',
    message: 'This result is a screening aid. Confirm with a local agronomist or extension officer before applying chemical treatments.',
    icon: 'information-circle-outline',
  });

  return alerts;
}
