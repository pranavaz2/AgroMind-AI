import tensorflow as tf
from tensorflow.keras.preprocessing import image
import numpy as np
import json

# Load model
model = tf.keras.models.load_model("models/best_model_v3.keras")

# Load class names
with open("models/class_names.json", "r") as f:
    class_names = json.load(f)

def predict_image(img_path, img_size=256):
    img = image.load_img(img_path, target_size=(img_size, img_size))
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)

    preds = model.predict(img_array, verbose=0)[0]
    top3_idx = preds.argsort()[-3:][::-1]

    print(f"\nImage: {img_path}")
    for idx in top3_idx:
        print(f"  {class_names[idx]}: {preds[idx]*100:.2f}%")

if __name__ == "__main__":
    predict_image("test_images/your_test_photo.jpg")