"""
AgroMind AI -- Retrain with PlantVillage (Potato/Tomato) + Lemon Dataset
=========================================================================
Combines:
  - 5 pre-split PlantVillage classes (Potato/Tomato) from data/processed/plantvillage/
  - 9 raw Lemon classes from dataset/lemon/  (split 70/15/15 on-the-fly)

Final model: 14 disease classes across 3 crops.

Usage:
    cd ai-service
    .venv\\Scripts\\python training/retrain_plantvillage_plus_lemon.py

Output:
    models/plant_disease_model.keras     <- replaces current 9-class model
    models/class_names.json             <- updated to 14 classes
    models/model_metadata.json          <- updated metadata
"""

from __future__ import annotations

import json
import random
import shutil
import sys
from collections import Counter
from pathlib import Path

# ── Make sure we can import from ai-service root ─────────────────────────────
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import numpy as np
import tensorflow as tf

from models.mobilenet_model import (
    build_mobilenetv2_model,
    compile_model,
    unfreeze_for_fine_tuning,
)

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

# Input dataset paths
PLANTVILLAGE_PROCESSED = ROOT / "data" / "processed" / "plantvillage"  # pre-split
LEMON_RAW_DIR          = ROOT / "dataset" / "lemon"                    # raw folders

# Output paths
OUTPUT_MODEL_PATH    = ROOT / "models" / "plant_disease_model.keras"
OUTPUT_CLASSES_PATH  = ROOT / "models" / "class_names.json"
OUTPUT_METADATA_PATH = ROOT / "models" / "model_metadata.json"
BACKUP_MODEL_PATH    = ROOT / "models" / "plant_disease_model_backup.keras"

# Training hyperparameters
IMAGE_SIZE        = 224
BATCH_SIZE        = 32
HEAD_EPOCHS       = 15   # Phase 1: train new head only (base frozen)
FINETUNE_EPOCHS   = 10   # Phase 2: fine-tune top 40% of MobileNetV2
VALIDATION_SPLIT  = 0.15  # Used when splitting Lemon raw images
SEED              = 42
MAX_PER_CLASS     = 700   # Cap dominant classes to reduce imbalance

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 1 — Backup existing model
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 1 — Backing up existing model")
print("=" * 60)

if OUTPUT_MODEL_PATH.exists():
    shutil.copy2(OUTPUT_MODEL_PATH, BACKUP_MODEL_PATH)
    print(f"✅ Backup saved → {BACKUP_MODEL_PATH.name}")
else:
    print("⚠️  No existing model found, skipping backup")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 2 — Collect PlantVillage images (pre-split train + val)
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 2 — Loading PlantVillage classes (Potato/Tomato)")
print("=" * 60)

def _collect_split(split_dir: Path) -> dict[str, list[Path]]:
    """Return {class_name: [image_paths]} for a processed train/val/test directory."""
    result: dict[str, list[Path]] = {}
    if not split_dir.exists():
        return result
    for cls_dir in sorted(split_dir.iterdir()):
        if not cls_dir.is_dir():
            continue
        images = [p for p in cls_dir.iterdir() if p.suffix.lower() in IMAGE_EXTENSIONS]
        if images:
            result[cls_dir.name] = images
    return result

pv_train = _collect_split(PLANTVILLAGE_PROCESSED / "train")
pv_val   = _collect_split(PLANTVILLAGE_PROCESSED / "validation")

pv_classes = sorted(pv_train.keys())

print(f"\n📋 PlantVillage classes ({len(pv_classes)}):")
for cls in pv_classes:
    t = len(pv_train.get(cls, []))
    v = len(pv_val.get(cls, []))
    print(f"   • {cls:<35} train={t:4d}  val={v:4d}")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 3 — Collect & split Lemon images (raw folders, no pre-split)
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 3 — Loading and splitting Lemon classes")
print("=" * 60)

if not LEMON_RAW_DIR.exists():
    raise FileNotFoundError(
        f"Lemon dataset not found at: {LEMON_RAW_DIR}\n"
        "Expected folders like: dataset/lemon/Anthracnose, dataset/lemon/Citrus Canker, ..."
    )

lemon_train: dict[str, list[Path]] = {}
lemon_val:   dict[str, list[Path]] = {}

rng = random.Random(SEED)

for folder in sorted(LEMON_RAW_DIR.iterdir()):
    if not folder.is_dir():
        continue
    cls_name = f"Lemon___{folder.name.replace(' ', '_')}"
    images   = sorted([p for p in folder.iterdir() if p.suffix.lower() in IMAGE_EXTENSIONS])
    if not images:
        continue

    rng.shuffle(images)
    n_val     = max(1, int(len(images) * VALIDATION_SPLIT))
    n_train   = len(images) - n_val

    lemon_train[cls_name] = images[:n_train]
    lemon_val[cls_name]   = images[n_train:]

lemon_classes = sorted(lemon_train.keys())

print(f"\n🍋 Lemon classes ({len(lemon_classes)}):")
for cls in lemon_classes:
    t = len(lemon_train.get(cls, []))
    v = len(lemon_val.get(cls, []))
    print(f"   • {cls:<40} train={t:4d}  val={v:4d}")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 4 — Build unified class list (sorted alphabetically for consistency)
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 4 — Building unified class list")
print("=" * 60)

all_classes  = sorted(pv_classes + lemon_classes)
num_classes  = len(all_classes)
class_to_idx = {cls: i for i, cls in enumerate(all_classes)}

print(f"\n📊 All {num_classes} classes (in training order):")
for i, cls in enumerate(all_classes):
    print(f"   [{i:02d}] {cls}")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 5 — Build (path, label) lists for train and validation
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 5 — Assembling dataset lists")
print("=" * 60)

def _build_lists(
    pv_split: dict[str, list[Path]],
    lemon_split: dict[str, list[Path]],
    class_to_idx: dict[str, int],
    max_per_class: int,
) -> tuple[list[str], list[int]]:
    paths:  list[str] = []
    labels: list[int] = []
    per_class: Counter = Counter()

    all_items: list[tuple[str, Path]] = []
    for cls, imgs in {**pv_split, **lemon_split}.items():
        if cls not in class_to_idx:
            print(f"   ⚠️  Skipping unknown class: {cls}")
            continue
        for p in imgs:
            all_items.append((cls, p))

    # Shuffle before capping so we don't always drop the same images
    random.Random(SEED).shuffle(all_items)

    for cls, p in all_items:
        idx = class_to_idx[cls]
        if per_class[idx] < max_per_class:
            paths.append(str(p))
            labels.append(idx)
            per_class[idx] += 1

    return paths, labels


train_paths,  train_labels  = _build_lists(pv_train, lemon_train, class_to_idx, MAX_PER_CLASS)
val_paths,    val_labels    = _build_lists(pv_val,   lemon_val,   class_to_idx, 9999)

print(f"\n   Training images  : {len(train_paths)}")
print(f"   Validation images: {len(val_paths)}")

print("\n   Per-class training counts:")
counts = Counter(train_labels)
for i, cls in enumerate(all_classes):
    print(f"   [{i:02d}] {cls:<40} → {counts.get(i, 0):4d} images")

# Compute class weights (inversely proportional to frequency)
total_train = len(train_labels)
class_weights = {}
for idx in range(num_classes):
    n = counts.get(idx, 1)
    class_weights[idx] = round(total_train / (num_classes * n), 4)

print("\n   Class weights (higher = model pays more attention):")
for idx, w in class_weights.items():
    print(f"   [{idx:02d}] {all_classes[idx]:<40} → {w:.3f}")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 6 — Build tf.data pipelines
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 6 — Building tf.data pipelines")
print("=" * 60)


def load_and_preprocess(path: tf.Tensor, label: tf.Tensor):
    """Decode, resize, and one-hot encode a single image."""
    raw   = tf.io.read_file(path)
    image = tf.image.decode_image(raw, channels=3, expand_animations=False)
    image = tf.image.resize(image, [IMAGE_SIZE, IMAGE_SIZE])
    image = tf.cast(image, tf.float32)          # raw [0, 255] — MobileNetV2 rescales internally
    label = tf.one_hot(label, num_classes)
    return image, label


def augment(image: tf.Tensor, label: tf.Tensor):
    """Light augmentation for training set."""
    image = tf.image.random_flip_left_right(image)
    image = tf.image.random_flip_up_down(image)
    image = tf.image.random_brightness(image, max_delta=30.0)
    image = tf.image.random_contrast(image, lower=0.8, upper=1.2)
    image = tf.clip_by_value(image, 0.0, 255.0)
    return image, label


AUTOTUNE = tf.data.AUTOTUNE

train_ds = (
    tf.data.Dataset.from_tensor_slices((train_paths, train_labels))
    .shuffle(buffer_size=min(len(train_paths), 3000), seed=SEED)
    .map(load_and_preprocess, num_parallel_calls=AUTOTUNE)
    .map(augment, num_parallel_calls=AUTOTUNE)
    .batch(BATCH_SIZE)
    .prefetch(AUTOTUNE)
)

val_ds = (
    tf.data.Dataset.from_tensor_slices((val_paths, val_labels))
    .map(load_and_preprocess, num_parallel_calls=AUTOTUNE)
    .batch(BATCH_SIZE)
    .prefetch(AUTOTUNE)
)

print("✅ Data pipeline ready")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 7 — Build & compile model
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 7 — Building MobileNetV2 model")
print("=" * 60)

model = build_mobilenetv2_model(num_classes=num_classes, image_size=IMAGE_SIZE)
compile_model(model, learning_rate=5e-4)

total_params = model.count_params()
print(f"\n   Total parameters  : {total_params:,}")
print(f"   Output classes    : {num_classes}")
print(f"   Input size        : {IMAGE_SIZE}×{IMAGE_SIZE}×3")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 8 — Phase 1: Train classification head only (base frozen)
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 8 — Phase 1: Training classification head (base frozen)")
print("=" * 60)

callbacks_phase1 = [
    tf.keras.callbacks.EarlyStopping(
        monitor="val_accuracy", patience=5,
        restore_best_weights=True, verbose=1,
    ),
    tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.5, patience=2,
        min_lr=1e-6, verbose=1,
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
print(f"\n✅ Phase 1 complete — Best val accuracy: {val_acc_phase1:.1%}")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 9 — Phase 2: Fine-tune top 40% of MobileNetV2 layers
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 9 — Phase 2: Fine-tuning top MobileNetV2 layers")
print("=" * 60)

unfreeze_for_fine_tuning(model, fine_tune_fraction=0.40, fine_tune_lr=1e-5)

callbacks_phase2 = [
    tf.keras.callbacks.EarlyStopping(
        monitor="val_accuracy", patience=5,
        restore_best_weights=True, verbose=1,
    ),
    tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss", factor=0.3, patience=2,
        min_lr=1e-7, verbose=1,
    ),
    tf.keras.callbacks.ModelCheckpoint(
        filepath=str(ROOT / "models" / "checkpoints" / "best_14class.keras"),
        monitor="val_accuracy",
        save_best_only=True,
        verbose=1,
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
print(f"\n✅ Phase 2 complete — Best val accuracy: {val_acc_final:.1%}")

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 10 — Save model, class names, and metadata
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("STEP 10 — Saving model and configuration files")
print("=" * 60)

# Verify output shape before saving
assert model.output_shape == (None, num_classes), (
    f"Unexpected output shape: {model.output_shape} — expected (None, {num_classes})"
)

# Save Keras model
model.save(OUTPUT_MODEL_PATH)
print(f"✅ Model saved          → {OUTPUT_MODEL_PATH.name}  (shape: {model.output_shape})")

# Save class names (must match training order exactly)
with open(OUTPUT_CLASSES_PATH, "w", encoding="utf-8") as f:
    json.dump(all_classes, f, indent=2)
print(f"✅ Class names saved    → {OUTPUT_CLASSES_PATH.name}  ({num_classes} classes)")

# Save model metadata
crops_supported = sorted({cls.split("___")[0] for cls in all_classes})
metadata = {
    "name": "AgroMind Plant Disease Classifier",
    "version": "4.0",
    "description": (
        f"MobileNetV2 transfer-learning model trained on "
        f"{len(crops_supported)} crops: {', '.join(crops_supported)}."
    ),
    "input": {
        "image_size": IMAGE_SIZE,
        "shape": [1, IMAGE_SIZE, IMAGE_SIZE, 3],
        "dtype": "float32",
        "preprocessing": "raw [0,255] fed to model — MobileNetV2 Rescaling layer handles normalisation internally",
    },
    "output": {
        "activation": "softmax",
        "num_classes": num_classes,
        "class_names": all_classes,
    },
    "evaluation": {
        "val_accuracy": round(float(val_acc_final), 4),
        "phase1_val_accuracy": round(float(val_acc_phase1), 4),
        "total_training_images": len(train_paths),
        "total_validation_images": len(val_paths),
        "max_per_class_cap": MAX_PER_CLASS,
    },
    "training": {
        "backbone": "MobileNetV2",
        "pretrained_weights": "imagenet",
        "head_epochs": HEAD_EPOCHS,
        "finetune_epochs": FINETUNE_EPOCHS,
        "fine_tune_fraction": 0.40,
        "image_size": IMAGE_SIZE,
        "batch_size": BATCH_SIZE,
        "augmentation": ["random_flip_lr", "random_flip_ud", "random_brightness", "random_contrast"],
        "class_weights": "balanced (inverse frequency)",
        "seed": SEED,
    },
    "crops_supported": crops_supported,
    "datasets_used": [
        {
            "name": "PlantVillage (Potato/Tomato subset)",
            "path": "data/processed/plantvillage/",
            "classes": pv_classes,
        },
        {
            "name": "Lemon Disease Dataset",
            "path": "dataset/lemon/",
            "classes": lemon_classes,
        },
    ],
}

with open(OUTPUT_METADATA_PATH, "w", encoding="utf-8") as f:
    json.dump(metadata, f, indent=2)
print(f"✅ Metadata saved       → {OUTPUT_METADATA_PATH.name}")

# ═══════════════════════════════════════════════════════════════════════════════
# DONE
# ═══════════════════════════════════════════════════════════════════════════════

print("\n" + "=" * 60)
print("🎉 TRAINING COMPLETE!")
print("=" * 60)
print(f"   Final validation accuracy : {val_acc_final:.2%}")
print(f"   Total classes             : {num_classes}")
print(f"   Crops covered             : {', '.join(crops_supported)}")
print(f"   Training images used      : {len(train_paths)}")
print(f"   Model output shape        : {model.output_shape}")
print(f"   Model saved to            : {OUTPUT_MODEL_PATH.name}")
print()
print("   ➡  Restart the AI service to load the new model:")
print("      .venv\\Scripts\\python run.py")
print("=" * 60 + "\n")
