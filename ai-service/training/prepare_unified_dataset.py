"""Unified Dataset Preparation & Verification Script
===================================================
Merges PlantVillage (38 classes) and Custom Lemon (9 classes) into a 
unified 47-class dataset with 70/15/15 train/validation/test split.

Optimized with multi-threaded verification and fast parallel file copying.
"""

import csv
import json
import os
import random
import shutil
import sys
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

PV_DIR = ROOT / "dataset" / "plantvillage dataset" / "color"
LEMON_DIR = ROOT / "dataset" / "lemon"
OUTPUT_DIR = ROOT / "data" / "processed" / "unified_dataset"

SEED = 42
TRAIN_RATIO = 0.70
VAL_RATIO = 0.15
TEST_RATIO = 0.15

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".JPG", ".JPEG", ".PNG"}

LEMON_CLASS_MAPPING = {
    "Anthracnose": "Lemon___Anthracnose",
    "Bacterial Blight": "Lemon___Bacterial_Blight",
    "Citrus Canker": "Lemon___Citrus_Canker",
    "Curl Virus": "Lemon___Curl_Virus",
    "Deficiency Leaf": "Lemon___Deficiency_Leaf",
    "Dry Leaf": "Lemon___Dry_Leaf",
    "Healthy Leaf": "Lemon___healthy",  # Lowercase healthy as requested
    "Sooty Mould": "Lemon___Sooty_Mould",
    "Spider Mites": "Lemon___Spider_Mites",
}


def verify_single_file(item: tuple[Path, str]) -> tuple[Path, str, bool, str]:
    """Verify image integrity quickly."""
    file_path, class_name = item
    try:
        # Check size > 0
        if file_path.stat().st_size == 0:
            return file_path, class_name, False, "Zero byte file"
        with Image.open(file_path) as img:
            img.verify()
        return file_path, class_name, True, ""
    except Exception as exc:
        return file_path, class_name, False, str(exc)


def copy_worker(item):
    """Worker to copy a single file and return manifest row."""
    src, dst, class_name, split = item
    try:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        size = dst.stat().st_size
        return {
            "class_name": class_name,
            "split": split,
            "filename": dst.name,
            "source_path": str(src),
            "destination_path": str(dst.relative_to(ROOT)),
            "size_bytes": size,
            "success": True,
        }
    except Exception as e:
        return {
            "class_name": class_name,
            "split": split,
            "filename": src.name,
            "source_path": str(src),
            "destination_path": "",
            "size_bytes": 0,
            "success": False,
            "error": str(e),
        }


def run_preparation():
    start_time = time.time()
    print("=" * 70, flush=True)
    print("AGROMIND UNIFIED DATASET MERGE & AUDIT PIPELINE", flush=True)
    print("=" * 70, flush=True)
    print(f"PlantVillage source: {PV_DIR}", flush=True)
    print(f"Lemon source:        {LEMON_DIR}", flush=True)
    print(f"Destination:         {OUTPUT_DIR}", flush=True)
    print(f"Split Ratios:        Train {TRAIN_RATIO*100:.0f}% | Val {VAL_RATIO*100:.0f}% | Test {TEST_RATIO*100:.0f}%", flush=True)
    print("=" * 70, flush=True)

    if not PV_DIR.exists():
        raise FileNotFoundError(f"PlantVillage color directory not found at: {PV_DIR}")
    if not LEMON_DIR.exists():
        raise FileNotFoundError(f"Lemon directory not found at: {LEMON_DIR}")

    # Gather all file candidates
    print("\n[1/4] Scanning directories for image files...", flush=True)
    candidates: list[tuple[Path, str]] = []

    # 1. PlantVillage classes
    pv_folders = sorted([d for d in PV_DIR.iterdir() if d.is_dir()])
    for folder in pv_folders:
        class_name = folder.name
        for p in folder.iterdir():
            if p.is_file() and p.suffix in IMAGE_EXTENSIONS:
                candidates.append((p, class_name))

    # 2. Lemon classes
    lemon_folders = sorted([d for d in LEMON_DIR.iterdir() if d.is_dir()])
    for folder in lemon_folders:
        raw_name = folder.name
        class_name = LEMON_CLASS_MAPPING.get(raw_name, f"Lemon___{raw_name.replace(' ', '_')}")
        for p in folder.iterdir():
            if p.is_file() and p.suffix in IMAGE_EXTENSIONS:
                candidates.append((p, class_name))

    print(f"  Found {len(candidates)} total image files across 47 class folders.", flush=True)
    print("  Verifying image integrity in parallel (32 threads)...", flush=True)

    class_images: dict[str, list[Path]] = {}
    corrupt_files: list[dict] = []

    with ThreadPoolExecutor(max_workers=32) as executor:
        futures = [executor.submit(verify_single_file, item) for item in candidates]
        for f in as_completed(futures):
            file_path, class_name, is_valid, err_msg = f.result()
            if is_valid:
                class_images.setdefault(class_name, []).append(file_path)
            else:
                corrupt_files.append({"source": str(file_path), "class": class_name, "reason": err_msg})

    all_classes = sorted(class_images.keys())
    total_valid_images = sum(len(imgs) for imgs in class_images.values())

    print(f"  Validation complete: {total_valid_images} valid images, {len(corrupt_files)} corrupt images skipped.", flush=True)

    # [2/4] Split into train, val, test
    print("\n[2/4] Partitioning into Train (70%), Val (15%), Test (15%) with fixed seed 42...", flush=True)
    rng = random.Random(SEED)
    copy_tasks = []
    split_counts = {"train": Counter(), "validation": Counter(), "test": Counter()}

    for class_name in all_classes:
        images = sorted(class_images[class_name])
        shuffled = images[:]
        rng.shuffle(shuffled)

        n = len(shuffled)
        n_train = int(n * TRAIN_RATIO)
        n_val = int(n * VAL_RATIO)

        train_imgs = shuffled[:n_train]
        val_imgs = shuffled[n_train:n_train + n_val]
        test_imgs = shuffled[n_train + n_val:]

        split_counts["train"][class_name] = len(train_imgs)
        split_counts["validation"][class_name] = len(val_imgs)
        split_counts["test"][class_name] = len(test_imgs)

        for img in train_imgs:
            dst = OUTPUT_DIR / "train" / class_name / img.name
            copy_tasks.append((img, dst, class_name, "train"))
        for img in val_imgs:
            dst = OUTPUT_DIR / "validation" / class_name / img.name
            copy_tasks.append((img, dst, class_name, "validation"))
        for img in test_imgs:
            dst = OUTPUT_DIR / "test" / class_name / img.name
            copy_tasks.append((img, dst, class_name, "test"))

    # [3/4] Copy files in parallel
    print(f"\n[3/4] Copying {len(copy_tasks)} files to unified structure in parallel (32 threads)...", flush=True)
    manifest_rows = []
    errors = []

    with ThreadPoolExecutor(max_workers=32) as executor:
        futures = [executor.submit(copy_worker, task) for task in copy_tasks]
        for f in as_completed(futures):
            res = f.result()
            if res["success"]:
                manifest_rows.append(res)
            else:
                errors.append(res)

    print(f"  Successfully copied {len(manifest_rows)} files.", flush=True)
    if errors:
        print(f"  Encountered {len(errors)} copy errors!", flush=True)

    # Sort manifest for deterministic output
    manifest_rows.sort(key=lambda r: (r["class_name"], r["split"], r["filename"]))

    # [4/4] Write dataset_manifest.csv and dataset_report.json
    print("\n[4/4] Generating dataset_manifest.csv & dataset_report.json...", flush=True)

    manifest_file = OUTPUT_DIR / "dataset_manifest.csv"
    manifest_file.parent.mkdir(parents=True, exist_ok=True)
    with open(manifest_file, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["class_name", "split", "filename", "size_bytes", "source_path", "destination_path"],
            extrasaction="ignore"
        )
        writer.writeheader()
        writer.writerows(manifest_rows)

    # Class imbalance statistics
    train_totals = [split_counts["train"][c] for c in all_classes]
    class_totals = [len(class_images[c]) for c in all_classes]

    crops_count = len(set(c.split("___")[0].split("_(")[0].replace(",_bell", "") for c in all_classes))

    report = {
        "dataset_name": "AgroMind Unified PlantVillage + Custom Lemon Dataset",
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "total_classes": len(all_classes),
        "total_crops": crops_count,
        "total_images": total_valid_images,
        "corrupt_images_skipped": len(corrupt_files),
        "corrupt_details": corrupt_files,
        "split_ratios": {
            "train": TRAIN_RATIO,
            "validation": VAL_RATIO,
            "test": TEST_RATIO,
        },
        "split_totals": {
            "train": sum(split_counts["train"].values()),
            "validation": sum(split_counts["validation"].values()),
            "test": sum(split_counts["test"].values()),
        },
        "imbalance_metrics": {
            "min_class_images": min(class_totals),
            "max_class_images": max(class_totals),
            "median_class_images": sorted(class_totals)[len(class_totals) // 2],
            "imbalance_ratio": round(max(class_totals) / min(class_totals), 2),
            "min_class_name": all_classes[class_totals.index(min(class_totals))],
            "max_class_name": all_classes[class_totals.index(max(class_totals))],
        },
        "classes": all_classes,
        "per_class_summary": {
            c: {
                "total": len(class_images[c]),
                "train": split_counts["train"][c],
                "validation": split_counts["validation"][c],
                "test": split_counts["test"][c],
                "source_dataset": "Lemon" if c.startswith("Lemon___") else "PlantVillage",
            }
            for c in all_classes
        },
    }

    report_file = OUTPUT_DIR / "dataset_report.json"
    with open(report_file, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    elapsed = time.time() - start_time
    print(f"\nCompleted in {elapsed:.2f} seconds!", flush=True)
    print(f"Manifest written to: {manifest_file.relative_to(ROOT)}", flush=True)
    print(f"Report written to:   {report_file.relative_to(ROOT)}", flush=True)


if __name__ == "__main__":
    run_preparation()
