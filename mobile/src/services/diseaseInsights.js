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

import { theme } from '../constants/theme';

// ── Category Inference ───────────────────────────────────────────────


export function inferDiseaseCategory(diseaseName = '', category = '') {
  if (category && category !== 'unknown') return category.toLowerCase();
  const name = String(diseaseName).toLowerCase();
  
  if (name.includes('healthy')) return 'healthy';
  if (name.includes('bacterial') || name.includes('canker') || name.includes('greening')) return 'bacterial';
  if (name.includes('virus') || name.includes('mosaic') || name.includes('curl') || name.includes('yellow_leaf')) return 'viral';
  if (name.includes('mite') || name.includes('aphid') || name.includes('pest') || name.includes('insect')) return 'pest';
  if (name.includes('deficiency') || name.includes('chlorosis') || name.includes('scald')) return 'deficiency';
  if (
    name.includes('blight') ||
    name.includes('spot') ||
    name.includes('rust') ||
    name.includes('mildew') ||
    name.includes('rot') ||
    name.includes('scab') ||
    name.includes('mold') ||
    name.includes('fungal')
  ) return 'fungal';

  return 'fungal';
}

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
  deficiency: {
    Mild: {
      level: 'Low',
      description: 'Nutrient deficiency in early stage. Correctable with targeted fertilization.',
      stages: [
        { label: 'Leaf discolouration', detail: 'Light green or yellow patches appear between leaf veins.' },
        { label: 'Stunted growth', detail: 'Deficiency slows down shoot development and reduces canopy size.' },
        { label: 'Poor fruit set', detail: 'Severely deficient trees fail to blossom or drop flowers early.' },
        { label: 'Yield reduction', detail: 'Chronic deficiency leads to small, dry, or tasteless fruit.' },
      ],
    },
    Moderate: { level: 'Medium', description: 'Moderate nutrient deficiency. Apply micronutrients and organic fertilizer.', stages: [] },
    High: { level: 'High', description: 'Severe nutrient deficiency. Leaf necrosis and twig dieback possible.', stages: [] },
  },
  pest: {
    Mild: {
      level: 'Low',
      description: 'Minor pest infestation detected. Monitor closely to contain.',
      stages: [
        { label: 'Leaf speckling', detail: 'Tiny yellow spots appear from pest feeding.' },
        { label: 'Webbing/Canopy spread', detail: 'Pests multiply rapidly in hot, dry conditions, forming fine webs.' },
        { label: 'Leaf drop', detail: 'Heavy infestation causes leaves to dry up and drop.' },
        { label: 'Dieback', detail: 'Chronic pest pressure weakens twigs, causing dieback and fruit damage.' },
      ],
    },
    Moderate: { level: 'Medium', description: 'Moderate pest infestation. Spray organic pesticides like neem oil.', stages: [] },
    High: { level: 'High', description: 'Severe pest outbreak. Immediate miticide or insecticide treatment needed.', stages: [] },
  },
  environmental: {
    Mild: {
      level: 'Low',
      description: 'Early signs of water or heat stress. Correct watering schedule immediately.',
      stages: [
        { label: 'Leaf curling', detail: 'Leaves curl inward to conserve moisture.' },
        { label: 'Dry tips', detail: 'Edges and tips of leaves turn brown and crispy.' },
        { label: 'Defoliation', detail: 'Plant drops leaves to survive severe drought/heat.' },
        { label: 'Sunscald/Dieback', detail: 'Branches are exposed to direct sun, causing bark cracking.' },
      ],
    },
    Moderate: { level: 'Medium', description: 'Moderate heat/water stress. Apply mulch and increase irrigation frequency.', stages: [] },
    High: { level: 'High', description: 'Critical dehydration. Plant viability is threatened.', stages: [] },
  },
};

export function getProgressionRisk(category = 'unknown', severity = 'Moderate', diseaseName = '') {
  const cat = inferDiseaseCategory(diseaseName, category);
  const catData = PROGRESSION_DATA[cat] || PROGRESSION_DATA.unknown;
  return catData[severity] || catData.Moderate || catData.Mild || {
    level: 'Medium',
    description: 'Disease progression risk assessed as moderate.',
    stages: [],
  };
}

// ── Organic & Chemical Treatments ────────────────────────────────────

const DISEASE_SPECIFIC_ORGANIC = {
  healthy: {
    steps: [
      'No disease treatment required. Continue routine organic plant maintenance.',
      'Apply preventive compost tea or Panchagavya (30 ml/L) monthly to maintain robust leaf immunity.',
      'Maintain balanced irrigation and keep garden beds free of weed hosts.',
    ],
    method: 'Routine bio-stimulant foliar spray once a month.',
    precaution: 'Maintain weekly field walks to spot any early signs of pests or lesions.',
  },
  bacterial_spot: {
    steps: [
      'Spray copper octanoate or Bordeaux mixture (1% copper sulphate + lime) in early morning.',
      'Prune infected lower leaves using shears sterilized in 70% isopropyl alcohol between cuts.',
      'Apply garlic extract & neem oil solution (5 ml/L) as a natural antibacterial shield.',
      'Mulch 5–10 cm around plant bases to block soil-splashed bacterial spores.',
      'Switch to drip irrigation to keep foliage completely dry.',
    ],
    method: 'Foliar spray on leaves and stems every 5–7 days following rain or wet weather.',
    precaution: 'Do not handle healthy plants with wet hands or unsterilised garden tools.',
  },
  early_blight: {
    steps: [
      'Apply bio-fungicide containing Bacillus subtilis (Serenade) at 4–6 ml/L.',
      'Prune all bottom leaves up to 30 cm from ground level where target spots originate.',
      'Spray compost tea mixed with 1 tsp baking soda and liquid soap per litre of water.',
      'Mulch beds heavily with clean straw to block soilborne Alternaria fungal spores.',
      'Enforce 3-year crop rotation — do not plant tomatoes, potatoes, or eggplants in the same bed.',
    ],
    method: 'Foliar spray at 5–7 day intervals starting from lower leaf canopy.',
    precaution: 'Spray in early morning so foliage dries quickly in sunlight.',
  },
  late_blight: {
    steps: [
      'Apply copper hydroxide / Bordeaux mixture immediately — Late Blight can destroy plants in 48 hours.',
      'Prune and seal infected stems and black-spotted leaves in plastic bags (do not compost!).',
      'Spray bio-control agent Trichoderma viride or Bacillus amyloliquefaciens (5 g/L).',
      'Hill up potato tubers with soil to protect buried tubers from spores washed down by rain.',
      'Maximize row spacing to provide maximum air ventilation across the field.',
    ],
    method: 'Immediate foliar spray upon first water-soaked spot. Reapply every 3–5 days in wet weather.',
    precaution: 'Act immediately; Phytophthora spores travel long distances on wind currents.',
  },
  powdery_mildew: {
    steps: [
      'Mix 1 tbsp potassium bicarbonate (or baking soda) + 1 tsp horticultural oil in 4 L water. Spray weekly.',
      'Apply cold-pressed Neem oil (5 ml/L) or Wettable Sulphur (3 g/L) at first white powdery film.',
      'Spray 1:9 cow milk to water ratio on foliage in full sunlight (milk proteins act as natural antiseptic).',
      'Prune overlapping branches to increase direct sunlight exposure and airflow.',
    ],
    method: 'Spray foliage thoroughly every 5–7 days.',
    precaution: 'Do not apply sulphur when temperature exceeds 32°C to prevent leaf scorch.',
  },
  leaf_mold: {
    steps: [
      'Apply bio-fungicide Bacillus subtilis or Trichoderma harzianum (5 g/L) on undersides of leaves.',
      'Increase greenhouse ventilation; keep relative humidity strictly below 85%.',
      'Prune lower pale yellow leaves to eliminate dense humidity traps.',
      'Spray copper soap solution every 7 days during warm, humid conditions.',
    ],
    method: 'Spray leaf undersides where olive-green velvety mold grows.',
    precaution: 'Avoid watering late in the evening to keep night leaves dry.',
  },
  virus: {
    steps: [
      'Install yellow sticky traps (10–15 per acre) to catch flying whitefly and aphid vectors.',
      'Spray neem seed kernel extract (NSKE 5%) or insecticidal potassium soap (10 ml/L) to manage vector insects.',
      'Reflective silver plastic mulch under plants repels incoming vector insects.',
      'Remove severely stunted or yellow-curled mosaic plants immediately to protect neighbouring crop.',
    ],
    method: 'Vector control spray every 3–5 days; prompt rogueing of infected plants.',
    precaution: 'Plant viruses cannot be cured by chemicals — vector management is the only protection.',
  },
  scab_rust: {
    steps: [
      'Apply Lime Sulphur (10 ml/L) or Liquid Copper Soap at leaf flush and post-blossom.',
      'Rake up and burn or bury fallen leaves and rusted crop residue at season end.',
      'Spray bio-control Bacillus subtilis or Trichoderma harzianum (5 g/L).',
    ],
    method: 'Preventive spray during damp spring growth.',
    precaution: 'Clean garden tools after working near infected trees.',
  },
  pest_mites: {
    steps: [
      'Spray cold-pressed neem oil (5 ml/L) mixed with dish soap to smother adult mites and eggs.',
      'Blast leaf undersides with a strong jet of clean water to knock off spider mite webs.',
      'Release predatory mites (Phytoseiulus persimilis) or lacewing larvae.',
    ],
    method: 'Spray undersides of leaves in late evening.',
    precaution: 'Avoid spraying during noon hours to prevent leaf scorching.',
  },
  deficiency: {
    steps: [
      'Apply well-rotted vermicompost (2-3 kg per plant) around root drip zone.',
      'Foliar spray seaweed extract (3 ml/L) + liquid humic acid.',
      'Incorporate wood ash for potassium or crushed eggshells/lime for calcium deficiency (blossom end rot).',
    ],
    method: 'Soil basin application + bi-weekly foliar liquid feed.',
    precaution: 'Check soil pH — extreme pH locks out micronutrient absorption.',
  },
};

const DISEASE_SPECIFIC_CHEMICAL = {
  healthy: {
    steps: [
      'No chemical pesticides or fungicides required for healthy plants.',
      'Apply balanced NPK fertilizer (19-19-19) based on soil test recommendations.',
      'Apply micro-nutrients only if soil deficiency is indicated.',
    ],
    method: 'Standard agronomic maintenance.',
    precaution: 'Avoid prophylactic chemical sprays on healthy foliage.',
  },
  bacterial_spot: {
    steps: [
      'Spray Copper Hydroxide (Kocide 3000) at 1.5–2.0 g/L or Copper Oxychloride 50% WP at 2.5 g/L.',
      'Tank-mix copper with Mancozeb 75% WP (2 g/L) for superior bacterial suppression.',
      'For severe bacterial canker, apply Streptomycin Sulphate + Tetracycline per local agricultural guidance.',
      'Ensure complete coverage of both upper leaf surfaces and undersides.',
      'Observe a 7-day pre-harvest safety interval (PHI).',
    ],
    method: 'Spray at first spot detection. Reapply every 7–10 days during rainy periods.',
    precaution: '⚠️ Copper accumulates in soil — avoid excessive application. Wear respiratory mask during spray.',
  },
  early_blight: {
    steps: [
      'Apply Chlorothalonil 75% WP (2 g/L) or Mancozeb 75% WP (2.5 g/L) at first symptom spot.',
      'For active infections, switch to systemic Difenoconazole 25% EC (0.5 ml/L) or Azoxystrobin 23% SC (1 ml/L).',
      'Alternate between contact (Mancozeb) and systemic (Azoxystrobin) to prevent fungal resistance.',
      'Maintain a 7–10 day spray schedule during humid weather.',
    ],
    method: 'Complete canopy coverage focusing on lower leaf stems.',
    precaution: '⚠️ Mind pre-harvest interval (PHI) of 7–14 days before picking fruits.',
  },
  late_blight: {
    steps: [
      'Apply systemic Metalaxyl + Mancozeb (Ridomil Gold) at 2.5 g/L or Cymoxanil + Mancozeb (Curzate) at 2 g/L.',
      'In high-risk rainy periods, spray Dimethomorph 50% WP (1 g/L) or Fluopicolide + Propamocarb.',
      'Ensure thorough coverage on both upper leaf surfaces and main vine stems.',
      'Reapply every 5–7 days when relative humidity exceeds 80%.',
    ],
    method: 'Systemic foliar spray at emergency outbreak speeds.',
    precaution: '⚠️ High resistance risk — do not exceed 2 consecutive applications of Metalaxyl.',
  },
  powdery_mildew: {
    steps: [
      'Apply Myclobutanil 10% WP (0.4 g/L) or Penconazole 10% EC (0.5 ml/L).',
      'Use Azoxystrobin 23% SC (1 ml/L) or Tebuconazole 25.9% EC (1 ml/L) for established white coating.',
      'Alternate systemic triazoles with Sulfur 80% WP (3 g/L) contact spray.',
    ],
    method: 'Thorough foliar spray targeting white powdery patches.',
    precaution: '⚠️ Rotate chemical groups to prevent rapid powdery mildew fungicide resistance.',
  },
  leaf_mold: {
    steps: [
      'Apply Chlorothalonil 75% WP (2 g/L) or Difenoconazole 25% EC (0.5 ml/L).',
      'Spray Copper Oxychloride (2.5 g/L) combined with Mancozeb (2 g/L).',
      'Spray at 7–10 day intervals during high humidity.',
    ],
    method: 'Target undersides of upper and mid-canopy leaves.',
    precaution: '⚠️ Wear protective goggles and gloves while spraying overhead.',
  },
  virus: {
    steps: [
      'Apply systemic insecticide Imidacloprid 17.8% SL (0.5 ml/L) or Thiamethoxam 25% WG (0.3 g/L) to control whiteflies.',
      'Spray Acetamiprid 20% SP (0.5 g/L) or Spiromesifen 22.9% SC (1 ml/L) targeting vector breeding sites.',
      'Apply mineral oil (10 ml/L) to prevent virus transmission during insect feeding.',
    ],
    method: 'Systemic vector knockdown spray.',
    precaution: '⚠️ Avoid spraying systemic neonicotinoids during flowering to protect honey bees.',
  },
  scab_rust: {
    steps: [
      'Apply Captan 50% WP (2.5 g/L) or Mancozeb 75% WP (2 g/L) as contact protective barrier.',
      'For curative rust/scab control, spray Difenoconazole 25% EC (0.5 ml/L) or Propiconazole 25% EC (1 ml/L).',
      'Reapply every 7–10 days during humid spore release periods.',
    ],
    method: 'Foliar spray until drip point.',
    precaution: '⚠️ Mind pre-harvest interval (PHI) for fruit crops.',
  },
  pest_mites: {
    steps: [
      'Apply a registered miticide or acaricide (like abamectin or spiromesifen) per label.',
      'Spray systemic insecticide if sucking pests are widespread across the canopy.',
      'Rotate chemical groups to prevent mite resistance buildup.',
    ],
    method: 'High pressure undersides leaf spray.',
    precaution: '⚠️ Wear protective gear. Avoid spraying when beneficial pollinators are active.',
  },
  deficiency: {
    steps: [
      'Apply Chelated Micronutrient Mixture (Zinc, Iron, Manganese, Boron) at 2-3 g/L as foliar spray.',
      'For Nitrogen deficiency, spray 1% Urea solution (10 g/L) or apply NPK 19-19-19 water soluble fertilizer.',
      'For Calcium deficiency (blossom end rot in tomato), foliar spray Calcium Nitrate at 3 g/L.',
    ],
    method: 'Early morning foliar spray for rapid leaf absorption.',
    precaution: '⚠️ Do not exceed recommended dosage to avoid foliar fertilizer burn.',
  },
};

export function getOrganicTreatments(category = 'unknown', diseaseName = '') {
  const name = String(diseaseName).toLowerCase();
  
  if (name.includes('healthy')) return DISEASE_SPECIFIC_ORGANIC.healthy;
  if (name.includes('early blight')) return DISEASE_SPECIFIC_ORGANIC.early_blight;
  if (name.includes('late blight')) return DISEASE_SPECIFIC_ORGANIC.late_blight;
  if (name.includes('bacterial') || name.includes('canker') || name.includes('speck') || name.includes('greening')) {
    return DISEASE_SPECIFIC_ORGANIC.bacterial_spot;
  }
  if (name.includes('powdery mildew') || name.includes('mildew')) return DISEASE_SPECIFIC_ORGANIC.powdery_mildew;
  if (name.includes('mold') || name.includes('mould')) return DISEASE_SPECIFIC_ORGANIC.leaf_mold;
  if (name.includes('virus') || name.includes('curl') || name.includes('mosaic')) return DISEASE_SPECIFIC_ORGANIC.virus;
  if (name.includes('scab') || name.includes('rust') || name.includes('rot') || name.includes('black_rot')) {
    return DISEASE_SPECIFIC_ORGANIC.scab_rust;
  }
  if (name.includes('mite') || name.includes('aphid') || name.includes('pest')) return DISEASE_SPECIFIC_ORGANIC.pest_mites;
  if (name.includes('deficiency') || name.includes('chlorosis')) return DISEASE_SPECIFIC_ORGANIC.deficiency;

  const cat = inferDiseaseCategory(diseaseName, category);
  return DISEASE_SPECIFIC_ORGANIC[cat] || DISEASE_SPECIFIC_ORGANIC.early_blight;
}

export function getChemicalTreatments(category = 'unknown', diseaseName = '') {
  const name = String(diseaseName).toLowerCase();
  
  if (name.includes('healthy')) return DISEASE_SPECIFIC_CHEMICAL.healthy;
  if (name.includes('early blight')) return DISEASE_SPECIFIC_CHEMICAL.early_blight;
  if (name.includes('late blight')) return DISEASE_SPECIFIC_CHEMICAL.late_blight;
  if (name.includes('bacterial') || name.includes('canker') || name.includes('speck') || name.includes('greening')) {
    return DISEASE_SPECIFIC_CHEMICAL.bacterial_spot;
  }
  if (name.includes('powdery mildew') || name.includes('mildew')) return DISEASE_SPECIFIC_CHEMICAL.powdery_mildew;
  if (name.includes('mold') || name.includes('mould')) return DISEASE_SPECIFIC_CHEMICAL.leaf_mold;
  if (name.includes('virus') || name.includes('curl') || name.includes('mosaic')) return DISEASE_SPECIFIC_CHEMICAL.virus;
  if (name.includes('scab') || name.includes('rust') || name.includes('rot') || name.includes('black_rot')) {
    return DISEASE_SPECIFIC_CHEMICAL.scab_rust;
  }
  if (name.includes('mite') || name.includes('aphid') || name.includes('pest')) return DISEASE_SPECIFIC_CHEMICAL.pest_mites;
  if (name.includes('deficiency') || name.includes('chlorosis')) return DISEASE_SPECIFIC_CHEMICAL.deficiency;

  const cat = inferDiseaseCategory(diseaseName, category);
  return DISEASE_SPECIFIC_CHEMICAL[cat] || DISEASE_SPECIFIC_CHEMICAL.early_blight;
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
  deficiency: {
    Mild:     { minDays: 14, maxDays: 30, milestones: [
      { day: 1,  label: 'Nutrient spray',    icon: 'flask-outline',           detail: 'Apply foliar micronutrients and organic compost.' },
      { day: 7,  label: 'Absorption',        icon: 'sync-outline',            detail: 'Nutrients are absorbed by roots and leaves.' },
      { day: 15, label: 'Color recovery',    icon: 'leaf-outline',             detail: 'Yellowing leaves start turning green again.' },
      { day: 30, label: 'New flush',         icon: 'checkmark-circle-outline', detail: 'Healthy new leaf flushes emerge. Vigor restored.' },
    ]},
    Moderate: { minDays: 30, maxDays: 60, milestones: [] },
    High:     { minDays: 60, maxDays: 90, milestones: [] },
  },
  pest: {
    Mild:     { minDays: 7,  maxDays: 14, milestones: [
      { day: 1,  label: 'Pest spray',        icon: 'bug-outline',             detail: 'Apply neem oil or acaricide spray.' },
      { day: 3,  label: 'Pest reduction',    icon: 'shield-checkmark-outline', detail: 'Active pest movement and feeding should stop.' },
      { day: 7,  label: 'Folier recovery',   icon: 'leaf-outline',             detail: 'Plants recover from feeding stress.' },
      { day: 14, label: 'Eradication',       icon: 'checkmark-circle-outline', detail: 'Pests cleared. Monitor weekly for hatching eggs.' },
    ]},
    Moderate: { minDays: 14, maxDays: 28, milestones: [] },
    High:     { minDays: 28, maxDays: 45, milestones: [] },
  },
  environmental: {
    Mild:     { minDays: 5,  maxDays: 10, milestones: [
      { day: 1,  label: 'Irrigation fix',    icon: 'water-outline',           detail: 'Increase watering frequency and add mulch.' },
      { day: 3,  label: 'Rehydration',       icon: 'sync-outline',            detail: 'Leaves stop curling and regain turgidity.' },
      { day: 7,  label: 'Stabilisation',     icon: 'leaf-outline',             detail: 'Leaf dropping stops. Plant adjusts to environment.' },
      { day: 10, label: 'Vigor recovery',    icon: 'checkmark-circle-outline', detail: 'Normal growth resumes under regulated watering.' },
    ]},
    Moderate: { minDays: 10, maxDays: 20, milestones: [] },
    High:     { minDays: 20, maxDays: 40, milestones: [] },
  },
};

export function getRecoveryTimeline(category = 'unknown', severity = 'Moderate', diseaseName = '') {
  const cat = inferDiseaseCategory(diseaseName, category);
  const catData = RECOVERY_TIMELINES[cat] || RECOVERY_TIMELINES.fungal;
  return catData[severity] || catData.Moderate || catData.Mild || {
    minDays: 14,
    maxDays: 30,
    milestones: [],
  };
}

/**
 * getCategoryFieldNote
 * ─────────────────────
 * Returns ONE concise, category-specific field tip to show inline on the
 * result screen. This replaces SmartAlerts completely.
 *
 * Rules:
 *  - Returns null for healthy crops (no tip needed).
 *  - Returns null for unknown/generic categories (nothing specific to say).
 *  - Returns a single { title, message, icon, color } object for specific categories.
 *  - Does NOT duplicate info already shown elsewhere:
 *      • Severity urgency → actNowBanner
 *      • Low confidence   → warningBox
 *      • "Consult agronomist" disclaimer → removed (noise, not actionable)
 *
 * @returns {{ title: string, message: string, icon: string, color: string } | null}
 */
export function getCategoryFieldNote(category = 'unknown', diseaseName = '', isHealthy = false) {
  if (isHealthy) return null;

  const cat = inferDiseaseCategory(diseaseName, category);

  switch (cat) {
    case 'viral':
      return {
        title: 'No chemical cure',
        message: 'Viral diseases cannot be treated with fungicides. Remove infected plants immediately and control aphid/whitefly vectors to stop further spread.',
        icon: 'bug-outline',
        color: theme.colors.danger,
      };
    case 'bacterial':
      return {
        title: 'Avoid wet conditions',
        message: 'Bacterial infections spread 3× faster during rain and overhead irrigation. Switch to drip irrigation and avoid working in the crop when leaves are wet.',
        icon: 'water-outline',
        color: theme.colors.warning,
      };
    case 'fungal':
      return {
        title: 'Scout nearby plants',
        message: 'Fungal spores travel by wind. Check 10–15 nearby plants for early spots within 24 hours to catch spread before it widens.',
        icon: 'search-outline',
        color: theme.colors.info,
      };
    case 'pest':
      return {
        title: 'Check leaf undersides',
        message: 'Mites and aphids hide on the underside of leaves. Apply neem oil or miticide spray directly on undersides for effective control.',
        icon: 'bug-outline',
        color: theme.colors.warning,
      };
    case 'deficiency':
      return {
        title: 'Check soil pH first',
        message: 'Nutrient deficiencies often occur when soil pH is wrong — even if nutrients are present. Test soil pH before applying fertilizers.',
        icon: 'flask-outline',
        color: theme.colors.info,
      };
    case 'environmental':
      return {
        title: 'Irrigation needed',
        message: 'Heat or drought stress symptoms can resemble disease. Increase watering frequency and add a 5–8 cm mulch layer around the base.',
        icon: 'thermometer-outline',
        color: theme.colors.warning,
      };
    default:
      return null;
  }
}
