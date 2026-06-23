"""
Dataset Preprocessor
====================
Resizes and brightness-normalizes all images in the lemon dataset
so training images and real-world phone photos are visually consistent.

Run this ONCE before retraining whenever new real-world photos are added.

Usage:
    cd ai-service
    .venv\Scripts\python training/preprocess_dataset.py
"""

import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
LEMON_DIR = ROOT / "dataset" / "lemon"

TARGET_SIZE = 1000          # resize to 1000x1000 (matches original dataset)
TARGET_BRIGHTNESS = 150.0   # target brightness to match dataset images
DARK_THRESHOLD = 110        # images darker than this get brightened


def normalize_brightness(img: Image.Image) -> Image.Image:
    arr = np.asarray(img, dtype=np.float32)
    current = arr.mean()
    if current >= DARK_THRESHOLD:
        return img
    gamma = np.log(TARGET_BRIGHTNESS / 255.0) / np.log(current / 255.0)
    gamma = float(np.clip(gamma, 0.2, 0.85))
    lut = np.array([(i / 255.0) ** gamma * 255.0 for i in range(256)], dtype=np.uint8)
    return Image.fromarray(np.take(lut, np.asarray(img)).astype(np.uint8))


def preprocess_image(img_path: Path) -> bool:
    try:
        img = Image.open(img_path).convert("RGB")
        w, h = img.size

        # Skip if already the right size and brightness
        arr = np.asarray(img, dtype=np.float32)
        already_sized = (w == TARGET_SIZE and h == TARGET_SIZE)
        already_bright = arr.mean() >= DARK_THRESHOLD
        if already_sized and already_bright:
            return False  # no change needed

        # Resize to square 1000x1000
        img = ImageOps.fit(img, (TARGET_SIZE, TARGET_SIZE),
                           method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))

        # Normalize brightness
        img = normalize_brightness(img)

        img.save(img_path, "JPEG", quality=92)
        return True
    except Exception as e:
        print(f"  SKIP {img_path.name}: {e}")
        return False


def main():
    total_processed = 0
    total_skipped = 0

    for cls_dir in sorted(LEMON_DIR.iterdir()):
        if not cls_dir.is_dir():
            continue

        images = [p for p in cls_dir.iterdir()
                  if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".bmp", ".heic"}]

        changed = 0
        for img_path in images:
            if preprocess_image(img_path):
                changed += 1
            else:
                total_skipped += 1

        total_processed += changed
        print(f"  {cls_dir.name:20s}: {len(images):3d} images  |  {changed:3d} resized/brightened")

    print(f"\nDone. {total_processed} images preprocessed, {total_skipped} already correct.")
    print("Now run: .venv\\Scripts\\python training/retrain_with_lemon.py")


if __name__ == "__main__":
    print("=" * 55)
    print("AgroMind Dataset Preprocessor")
    print(f"Target size      : {TARGET_SIZE}x{TARGET_SIZE}")
    print(f"Target brightness: {TARGET_BRIGHTNESS}")
    print(f"Dark threshold   : images below {DARK_THRESHOLD} will be brightened")
    print("=" * 55)
    print()
    main()
