"""
AgroMind AI â€” Retrain with Lemon Disease Dataset
=================================================
This script retrains the MobileNetV2 model to include 9 new Lemon disease
classes alongside the existing Potato and Tomato classes.

New total: 5 (Potato/Tomato) + 9 (Lemon) = 14 classes

Usage:
    cd ai-service
    .venv\Scripts\python training/retrain_with_lemon.py

Output:
    models/plant_disease_model.keras   â† replaces the current model
    models/class_names.json            â† updated with lemon classes
    models/model_metadata.json         â† updated metadata
"""

import json
import sys
from pathlib import Path

# â”€â”€ Make sure we can import from ai-service root â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import numpy as np
import tensorflow as tf

from models.mobilenet_model import (
    build_mobilenetv2_model,
    compile_model,
    unfreeze_for_fine_tuning,
)

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# CONFIGURATION
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

# Dataset roots
EXISTING_DATASET_DIR = ROOT / "dataset"           # Potato/Tomato folders
LEMON_DATASET_DIR    = ROOT / "dataset" / "lemon" # Lemon sub-folders

# Output paths
OUTPUT_MODEL_PATH    = ROOT / "models" / "plant_disease_model.keras"
OUTPUT_CLASSES_PATH  = ROOT / "models" / "class_names.json"
OUTPUT_METADATA_PATH = ROOT / "models" / "model_metadata.json"
BACKUP_MODEL_PATH    = ROOT / "models" / "plant_disease_model_backup.keras"

# Training hyperparameters
IMAGE_SIZE      = 224
BATCH_SIZE      = 32
HEAD_EPOCHS     = 15   # Phase 1: train head only
FINETUNE_EPOCHS = 10   # Phase 2: fine-tune top layers
VALIDATION_SPLIT = 0.20
SEED            = 42

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STEP 1 â€” Backup existing model
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("STEP 1 â€” Backing up existing model")
print("="*60)

if OUTPUT_MODEL_PATH.exists():
    import shutil
    shutil.copy2(OUTPUT_MODEL_PATH, BACKUP_MODEL_PATH)
    print(f"âœ… Backup saved â†’ {BACKUP_MODEL_PATH.name}")
else:
    print("âš ï¸  No existing model found, skipping backup")

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STEP 2 â€” Build combined class list
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("STEP 2 â€” Discovering classes")
print("="*60)

# Existing classes: top-level folders in dataset/ (not 'lemon' subfolder)
existing_classes = sorted([
    d.name for d in EXISTING_DATASET_DIR.iterdir()
    if d.is_dir() and d.name.lower() != "lemon"
])

# Lemon classes: folders inside dataset/lemon/
lemon_classes = sorted([
    f"Lemon___{d.name.replace(' ', '_')}"
    for d in LEMON_DATASET_DIR.iterdir()
    if d.is_dir()
])

all_classes = existing_classes + lemon_classes
num_classes = len(all_classes)

print(f"\nðŸ“‹ Existing classes ({len(existing_classes)}):")
for c in existing_classes:
    print(f"   â€¢ {c}")

print(f"\nðŸ‹ Lemon classes ({len(lemon_classes)}):")
for c in lemon_classes:
    print(f"   â€¢ {c}")

print(f"\nâœ… Total: {num_classes} classes")

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STEP 3 â€” Build unified dataset directory
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("STEP 3 â€” Preparing dataset")
print("="*60)

# We use a unified temp directory with symlinks/copies so Keras can load
# from a single root. We use a merged virtual dataset approach via
# tf.data with explicit file lists instead.

def collect_image_paths(dataset_dir: Path, lemon_dir: Path):
    """Collect (file_path, class_index) for all images."""
    class_to_idx = {cls: i for i, cls in enumerate(all_classes)}
    paths, labels = [], []

    # Existing (Potato/Tomato) â€” top-level folders
    for cls_name in existing_classes:
        cls_dir = dataset_dir / cls_name
        if not cls_dir.exists():
            print(f"   âš ï¸  Folder not found: {cls_dir}")
            continue
        for img_path in cls_dir.glob("*"):
            if img_path.suffix.lower() in {".jpg", ".jpeg", ".png", ".bmp"}:
                paths.append(str(img_path))
                labels.append(class_to_idx[cls_name])

    # Lemon â€” inside dataset/lemon/
    for d in sorted(lemon_dir.iterdir()):
        if not d.is_dir():
            continue
        lemon_cls = f"Lemon___{d.name.replace(' ', '_')}"
        if lemon_cls not in class_to_idx:
            print(f"   âš ï¸  Unexpected lemon class: {lemon_cls}")
            continue
        for img_path in d.glob("*"):
            if img_path.suffix.lower() in {".jpg", ".jpeg", ".png", ".bmp"}:
                paths.append(str(img_path))
                labels.append(class_to_idx[lemon_cls])

    return paths, labels

all_paths, all_labels = collect_image_paths(EXISTING_DATASET_DIR, LEMON_DATASET_DIR)
total_images = len(all_paths)
print(f"\nðŸ“¦ Total images found: {total_images}")

from collections import Counter
counts = Counter(all_labels)
for cls_idx, count in sorted(counts.items()):
    print(f"   [{cls_idx:02d}] {all_classes[cls_idx]:45s} -> {count} images")

# Cap dominant classes at 500 to reduce imbalance
MAX_PER_CLASS = 500
capped_paths, capped_labels = [], []
per_class_count = Counter()
for path, label in zip(all_paths, all_labels):
    if per_class_count[label] < MAX_PER_CLASS:
        capped_paths.append(path)
        capped_labels.append(label)
        per_class_count[label] += 1

all_paths  = capped_paths
all_labels = capped_labels
total_images = len(all_paths)
print(f"\nAfter capping at {MAX_PER_CLASS}/class: {total_images} images")
counts = Counter(all_labels)
for cls_idx, count in sorted(counts.items()):
    print(f"   [{cls_idx:02d}] {all_classes[cls_idx]:45s} -> {count} images")

# Compute class weights (inversely proportional to frequency)
print("\nClass weights (higher = model pays more attention):")
class_weights = {}
for cls_idx in range(num_classes):
    n = counts.get(cls_idx, 1)
    class_weights[cls_idx] = round(total_images / (num_classes * n), 4)
    print(f"   [{cls_idx:02d}] {all_classes[cls_idx]:45s} -> weight {class_weights[cls_idx]:.3f}")

# â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• 
# STEP 4 â€” Build tf.data pipeline
# â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• â• 

print("\n" + "="*60)
print("STEP 4 â€” Building data pipeline")
print("="*60)

def load_and_preprocess(path, label):
    raw   = tf.io.read_file(path)
    image = tf.image.decode_image(raw, channels=3, expand_animations=False)
    image = tf.image.resize(image, [IMAGE_SIZE, IMAGE_SIZE])
    image = tf.cast(image, tf.float32)
    label = tf.one_hot(label, num_classes)
    return image, label

# Shuffle all paths/labels together
rng = np.random.default_rng(SEED)
indices = rng.permutation(total_images)
paths_arr  = np.array(all_paths)[indices]
labels_arr = np.array(all_labels)[indices]

# Split into train/val
val_size   = int(total_images * VALIDATION_SPLIT)
train_size = total_images - val_size

train_paths  = paths_arr[:train_size].tolist()
train_labels = labels_arr[:train_size].tolist()
val_paths    = paths_arr[train_size:].tolist()
val_labels   = labels_arr[train_size:].tolist()

print(f"   Training images  : {train_size}")
print(f"   Validation images: {val_size}")

AUTOTUNE = tf.data.AUTOTUNE

train_ds = (
    tf.data.Dataset.from_tensor_slices((train_paths, train_labels))
    .map(load_and_preprocess, num_parallel_calls=AUTOTUNE)
    .shuffle(buffer_size=min(train_size, 2000), seed=SEED)
    .batch(BATCH_SIZE)
    .prefetch(AUTOTUNE)
)

val_ds = (
    tf.data.Dataset.from_tensor_slices((val_paths, val_labels))
    .map(load_and_preprocess, num_parallel_calls=AUTOTUNE)
    .batch(BATCH_SIZE)
    .prefetch(AUTOTUNE)
)

print("âœ… Data pipeline ready")

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STEP 5 â€” Build & compile model
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("STEP 5 â€” Building MobileNetV2 model")
print("="*60)

model = build_mobilenetv2_model(num_classes=num_classes, image_size=IMAGE_SIZE)
compile_model(model, learning_rate=5e-4)
model.summary(line_length=80)

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STEP 6 â€” Phase 1: Train head only
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("STEP 6 â€” Phase 1: Training classification head")
print("="*60)

callbacks_phase1 = [
    tf.keras.callbacks.EarlyStopping(
        monitor="val_accuracy", patience=4, restore_best_weights=True, verbose=1
    ),
    tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.5, patience=2, min_lr=1e-6, verbose=1
    ),
]

history_phase1 = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=HEAD_EPOCHS,
    class_weight=class_weights,
    callbacks=callbacks_phase1,
    verbose=1,
)

val_acc_phase1 = max(history_phase1.history.get("val_accuracy", [0]))
print(f"\nâœ… Phase 1 complete â€” Best val accuracy: {val_acc_phase1:.1%}")

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STEP 7 â€” Phase 2: Fine-tune top MobileNetV2 layers
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("STEP 7 â€” Phase 2: Fine-tuning top layers")
print("="*60)

unfreeze_for_fine_tuning(model, fine_tune_fraction=0.40, fine_tune_lr=1e-5)

callbacks_phase2 = [
    tf.keras.callbacks.EarlyStopping(
        monitor="val_accuracy", patience=5, restore_best_weights=True, verbose=1
    ),
    tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.3, patience=2, min_lr=1e-7, verbose=1
    ),
]

history_phase2 = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=FINETUNE_EPOCHS,
    class_weight=class_weights,
    callbacks=callbacks_phase2,
    verbose=1,
)

val_acc_final = max(history_phase2.history.get("val_accuracy", [val_acc_phase1]))
print(f"\nâœ… Phase 2 complete â€” Best val accuracy: {val_acc_final:.1%}")

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STEP 8 â€” Save model and update class names
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("STEP 8 â€” Saving model and class names")
print("="*60)

# Save model
model.save(OUTPUT_MODEL_PATH)
print(f"âœ… Model saved â†’ {OUTPUT_MODEL_PATH}")

# Save class names
with open(OUTPUT_CLASSES_PATH, "w", encoding="utf-8") as f:
    json.dump(all_classes, f, indent=2)
print(f"âœ… Class names saved â†’ {OUTPUT_CLASSES_PATH}")

# Update metadata
metadata = {
    "name": "AgroMind Plant Disease Classifier",
    "version": "3.0",
    "description": "MobileNetV2 trained on Potato, Tomato, and Lemon diseases",
    "input": {
        "image_size": IMAGE_SIZE,
        "shape": [1, IMAGE_SIZE, IMAGE_SIZE, 3],
        "dtype": "float32",
    },
    "output": {
        "activation": "softmax",
        "num_classes": num_classes,
        "class_names": all_classes,
    },
    "evaluation": {
        "val_accuracy": round(float(val_acc_final), 4),
        "total_training_images": total_images,
    },
    "crops_supported": ["Potato", "Tomato", "Lemon"],
}
with open(OUTPUT_METADATA_PATH, "w", encoding="utf-8") as f:
    json.dump(metadata, f, indent=2)
print(f"âœ… Metadata saved â†’ {OUTPUT_METADATA_PATH}")

# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# DONE
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

print("\n" + "="*60)
print("ðŸŽ‰ TRAINING COMPLETE!")
print("="*60)
print(f"   Final validation accuracy : {val_acc_final:.1%}")
print(f"   Total classes             : {num_classes}")
print(f"   Model saved to            : {OUTPUT_MODEL_PATH.name}")
print(f"\n   âž¡  Restart the AI service to load the new model:")
print(f"      .venv\\Scripts\\python run.py")
print("="*60 + "\n")

