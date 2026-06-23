import tensorflow as tf
import json
import numpy as np

model_path = "models/plant_disease_model.keras"
class_names_path = "models/class_names.json"

try:
    print("Loading model...")
    model = tf.keras.models.load_model(model_path, compile=False)
    print("Model loaded successfully.")
    model.summary()
    
    print("\nLoading class names...")
    with open(class_names_path, "r") as f:
        classes = json.load(f)
    print(f"Loaded {len(classes)} classes:")
    for idx, c in enumerate(classes):
        print(f"  [{idx}] {c}")
        
    # Check outputs
    output_shape = model.output_shape
    print(f"\nModel output shape: {output_shape}")
    
except Exception as e:
    print(f"Error: {e}")
