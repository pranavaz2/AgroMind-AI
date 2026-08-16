from app.model.label_metadata import LabelMetadata


CROP_TREATMENT_GUIDES = {
    "tomato": {
        "fungal": [
            "Remove badly infected leaves — especially lower leaves showing brown rings — and dispose away from the field.",
            "Avoid overhead irrigation; water at the base to keep foliage dry.",
            "Space plants adequately and prune suckers to improve airflow and reduce humidity.",
            "Ask a local agronomist about a copper- or chlorothalonil-based fungicide registered for tomato early/late blight in your region.",
        ],
        "bacterial": [
            "Avoid working in the crop when leaves are wet.",
            "Remove infected plant debris away from the field.",
            "Use copper-based treatment only with local agronomist guidance.",
        ],
        "viral": [
            "Remove severely affected plants to reduce spread.",
            "Control whiteflies, aphids, and other insect vectors.",
            "Use resistant varieties and clean seedlings for the next planting.",
        ],
    },
    "potato": {
        "fungal": [
            "Remove and destroy visibly infected leaves or haulms; do not compost them.",
            "Avoid overhead irrigation late in the day — morning watering lets leaves dry before evening.",
            "Hill up soil around stems to protect developing tubers from splash-borne spores.",
            "Confirm with an agronomist before applying a mancozeb or cymoxanil-based fungicide registered for potato in your region.",
        ],
    },
    "apple": {
        "fungal": [
            "Prune crowded branches to increase airflow.",
            "Remove fallen infected leaves and fruit from the orchard floor.",
            "Use a locally recommended orchard spray schedule after expert confirmation.",
        ],
    },
    "corn": {
        "fungal": [
            "Scout nearby plants and note whether lesions are spreading upward.",
            "Avoid excessive nitrogen and manage crop residue after harvest.",
            "Consult an agronomist about hybrid resistance and fungicide timing.",
        ],
    },
    "grape": {
        "fungal": [
            "Open the canopy to improve sunlight and airflow.",
            "Remove infected leaves or clusters when practical.",
            "Use a vineyard-specific spray program only after local expert confirmation.",
        ],
    },
    "lemon": {
        "fungal": [
            "Prune affected branches to improve sunlight penetration.",
            "Apply neem oil solution or copper-based fungicide to control fungal spread.",
            "Remove and destroy fallen leaves and infected fruit from the ground.",
        ],
        "bacterial": [
            "Prune infected twigs 10-15 cm below infection and sterilise pruning shears between cuts.",
            "Apply copper-based bactericide spray to protect leaves and stems.",
            "Avoid pruning during wet periods to prevent bacterial spread.",
        ],
        "viral": [
            "No cure exists for viral infection. Uproot and destroy severely affected young trees.",
            "Control vectors: apply organic insecticide to manage aphids and whiteflies.",
            "Use virus-free nursery stock for any future planting.",
        ],
        "deficiency": [
            "Apply a micronutrient foliar spray (Zinc, Iron, Manganese, Magnesium).",
            "Provide well-rotted organic compost around the tree basin.",
            "Check soil pH to ensure optimal nutrient uptake.",
        ],
        "pest": [
            "Spray neem oil or acaricide on the undersides of leaves to control mites.",
            "Wash dust off leaves with water spray to reduce mite breeding conditions.",
            "Keep trees well-irrigated to reduce susceptibility to pest attacks.",
        ],
        "environmental": [
            "Increase watering frequency and check soil moisture depth.",
            "Apply organic mulch (straw or dried leaves) around the tree base to retain moisture.",
            "Provide temporary windbreaks or shade during extreme dry heat waves.",
        ],
    },
}


GENERIC_TREATMENTS = {
    "fungal": [
        "Remove heavily infected leaves where practical.",
        "Reduce leaf wetness by watering near the soil.",
        "Ask a local agronomist before applying fungicide.",
    ],
    "bacterial": [
        "Avoid splashing water from infected leaves to healthy leaves.",
        "Disinfect tools after working with affected plants.",
        "Confirm the diagnosis before using copper or antibiotic-based products.",
    ],
    "viral": [
        "Remove severely affected plants if symptoms are spreading.",
        "Control insect vectors and weeds around the crop.",
        "Use certified clean seed or seedlings for the next crop cycle.",
    ],
    "deficiency": [
        "Apply a balanced NPK fertilizer and organic compost.",
        "Test soil pH to identify potential nutrient locking.",
        "Ensure consistent irrigation to facilitate nutrient absorption.",
    ],
    "pest": [
        "Inspect undersides of leaves for insects, webs, or eggs.",
        "Apply neem oil spray or organic soap solution in the evening.",
        "Remove heavily infested plant parts to protect the rest of the crop.",
    ],
    "environmental": [
        "Check soil moisture level regularly.",
        "Apply mulch around the plant base to conserve water.",
        "Adjust irrigation timing to early morning or late evening.",
    ],
    "unknown": [
        "Inspect nearby plants and compare symptoms before treatment.",
        "Take another clear close-up photo if the result confidence is low.",
        "Ask a local agronomist before applying any pesticide.",
    ],
}


CROP_PREVENTION_GUIDES = {
    "tomato": [
        "Rotate tomato crops — avoid planting tomato or potato in the same bed for 2–3 seasons.",
        "Water at soil level using drip irrigation; avoid wetting leaves.",
        "Space plants 40–60 cm apart and prune dense foliage for airflow.",
        "Remove and destroy old infected leaves and crop debris after harvest.",
        "Choose blight-resistant tomato varieties when available (e.g., Mountain Magic, Defiant).",
    ],
    "potato": [
        "Use certified disease-free seed tubers from a trusted source.",
        "Rotate potato crops — avoid planting potatoes or tomatoes in the same field for 3 seasons.",
        "Avoid overhead irrigation; drip or furrow irrigation reduces leaf wetness.",
        "Hill up soil around stems at 3–4 week intervals to protect developing tubers.",
        "Monitor fields twice weekly during warm, humid weather for early blight spots.",
    ],
    "apple": [
        "Prune trees to keep the canopy open and dry.",
        "Remove fallen leaves and infected fruit after harvest.",
        "Use resistant varieties where available.",
    ],
    "corn": [
        "Rotate crops and manage infected residue after harvest.",
        "Choose resistant hybrids when disease pressure is common.",
        "Scout fields regularly during humid weather.",
    ],
    "grape": [
        "Keep the canopy open for sunlight and airflow.",
        "Avoid excess irrigation around vines.",
        "Remove infected plant material from the vineyard.",
    ],
    "lemon": [
        "Select disease-free seedlings from certified nurseries.",
        "Prune lower branches to maintain clearance from the soil surface.",
        "Disinfect pruning tools with a bleach or alcohol solution between trees.",
        "Monitor orchard daily for vector insects like aphids and mites.",
    ],
}


GENERIC_PREVENTION_TIPS = {
    "healthy": [
        "Continue regular crop scouting.",
        "Keep leaves dry when possible.",
        "Maintain balanced irrigation and nutrition.",
    ],
    "fungal": [
        "Reduce leaf wetness by watering near the soil.",
        "Improve airflow around plants.",
        "Remove infected debris after pruning or harvest.",
    ],
    "bacterial": [
        "Avoid handling plants when leaves are wet.",
        "Disinfect tools between infected and healthy plants.",
        "Avoid splash irrigation where disease is present.",
    ],
    "viral": [
        "Control insect vectors such as aphids and whiteflies.",
        "Remove severely affected plants when spread is likely.",
        "Use clean seed or seedlings for the next planting.",
    ],
    "deficiency": [
        "Apply organic mulch and compost to improve soil nutrient retention.",
        "Avoid over-fertilizing with single elements to prevent nutrient lockout.",
        "Ensure regular deep watering to facilitate root absorption.",
    ],
    "pest": [
        "Keep orchard borders clean of alternate host weeds.",
        "Avoid dusty orchard roads, as dust promotes spider mite outbreaks.",
        "Preserve native predator insects by avoiding broad-spectrum pesticides.",
    ],
    "environmental": [
        "Ensure uniform soil moisture levels during high heat flushes.",
        "Provide windbreaks to shield citrus trees from dry hot winds.",
        "Add compost/mulch around tree basins to prevent water evaporation.",
    ],
    "unknown": [
        "Take clear close-up photos from multiple leaves.",
        "Monitor nearby plants for similar symptoms.",
        "Confirm unusual symptoms with a local agronomist.",
    ],
}


def _crop_key(crop_name: str) -> str:
    return crop_name.lower().strip()


def get_treatment_steps(label: LabelMetadata) -> list[str]:
    if label.is_healthy:
        return [
            "No disease treatment is recommended right now.",
            "Continue routine field monitoring.",
            "Maintain balanced irrigation and nutrition.",
        ]

    crop_guide = CROP_TREATMENT_GUIDES.get(_crop_key(label.crop_name), {})
    return crop_guide.get(label.category) or GENERIC_TREATMENTS.get(
        label.category,
        GENERIC_TREATMENTS["unknown"],
    )


def get_prevention_tips(label: LabelMetadata) -> list[str]:
    crop_tips = CROP_PREVENTION_GUIDES.get(_crop_key(label.crop_name), [])
    category = "healthy" if label.is_healthy else label.category
    generic_tips = GENERIC_PREVENTION_TIPS.get(category, GENERIC_PREVENTION_TIPS["unknown"])

    tips = [*crop_tips, *generic_tips]
    deduplicated = list(dict.fromkeys(tips))
    return deduplicated[:5]


def build_treatment_suggestion(label: LabelMetadata) -> str:
    if label.is_healthy:
        crop_context = "" if label.crop_name == "Unknown" else f" for {label.crop_name}"
        return f"No disease treatment is recommended{crop_context}. Keep monitoring and maintain good crop hygiene."

    steps = get_treatment_steps(label)
    crop_context = "this crop" if label.crop_name == "Unknown" else label.crop_name
    return (
        f"For {crop_context}, the model detected {label.disease_name}. "
        f"{steps[0]} Confirm locally before applying chemical treatment."
    )
