from io import BytesIO

import numpy as np
from fastapi import UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

try:
    from pillow_heif import register_heif_opener

    register_heif_opener()
except ImportError:  # pragma: no cover - optional format support
    pass


ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
}
MAX_IMAGE_BYTES = 8 * 1024 * 1024


class ImageValidationError(ValueError):
    """Raised when the uploaded image cannot be used for prediction."""


async def read_image_upload(
    file: UploadFile,
    max_image_bytes: int = MAX_IMAGE_BYTES,
    allowed_content_types: set[str] | None = None,
) -> bytes:
    content_types = allowed_content_types or ALLOWED_CONTENT_TYPES
    if file.content_type not in content_types:
        raise ImageValidationError(
            f"Unsupported file type '{file.content_type}'. Upload JPEG, PNG, WebP, HEIC, or HEIF."
        )

    payload = await file.read()
    if not payload:
        raise ImageValidationError("Uploaded image is empty.")
    if len(payload) > max_image_bytes:
        max_mb = max_image_bytes / (1024 * 1024)
        raise ImageValidationError(f"Image is too large. Maximum size is {max_mb:g} MB.")

    return payload


def load_pil_image(image_bytes: bytes) -> Image.Image:
    try:
        image = Image.open(BytesIO(image_bytes))
        image.load()
        image = ImageOps.exif_transpose(image)
        return image.convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise ImageValidationError("Could not read the uploaded image.") from exc


def _normalize_brightness(image: Image.Image, target_brightness: float = 150.0) -> Image.Image:
    """Gamma-correct dark real-world photos to match training image brightness.

    Training images average ~150 brightness. Phone photos in natural light
    average ~80-100. This gap causes wrong predictions. We apply gamma
    correction only when the image is darker than the training range so that
    already-bright images are untouched.
    """
    arr = np.asarray(image, dtype=np.float32)
    current = arr.mean()
    if current >= 120:  # already in training range, skip
        return image
    # gamma < 1 brightens: output = (input/255)^gamma * 255
    gamma = np.log(target_brightness / 255.0) / np.log(current / 255.0)
    gamma = float(np.clip(gamma, 0.3, 0.9))  # keep correction reasonable
    lut = np.array([(i / 255.0) ** gamma * 255.0 for i in range(256)], dtype=np.uint8)
    corrected = Image.fromarray(np.take(lut, np.asarray(image)).astype(np.uint8))
    return corrected


def preprocess_leaf_image(image_bytes: bytes, image_size: int) -> tuple[np.ndarray, dict]:
    """Convert raw bytes into a normalized TensorFlow-ready batch tensor."""

    image = load_pil_image(image_bytes)
    original_width, original_height = image.size

    # Brighten dark real-world phone photos to match training image conditions
    image = _normalize_brightness(image)

    resized = ImageOps.fit(
        image,
        (image_size, image_size),
        method=Image.Resampling.BILINEAR,
        centering=(0.5, 0.5),
    )

    # IMPORTANT: Do NOT normalize here (no /255.0).
    # The model contains an internal Rescaling layer that does:
    #   pixel / 127.5 - 1  →  maps [0, 255] to [-1, +1]
    # Pre-dividing by 255 would feed [0, 1] into that layer, producing
    # all values near -1.0 and completely destroying predictions.
    array = np.asarray(resized, dtype=np.float32)  # Keep raw [0, 255] range
    batch = np.expand_dims(array, axis=0)

    metadata = {
        "original_width": original_width,
        "original_height": original_height,
        "model_width": image_size,
        "model_height": image_size,
        "channels": 3,
        "preprocessing": {
            "orientation": "exif_transposed",
            "color_mode": "RGB",
            "resize": "center_crop",
            "normalization": "raw_0_to_255_model_rescales_internally",
            "batch_shape": [1, image_size, image_size, 3],
        },
    }

    return batch, metadata
