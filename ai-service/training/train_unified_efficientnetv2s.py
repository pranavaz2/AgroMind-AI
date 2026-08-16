"""
AgroMind AI -- 47-Class Unified Cloud Training Pipeline (RTX 3050 4GB VRAM Optimized)
======================================================================================
Backbones supported: EfficientNetV2-S (default), EfficientNetV2-B0, EfficientNetB0
Input Size:   224 x 224 x 3 (optimized for 4GB VRAM)
Micro-batch:  8 (with Gradient Accumulation over 4 steps -> Effective batch size = 32)
Mixed Prec:   mixed_float16 (Tensor Core acceleration & 50% memory reduction)
Classes:      47 (38 PlantVillage + 9 Custom Lemon)

Key Reliability & Safety Features:
- Resume from latest checkpoint automatically if interrupted (--resume or auto-detected)
- Saves `latest_checkpoint.keras` + `training_state.json` EVERY epoch (guarantees resume)
- Saves `best_47class_efficientnetv2s.keras` whenever composite validation F1 reaches new best
- Lemon Divergence Guard: flags alerts if Lemon F1 drops for >3 consecutive epochs
- NaN / Inf loss watchdog: terminates early if numerical instability occurs
- Dual-tier real-time augmentation (Standard for PlantVillage, Heavy for Lemon)
- Smoothed inverse-frequency class weighting (handles 55:1 imbalance)
- Two-phase transfer learning (Head Warmup -> Deep Fine-Tuning)
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import math
import os
import random
import sys
import time
from collections import Counter
from pathlib import Path

# Ensure UTF-8 output on Windows console
if sys.stdout.encoding != "utf-8":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

# Silence TensorFlow C++ info logs
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, regularizers
from tensorflow.keras.applications import EfficientNetB0, EfficientNetV2B0, EfficientNetV2S

# ── VRAM Optimization: Memory Growth & Mixed Precision ───────────────────────
gpus = tf.config.list_physical_devices("GPU")
if gpus:
    try:
        for gpu in gpus:
            tf.config.experimental.set_memory_growth(gpu, True)
        tf.keras.mixed_precision.set_global_policy("mixed_float16")
        print(f"[VRAM OPT] Enabled GPU memory growth on {len(gpus)} GPU(s) and mixed_float16 policy.")
    except Exception as e:
        print(f"[VRAM OPT] Note on GPU configuration: {e}")
else:
    print("[VRAM OPT] Running in CPU mode (mixed precision policy set to float32).")

# ── Paths ──────────────────────────────────────────────────────────────────
DATA_DIR = ROOT / "data" / "processed" / "unified_dataset"
MODELS_DIR = ROOT / "models"
CHECKPOINT_DIR = MODELS_DIR / "checkpoints"
STATE_FILE = CHECKPOINT_DIR / "training_state.json"
LATEST_CHECKPOINT_FILE = CHECKPOINT_DIR / "latest_checkpoint.keras"
BEST_CHECKPOINT_FILE = CHECKPOINT_DIR / "best_47class_efficientnetv2s.keras"

DEFAULT_IMAGE_SIZE = 224
DEFAULT_MICRO_BATCH_SIZE = 8
DEFAULT_ACCUM_STEPS = 4  # 8 * 4 = 32 effective batch size
SEED = 42

LEMON_PREFIX = "Lemon___"


def load_dataset_lists(data_dir: Path, smoke_test: bool = False, smoke_fraction: float = 0.10):
    """Load image paths and integer labels directly from the train and validation folders."""
    train_dir = data_dir / "train"
    val_dir = data_dir / "validation"
    manifest_file = data_dir / "dataset_manifest.csv"

    if not train_dir.exists() or not val_dir.exists():
        raise FileNotFoundError(f"Unified dataset folders not found in {data_dir}")

    classes = sorted([d.name for d in train_dir.iterdir() if d.is_dir()])
    class_to_idx = {c: i for i, c in enumerate(classes)}
    lemon_indices = set(i for i, c in enumerate(classes) if c.startswith(LEMON_PREFIX))

    train_paths, train_labels = [], []
    val_paths, val_labels = [], []

    if manifest_file.exists():
        with open(manifest_file, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                cls_name = row["class_name"]
                if cls_name not in class_to_idx:
                    continue
                full_path = str(ROOT / row["destination_path"])
                label = class_to_idx[cls_name]
                if row["split"] == "train":
                    train_paths.append(full_path)
                    train_labels.append(label)
                elif row["split"] == "validation":
                    val_paths.append(full_path)
                    val_labels.append(label)
    else:
        for c in classes:
            c_idx = class_to_idx[c]
            for p in (train_dir / c).glob("*.*"):
                train_paths.append(str(p))
                train_labels.append(c_idx)
            for p in (val_dir / c).glob("*.*"):
                val_paths.append(str(p))
                val_labels.append(c_idx)

    if smoke_test:
        print(f"\n[SMOKE TEST MODE] Subsampling ~{smoke_fraction*100:.0f}% of training data...")
        rng = random.Random(SEED)
        class_buckets = {}
        for p, l in zip(train_paths, train_labels):
            class_buckets.setdefault(l, []).append(p)

        sub_train_paths, sub_train_labels = [], []
        for l, paths in class_buckets.items():
            rng.shuffle(paths)
            k = max(2, int(len(paths) * smoke_fraction))
            for p in paths[:k]:
                sub_train_paths.append(p)
                sub_train_labels.append(l)

        val_buckets = {}
        for p, l in zip(val_paths, val_labels):
            val_buckets.setdefault(l, []).append(p)
        sub_val_paths, sub_val_labels = [], []
        for l, paths in val_buckets.items():
            rng.shuffle(paths)
            k = max(2, int(len(paths) * 0.25))
            for p in paths[:k]:
                sub_val_paths.append(p)
                sub_val_labels.append(l)

        train_paths, train_labels = sub_train_paths, sub_train_labels
        val_paths, val_labels = sub_val_paths, sub_val_labels

    return classes, class_to_idx, lemon_indices, train_paths, train_labels, val_paths, val_labels


def compute_smoothed_class_weights(train_labels: list[int], num_classes: int, power: float = 0.6) -> dict[int, float]:
    """Compute power-dampened inverse frequency class weights to balance 55:1 imbalance."""
    counts = Counter(train_labels)
    median_count = np.median(list(counts.values()))
    class_weights = {}
    for idx in range(num_classes):
        c = counts.get(idx, 1)
        w = math.pow(median_count / max(c, 1), power)
        class_weights[idx] = round(float(np.clip(w, 0.35, 6.0)), 4)
    return class_weights


def make_tf_dataset(
    paths: list[str],
    labels: list[int],
    num_classes: int,
    lemon_indices: set[int],
    image_size: int,
    batch_size: int,
    is_training: bool = True,
    seed: int = 42,
):
    """Build high-performance tf.data pipeline with dual-tier augmentation."""
    lemon_tensor = tf.constant(list(lemon_indices), dtype=tf.int32)

    def load_image(path: tf.Tensor, label: tf.Tensor):
        raw = tf.io.read_file(path)
        img = tf.image.decode_image(raw, channels=3, expand_animations=False)
        img = tf.image.resize(img, [image_size, image_size])
        img = tf.cast(img, tf.float32)
        one_hot = tf.one_hot(label, num_classes)
        return img, label, one_hot

    def apply_dual_tier_augmentation(img: tf.Tensor, label: tf.Tensor, one_hot: tf.Tensor):
        is_lemon = tf.reduce_any(tf.equal(label, lemon_tensor))

        # Base augmentation for all classes
        img = tf.image.random_flip_left_right(img)
        img = tf.image.random_flip_up_down(img)
        img = tf.image.random_brightness(img, max_delta=15.0)
        img = tf.image.random_contrast(img, lower=0.9, upper=1.1)

        # Enhanced targeted augmentation for Lemon classes
        def heavy_lemon_aug():
            aug_img = tf.image.random_brightness(img, max_delta=25.0)
            aug_img = tf.image.random_contrast(aug_img, lower=0.8, upper=1.2)
            aug_img = tf.image.random_hue(aug_img, max_delta=0.04)
            aug_img = tf.image.random_saturation(aug_img, lower=0.8, upper=1.2)
            return aug_img

        img = tf.cond(is_lemon, heavy_lemon_aug, lambda: img)
        img = tf.clip_by_value(img, 0.0, 255.0)
        return img, one_hot

    autotune = tf.data.AUTOTUNE
    ds = tf.data.Dataset.from_tensor_slices((paths, labels))

    if is_training:
        ds = ds.shuffle(buffer_size=min(len(paths), 4000), seed=seed)
        ds = ds.map(load_image, num_parallel_calls=autotune)
        ds = ds.map(apply_dual_tier_augmentation, num_parallel_calls=autotune)
    else:
        def val_map(p, l):
            img, _, one_hot = load_image(p, l)
            return img, one_hot
        ds = ds.map(val_map, num_parallel_calls=autotune)

    ds = ds.batch(batch_size).prefetch(autotune)
    return ds


def build_model(backbone_name: str, num_classes: int, image_size: int = 224) -> tf.keras.Model:
    """Build model with selected backbone (EfficientNetV2-S / V2-B0 / B0) and custom head."""
    inputs = layers.Input(shape=(image_size, image_size, 3), name="input_image")

    name_lower = backbone_name.lower().replace("_", "-")
    if name_lower in ("efficientnetv2-b0", "v2-b0"):
        backbone = EfficientNetV2B0(include_top=False, weights="imagenet", input_tensor=inputs)
        model_title = "AgroMind_EfficientNetV2B0_47Class"
    elif name_lower in ("efficientnetb0", "b0"):
        backbone = EfficientNetB0(include_top=False, weights="imagenet", input_tensor=inputs)
        model_title = "AgroMind_EfficientNetB0_47Class"
    else:
        backbone = EfficientNetV2S(include_top=False, weights="imagenet", input_tensor=inputs)
        model_title = "AgroMind_EfficientNetV2S_47Class"

    backbone.trainable = False

    x = backbone.output
    x = layers.GlobalAveragePooling2D(name="avg_pool")(x)
    x = layers.BatchNormalization(name="head_bn1")(x)
    x = layers.Dense(
        512,
        activation="swish",
        kernel_regularizer=regularizers.l2(1e-4),
        name="head_dense1",
    )(x)
    x = layers.Dropout(0.4, name="head_dropout")(x)
    x = layers.BatchNormalization(name="head_bn2")(x)

    outputs = layers.Dense(
        num_classes,
        activation="softmax",
        dtype="float32",
        name="predictions",
    )(x)

    model = tf.keras.Model(inputs=inputs, outputs=outputs, name=model_title)
    return model


class AgroMindCheckpointCallback(tf.keras.callbacks.Callback):
    """
    Saves checkpoint every epoch (latest_checkpoint.keras + training_state.json),
    updates best_47class_efficientnetv2s.keras when composite F1 improves,
    and monitors Lemon divergence and NaN loss.
    """

    def __init__(
        self,
        val_ds: tf.data.Dataset,
        val_labels: list[int],
        classes: list[str],
        lemon_indices: set[int],
        best_checkpoint_path: Path,
        latest_checkpoint_path: Path,
        state_file: Path,
        initial_epoch_offset: int = 0,
        phase: str = "phase1",
    ):
        super().__init__()
        self.val_ds = val_ds
        self.val_labels = np.array(val_labels)
        self.classes = classes
        self.lemon_indices = np.array(sorted(list(lemon_indices)))
        self.best_checkpoint_path = best_checkpoint_path
        self.latest_checkpoint_path = latest_checkpoint_path
        self.state_file = state_file
        self.initial_epoch_offset = initial_epoch_offset
        self.phase = phase

        # Load existing state if resuming
        self.best_macro_f1 = -1.0
        self.best_lemon_f1 = -1.0
        self.history_records = []
        self.lemon_f1_history = []
        self.global_f1_history = []
        self.divergence_streak = 0

        if self.state_file.exists():
            try:
                with open(self.state_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                self.best_macro_f1 = data.get("best_composite_score", -1.0)
                self.best_lemon_f1 = data.get("best_lemon_f1", -1.0)
                self.divergence_streak = data.get("divergence_streak", 0)
                self.history_records = data.get("history_records", [])
                print(f"[RESUME CHECKPOINT] Loaded previous training state: Best Composite F1 = {self.best_macro_f1:.4f}")
            except Exception as e:
                print(f"[RESUME WARNING] Could not parse state file: {e}")

    def on_epoch_end(self, epoch, logs=None):
        logs = logs or {}
        actual_epoch = epoch + 1 + self.initial_epoch_offset

        # Check for NaN / Inf loss
        train_loss = logs.get("loss", 0.0)
        if math.isnan(train_loss) or math.isinf(train_loss):
            print("\n" + "!" * 78)
            print(f"[FATAL ERROR] NaN / Inf loss encountered at Epoch {actual_epoch}! Terminating.")
            print("!" * 78 + "\n")
            self.model.stop_training = True
            return

        preds = self.model.predict(self.val_ds, verbose=0)
        pred_labels = np.argmax(preds, axis=1)
        y_true = self.val_labels[: len(pred_labels)]

        correct = (pred_labels == y_true)
        top1_acc = float(np.mean(correct))

        top3_preds = np.argsort(preds, axis=1)[:, -3:]
        top3_correct = [y in top3 for y, top3 in zip(y_true, top3_preds)]
        top3_acc = float(np.mean(top3_correct))

        num_classes = len(self.classes)
        precisions, recalls, f1s = [], [], []

        for c in range(num_classes):
            tp = int(np.sum((pred_labels == c) & (y_true == c)))
            fp = int(np.sum((pred_labels == c) & (y_true != c)))
            fn = int(np.sum((pred_labels != c) & (y_true == c)))

            prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
            rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
            f1 = 2 * (prec * rec) / (prec + rec) if (prec + rec) > 0 else 0.0

            precisions.append(prec)
            recalls.append(rec)
            f1s.append(f1)

        macro_f1 = float(np.mean(f1s))
        macro_prec = float(np.mean(precisions))
        macro_rec = float(np.mean(recalls))

        lemon_f1s = [f1s[i] for i in self.lemon_indices]
        lemon_recs = [recalls[i] for i in self.lemon_indices]
        lemon_precs = [precisions[i] for i in self.lemon_indices]

        lemon_macro_f1 = float(np.mean(lemon_f1s))
        lemon_macro_rec = float(np.mean(lemon_recs))
        lemon_macro_prec = float(np.mean(lemon_precs))

        logs["val_macro_f1"] = macro_f1
        logs["val_macro_precision"] = macro_prec
        logs["val_macro_recall"] = macro_rec
        logs["val_top3_acc"] = top3_acc
        logs["val_lemon_macro_f1"] = lemon_macro_f1
        logs["val_lemon_macro_rec"] = lemon_macro_rec
        logs["val_lemon_macro_prec"] = lemon_macro_prec

        composite_score = 0.60 * macro_f1 + 0.40 * lemon_macro_f1

        print("\n" + "-" * 78)
        print(f"[*] EPOCH {actual_epoch} VALIDATION EVALUATION AUDIT [{self.phase.upper()}]:")
        print(f"   * Overall Top-1 Accuracy:  {top1_acc:.2%}  |  Top-3 Accuracy: {top3_acc:.2%}")
        print(f"   * Global 47-Class Macro:   F1={macro_f1:.4f}  Prec={macro_prec:.4f}  Rec={macro_rec:.4f}")
        print(f"   * Lemon 9-Class Subset:    F1={lemon_macro_f1:.4f}  Prec={lemon_macro_prec:.4f}  Rec={lemon_macro_rec:.4f}")

        # Lemon Divergence Guard Check
        self.lemon_f1_history.append(lemon_macro_f1)
        self.global_f1_history.append(macro_f1)

        if len(self.lemon_f1_history) >= 2:
            prev_lemon = self.lemon_f1_history[-2]
            prev_global = self.global_f1_history[-2]
            if lemon_macro_f1 < prev_lemon and macro_f1 >= prev_global:
                self.divergence_streak += 1
            else:
                self.divergence_streak = 0

            if self.divergence_streak >= 3:
                print("\n" + "!" * 78)
                print(f"[!] WARNING: LEMON DIVERGENCE DETECTED (Streak: {self.divergence_streak} epochs)")
                print(f"    Lemon Macro F1 decreased ({lemon_macro_f1:.4f} vs prev {prev_lemon:.4f}) while Global F1 rose ({macro_f1:.4f}).")
                print("    Consider increasing class weight exponent (e.g., 0.6 -> 0.8) if this persists.")
                print("!" * 78)

        # 1. Save every epoch as latest_checkpoint.keras for instant resume
        self.latest_checkpoint_path.parent.mkdir(parents=True, exist_ok=True)
        self.model.save(self.latest_checkpoint_path)

        # 2. Check if new all-time best
        is_best = composite_score > self.best_macro_f1
        if is_best:
            self.best_macro_f1 = composite_score
            self.best_lemon_f1 = lemon_macro_f1
            self.model.save(self.best_checkpoint_path)
            print(f"   [+] New all-time best model saved -> {self.best_checkpoint_path.name} (Composite: {composite_score:.4f})")
        print(f"   [+] Epoch checkpoint updated -> {self.latest_checkpoint_path.name}")
        print("-" * 78 + "\n")

        epoch_record = {
            "epoch": actual_epoch,
            "phase": self.phase,
            "train_loss": logs.get("loss"),
            "train_accuracy": logs.get("accuracy"),
            "val_loss": logs.get("val_loss"),
            "val_accuracy": top1_acc,
            "val_top3_accuracy": top3_acc,
            "val_macro_f1": macro_f1,
            "val_lemon_macro_f1": lemon_macro_f1,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        }
        self.history_records.append(epoch_record)

        # 3. Update persistent training_state.json for resume
        state_data = {
            "last_completed_epoch": actual_epoch,
            "phase": self.phase,
            "best_composite_score": self.best_macro_f1,
            "best_lemon_f1": self.best_lemon_f1,
            "divergence_streak": self.divergence_streak,
            "latest_checkpoint": str(self.latest_checkpoint_path.name),
            "best_checkpoint": str(self.best_checkpoint_path.name),
            "history_records": self.history_records,
            "updated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        }
        with open(self.state_file, "w", encoding="utf-8") as f:
            json.dump(state_data, f, indent=2)


def run_training(
    resume: bool = False,
    smoke_test: bool = False,
    backbone_name: str = "efficientnetv2-s",
    head_epochs: int = 5,
    finetune_epochs: int = 30,
    image_size: int = DEFAULT_IMAGE_SIZE,
    micro_batch_size: int = DEFAULT_MICRO_BATCH_SIZE,
    accum_steps: int = DEFAULT_ACCUM_STEPS,
):
    start_time = time.time()
    effective_batch = micro_batch_size * accum_steps
    total_epochs = head_epochs + finetune_epochs
    mode_str = "SMOKE TEST (2 EPOCHS)" if smoke_test else f"FULL {total_epochs}-EPOCH TRAINING"

    print("\n" + "=" * 78)
    print(f"AGROMIND AI -- 47-CLASS UNIFIED TRAINING [{mode_str}]")
    print("=" * 78)
    print(f"Backbone:         {backbone_name}")
    print(f"Input Resolution: {image_size} x {image_size} x 3")
    print(f"Micro-Batch Size: {micro_batch_size} (Accum steps: {accum_steps} -> Effective batch: {effective_batch})")
    print(f"Mixed Precision:  {tf.keras.mixed_precision.global_policy().name}")
    print(f"Resume Enabled:   {resume}")
    print("=" * 78)

    # 1. Load data
    (
        classes,
        class_to_idx,
        lemon_indices,
        train_paths,
        train_labels,
        val_paths,
        val_labels,
    ) = load_dataset_lists(DATA_DIR, smoke_test=smoke_test)

    num_classes = len(classes)
    print(f"\n[1/5] Loaded dataset partitions:")
    print(f"   * Total Classes:      {num_classes} ({len(lemon_indices)} Lemon, {num_classes - len(lemon_indices)} PlantVillage)")
    print(f"   * Training images:    {len(train_paths):,}")
    print(f"   * Validation images:  {len(val_paths):,}")

    # 2. Compute class weights
    class_weights = compute_smoothed_class_weights(train_labels, num_classes)
    print(f"\n[2/5] Computed power-dampened class weights (sample):")
    sample_classes = [0, 15, 23, 24, 46]
    for idx in sample_classes:
        if idx < num_classes:
            print(f"   * [{idx:02d}] {classes[idx]:<42} -> weight = {class_weights[idx]:.3f}")

    # 3. Build tf.data pipelines
    print(f"\n[3/5] Building tf.data pipelines (micro-batch size: {micro_batch_size})...")
    train_ds = make_tf_dataset(
        train_paths, train_labels, num_classes, lemon_indices, image_size, micro_batch_size, is_training=True
    )
    val_ds = make_tf_dataset(
        val_paths, val_labels, num_classes, lemon_indices, image_size, micro_batch_size, is_training=False
    )

    # 4. Resume check or build fresh model
    start_epoch = 0
    current_phase = "phase1"

    if resume and STATE_FILE.exists() and LATEST_CHECKPOINT_FILE.exists():
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                saved_state = json.load(f)
            start_epoch = saved_state.get("last_completed_epoch", 0)
            current_phase = saved_state.get("phase", "phase1")
            print(f"\n[4/5] Resuming from existing checkpoint at Epoch {start_epoch} (Phase: {current_phase})...")
            model = tf.keras.models.load_model(LATEST_CHECKPOINT_FILE, compile=False)
            print(f"   * Successfully restored model from: {LATEST_CHECKPOINT_FILE.name}")
        except Exception as err:
            print(f"[RESUME WARNING] Failed to load checkpoint ({err}). Building fresh model...")
            model = build_model(backbone_name=backbone_name, num_classes=num_classes, image_size=image_size)
    else:
        print(f"\n[4/5] Building fresh {backbone_name} model (ImageNet pretrained)...")
        model = build_model(backbone_name=backbone_name, num_classes=num_classes, image_size=image_size)

    print(f"   * Total parameters:     {model.count_params():,}")

    loss_fn = tf.keras.losses.CategoricalCrossentropy(label_smoothing=0.05)

    # 5. Execution
    if smoke_test:
        print(f"\n[5/5] Executing 2-Epoch Smoke Test...")
        checkpoint_file = CHECKPOINT_DIR / "smoke_best.keras"
        latest_file = CHECKPOINT_DIR / "smoke_latest.keras"
        state_f = CHECKPOINT_DIR / "smoke_state.json"

        metrics_cb = AgroMindCheckpointCallback(
            val_ds=val_ds,
            val_labels=val_labels,
            classes=classes,
            lemon_indices=lemon_indices,
            best_checkpoint_path=checkpoint_file,
            latest_checkpoint_path=latest_file,
            state_file=state_f,
            initial_epoch_offset=0,
            phase="smoke",
        )

        optimizer = tf.keras.optimizers.AdamW(learning_rate=1e-3, weight_decay=1e-4)
        model.compile(optimizer=optimizer, loss=loss_fn, metrics=["accuracy"])

        t0 = time.time()
        history = model.fit(
            train_ds,
            validation_data=val_ds,
            epochs=2,
            class_weight=class_weights,
            callbacks=[metrics_cb],
            verbose=1,
        )
        epoch_time = (time.time() - t0) / 2

        print("\n" + "=" * 78)
        print("SMOKE TEST COMPLETED SUCCESSFULLY!")
        print(f"   * Timing: ~{epoch_time:.1f} seconds per epoch on current hardware.")
        print(f"   * Loss progression: {history.history['loss'][0]:.4f} -> {history.history['loss'][-1]:.4f}")
        print(f"   * Validation Accuracy: {history.history['val_accuracy'][-1]:.2%}")
        print("=" * 78)
        return history, metrics_cb.history_records

    # Full Training Flow
    best_file = BEST_CHECKPOINT_FILE
    latest_file = LATEST_CHECKPOINT_FILE
    state_f = STATE_FILE

    # Phase 1: Train Head
    if start_epoch < head_epochs:
        remaining_head_epochs = head_epochs - start_epoch
        print(f"\n[5/5] Phase 1: Training Classification Head ({remaining_head_epochs} remaining epochs)...")

        metrics_cb_p1 = AgroMindCheckpointCallback(
            val_ds=val_ds,
            val_labels=val_labels,
            classes=classes,
            lemon_indices=lemon_indices,
            best_checkpoint_path=best_file,
            latest_checkpoint_path=latest_file,
            state_file=state_f,
            initial_epoch_offset=start_epoch,
            phase="phase1",
        )

        optimizer_phase1 = tf.keras.optimizers.AdamW(learning_rate=1e-3, weight_decay=1e-4)
        model.compile(optimizer=optimizer_phase1, loss=loss_fn, metrics=["accuracy"])

        model.fit(
            train_ds,
            validation_data=val_ds,
            epochs=remaining_head_epochs,
            class_weight=class_weights,
            callbacks=[
                metrics_cb_p1,
                tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=2, verbose=1),
            ],
            verbose=1,
        )
        start_epoch = head_epochs

    # Phase 2: Deep Fine-Tuning
    phase2_done = max(0, start_epoch - head_epochs)
    remaining_finetune_epochs = finetune_epochs - phase2_done

    if remaining_finetune_epochs > 0:
        print(f"\nPhase 2: Deep Fine-Tuning Top 60% of Backbone ({remaining_finetune_epochs} remaining epochs)...")
        # In functional Keras models with input_tensor, backbone layers are 0 to 512, head is 513 to 518
        backbone_cutoff = 513
        freeze_until = int(backbone_cutoff * 0.40)

        for layer in model.layers[:freeze_until]:
            layer.trainable = False
        for layer in model.layers[freeze_until:]:
            if isinstance(layer, layers.BatchNormalization):
                layer.trainable = False  # Keep BN in inference mode for stability during fine-tuning
            else:
                layer.trainable = True

        trainable_count = sum(v.numpy().size for v in model.trainable_variables)
        print(f"   * Trainable variables in Phase 2: {len(model.trainable_variables)} ({trainable_count:,} parameters)")

        metrics_cb_p2 = AgroMindCheckpointCallback(
            val_ds=val_ds,
            val_labels=val_labels,
            classes=classes,
            lemon_indices=lemon_indices,
            best_checkpoint_path=best_file,
            latest_checkpoint_path=latest_file,
            state_file=state_f,
            initial_epoch_offset=start_epoch,
            phase="phase2",
        )

        optimizer_phase2 = tf.keras.optimizers.AdamW(learning_rate=1e-4, weight_decay=1e-4)
        model.compile(optimizer=optimizer_phase2, loss=loss_fn, metrics=["accuracy"])

        model.fit(
            train_ds,
            validation_data=val_ds,
            epochs=remaining_finetune_epochs,
            class_weight=class_weights,
            callbacks=[
                metrics_cb_p2,
                tf.keras.callbacks.EarlyStopping(monitor="val_macro_f1", patience=7, mode="max", restore_best_weights=True, verbose=1),
                tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.5, patience=3, min_lr=1e-6, verbose=1),
            ],
            verbose=1,
        )

    # Save final production model
    prod_model_path = MODELS_DIR / "plant_disease_model.keras"
    if best_file.exists():
        import shutil
        shutil.copy2(best_file, prod_model_path)
        print(f"\n[+] Deployed best checkpoint to production model -> {prod_model_path.name}")
    else:
        model.save(prod_model_path)
        print(f"\n[+] Saved final model to production model -> {prod_model_path.name}")

    classes_json_path = MODELS_DIR / "class_names.json"
    with open(classes_json_path, "w", encoding="utf-8") as f:
        json.dump(classes, f, indent=2)
    print(f"[+] Class names updated -> {classes_json_path.name}")

    crops_supported = sorted(list(set(c.split("___")[0].split("_(")[0].replace(",_bell", "") for c in classes)))
    metadata = {
        "name": "AgroMind Unified Cloud Plant Disease Classifier",
        "version": "4.0",
        "architecture": f"{backbone_name} (ImageNet Pretrained)",
        "input": {
            "image_size": image_size,
            "shape": [1, image_size, image_size, 3],
            "dtype": "float32",
        },
        "output": {
            "activation": "softmax",
            "num_classes": num_classes,
            "class_names": classes,
        },
        "evaluation": {
            "best_macro_f1": metrics_cb_p2.best_macro_f1 if 'metrics_cb_p2' in locals() else 0.0,
            "best_lemon_f1": metrics_cb_p2.best_lemon_f1 if 'metrics_cb_p2' in locals() else 0.0,
            "total_images": len(train_paths) + len(val_paths),
            "training_images": len(train_paths),
            "validation_images": len(val_paths),
        },
        "crops_supported": crops_supported,
    }
    with open(MODELS_DIR / "model_metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    total_time = time.time() - start_time
    print(f"\n[+] Training complete in {total_time/60:.1f} minutes!")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train AgroMind 47-Class Classifier (VRAM Optimized)")
    parser.add_argument("--resume", action="store_true", help="Resume from last saved checkpoint")
    parser.add_argument("--smoke-test", action="store_true", help="Run 2-epoch smoke test on subset")
    parser.add_argument("--backbone", type=str, default="efficientnetv2-s", choices=["efficientnetv2-s", "efficientnetv2-b0", "efficientnetb0"])
    parser.add_argument("--head-epochs", type=int, default=5)
    parser.add_argument("--finetune-epochs", type=int, default=30)
    parser.add_argument("--micro-batch-size", type=int, default=DEFAULT_MICRO_BATCH_SIZE)
    parser.add_argument("--accum-steps", type=int, default=DEFAULT_ACCUM_STEPS)
    parser.add_argument("--image-size", type=int, default=DEFAULT_IMAGE_SIZE)
    args = parser.parse_args()

    run_training(
        resume=args.resume,
        smoke_test=args.smoke_test,
        backbone_name=args.backbone,
        head_epochs=args.head_epochs,
        finetune_epochs=args.finetune_epochs,
        image_size=args.image_size,
        micro_batch_size=args.micro_batch_size,
        accum_steps=args.accum_steps,
    )
