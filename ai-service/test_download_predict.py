import urllib.request
from pathlib import Path
import json

# Download the image from Scan 5
image_url = "https://res.cloudinary.com/deoyciadj/image/upload/v1782215428/agromind/crop-scans/ml8jeybjkpnyueezhyz1.jpg"
temp_image_path = Path("temp_scan.jpg")

print(f"Downloading image from {image_url}...")
urllib.request.urlretrieve(image_url, temp_image_path)
print("Image downloaded.")

# Run prediction using the model
from training.predict_image import predict_image
from app.core.config import get_settings

settings = get_settings()

print("Running local prediction on downloaded image...")
try:
    result = predict_image(
        image_path=temp_image_path,
        model_path=settings.ai_model_path,
        class_names_path=settings.ai_class_names_path,
        metadata_path=settings.ai_model_metadata_path,
        image_size=settings.image_size,
        top_k=settings.top_k_predictions
    )
    print("Prediction Result:")
    print(json.dumps(result, indent=2))
except Exception as e:
    print(f"Prediction failed: {e}")
