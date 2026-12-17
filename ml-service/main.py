
from pathlib import Path

import joblib
import pandas as pd
import shap

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field


# =====================================================
# 1. INITIALIZE FASTAPI
# =====================================================

app = FastAPI(
    title="Government Scheme Gap Detector",
    description="ML prediction and SHAP explanation service",
    version="1.0.0"
)


# =====================================================
# 2. LOAD TRAINED MODEL AND SHAP BACKGROUND
# =====================================================

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR
    / "models"
    / "government_scheme_gap_logistic_model.joblib"
)

SHAP_BACKGROUND_PATH = (
    BASE_DIR
    / "models"
    / "government_scheme_gap_shap_background.joblib"
)

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Model not found: {MODEL_PATH}"
    )

if not SHAP_BACKGROUND_PATH.exists():
    raise FileNotFoundError(
        f"SHAP background not found: {SHAP_BACKGROUND_PATH}"
    )

# Load complete trained pipeline
model = joblib.load(MODEL_PATH)

# Load representative training records
shap_background = joblib.load(SHAP_BACKGROUND_PATH)

# Validate expected model structure
if not hasattr(model, "named_steps"):
    raise RuntimeError("Loaded model is not a valid sklearn Pipeline.")

if not all(
    name in model.named_steps
    for name in ["preprocessor", "classifier"]
):
    raise RuntimeError(
        "Model must contain preprocessor and classifier steps."
    )

preprocessor = model.named_steps["preprocessor"]
classifier = model.named_steps["classifier"]


# =====================================================
# 3. CITIZEN INPUT VALIDATION
# =====================================================

class CitizenData(BaseModel):

    age: float = Field(ge=60, le=120)

    mpce_amount: float = Field(ge=0)

    living_arrangements: str

    residence: str

    we001: str

    we004: str


# =====================================================
# 4. PREPARE CITIZEN INPUT
# =====================================================

def prepare_input(citizen: CitizenData):

    return pd.DataFrame([{
        "dm005": citizen.age,
        "mpce_amount": citizen.mpce_amount,
        "living_arrangements": citizen.living_arrangements,
        "residence": citizen.residence,
        "we001": citizen.we001,
        "we004": citizen.we004
    }])


# =====================================================
# 5. HEALTH ENDPOINT
# =====================================================

@app.get("/api/health")
def health_check():

    return {
        "status": "success",
        "message": "ML service is running"
    }


# =====================================================
# 6. MODEL STATUS ENDPOINT
# =====================================================

@app.get("/api/model/status")
def model_status():

    return {
        "status": "loaded",
        "model": "Logistic Regression",
        "model_file": MODEL_PATH.name,
        "shap_background_loaded": True,
        "shap_background_records": len(shap_background),
        "features": [
            "dm005",
            "mpce_amount",
            "living_arrangements",
            "residence",
            "we001",
            "we004"
        ]
    }


# =====================================================
# 7. PREDICTION ENDPOINT
# =====================================================

@app.post("/api/predict")
def predict(citizen: CitizenData):

    try:

        input_data = prepare_input(citizen)

        # Predict class
        prediction = int(
            model.predict(input_data)[0]
        )

        # Get administrative barrier probability
        probability = float(
            model.predict_proba(input_data)[0][1]
        )

        return {
            "success": True,

            "prediction": {
                "prediction": prediction,

                "prediction_label": (
                    "Administrative Barrier"
                    if prediction == 1
                    else "Pension Received"
                ),

                "barrier_probability": round(
                    probability, 4
                ),

                "interpretation": (
                    "Survey-defined administrative-barrier "
                    "prediction. This is not a legal eligibility "
                    "decision or confirmation of welfare exclusion."
                )
            }
        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =====================================================
# 8. SHAP EXPLANATION ENDPOINT
# =====================================================

@app.post("/api/explain")
def explain(citizen: CitizenData):

    try:

        input_data = prepare_input(citizen)

        # Transform citizen data
        transformed_data = preprocessor.transform(
            input_data
        )

        # Transform representative SHAP background
        background_transformed = preprocessor.transform(
            shap_background
        )

        # Get transformed feature names
        feature_names = (
            preprocessor.get_feature_names_out()
        )

        # Convert background into DataFrame
        background = pd.DataFrame(
            background_transformed,
            columns=feature_names
        )

        # Create SHAP Linear Explainer
        explainer = shap.LinearExplainer(
            classifier,
            background
        )

        # Calculate SHAP values
        shap_values = explainer(
            transformed_data
        )

        values = shap_values.values[0]

        # Prepare feature contributions
        contributions = []

        for name, value in zip(
            feature_names,
            values
        ):

            contributions.append({

                "feature": str(name),

                "shap_value": round(
                    float(value), 4
                )

            })

        # Sort by absolute SHAP contribution
        contributions.sort(
            key=lambda item: abs(
                item["shap_value"]
            ),
            reverse=True
        )

        # Get prediction
        prediction = int(
            model.predict(input_data)[0]
        )

        return {

            "status": "success",

            "explanation_type": "SHAP Linear Explanation",

            "predicted_category": (
                "Administrative Barrier"
                if prediction == 1
                else "Pension Received"
            ),

            "base_value": round(
                float(shap_values.base_values[0]), 4
            ),

            "contributions": contributions,

            "interpretation": (
                "Positive SHAP values push the model output "
                "toward the administrative-barrier class. "
                "Negative values push it away. These values "
                "represent model contributions, not causal effects."
            ),

            "warning": (
                "Explanations use representative survey records "
                "as the background reference. They describe model "
                "behaviour, not legal eligibility."
            )

        }

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )
