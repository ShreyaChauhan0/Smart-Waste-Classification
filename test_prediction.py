from utils.predictor import predict_waste
from utils.recommendations import RECOMMENDATIONS

image_path = "test_images/sample.jpg"

prediction, confidence = predict_waste(image_path)

print(f"\nPrediction : {prediction}")
print(f"Confidence : {confidence:.2f}%")

print(
    f"Recommendation : "
    f"{RECOMMENDATIONS[prediction]}"
)
