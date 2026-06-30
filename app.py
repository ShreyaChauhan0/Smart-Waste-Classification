import os

from flask import (
    Flask,
    render_template,
    request,
    jsonify
)

from utils.predictor import predict_waste
from utils.recommendations import RECOMMENDATIONS

app = Flask(__name__)

UPLOAD_FOLDER = "static/uploads"

os.makedirs(
    UPLOAD_FOLDER,
    exist_ok=True
)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER


@app.route("/")
def dashboard():
    return render_template(
        "dashboard.html"
    )


@app.route(
    "/api/predict",
    methods=["POST"]
)
def api_predict():

    if "image" not in request.files:
        return jsonify({
            "error": "No image uploaded"
        }), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify({
            "error": "No file selected"
        }), 400

    filepath = os.path.join(
        app.config["UPLOAD_FOLDER"],
        file.filename
    )

    file.save(filepath)

    prediction, confidence = predict_waste(
        filepath
    )

    recommendation = RECOMMENDATIONS[
        prediction
    ]

    return jsonify({

        "prediction":
            prediction,

        "confidence":
            round(
                confidence,
                2
            ),

        "image_url":
            "/" + filepath.replace(
                "\\",
                "/"
            ),

        "filename":
            file.filename,

        "recommendation": {

            "recyclable":
                prediction != "trash",

            "dispose":
                recommendation,

            "why":
                "Proper waste segregation improves recycling efficiency.",

            "impact":
                "Reduces landfill waste and supports sustainable recycling.",

            "color":
                "#10B981"
                }
    })


if __name__ == "__main__":
    app.run(debug=True)
