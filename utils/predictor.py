import pickle
import numpy as np

from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image

# Load model
model = load_model("models/waste_classifier.keras")

# Load class labels
with open("models/class_names.pkl", "rb") as file:
    class_indices = pickle.load(file)

# Reverse dictionary
class_names = {v: k for k, v in class_indices.items()}


def predict_waste(img_path):

    img = image.load_img(
        img_path,
        target_size=(224, 224)
    )

    img_array = image.img_to_array(img)

    img_array = img_array / 255.0

    img_array = np.expand_dims(
        img_array,
        axis=0
    )

    prediction = model.predict(
        img_array,
        verbose=0
    )

    predicted_index = np.argmax(prediction)

    confidence = float(np.max(prediction) * 100)

    predicted_class = class_names[predicted_index]

    return predicted_class, confidence
