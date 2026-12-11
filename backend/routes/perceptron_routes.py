
import numpy as np

from fastapi import APIRouter, HTTPException
from threading import Lock

from algorithms.perceptron import Perceptron
from algorithms.preprocessing import load_dataset, scale_inputs

from schemas.perceptron_schema import (
    PredictionRequest,
    PredictionResponse,
    BatchPredictionRequest,
    BatchPredictionResponse,
    PlantBedResponse
)


router = APIRouter(
    prefix="/api/perceptron",
    tags=["Perceptron"]
)

model = None
training_results = None
training_lock = Lock()


# =====================================
# Evaluation Helper
# =====================================

def evaluate(model, X, y):
    predictions = model.predict(X)

    correct = int(np.sum(predictions == y))
    incorrect = len(y) - correct

    return {
        "total_samples": len(y),
        "correct_predictions": correct,
        "incorrect_predictions": incorrect,
        "accuracy": model.accuracy(X, y) * 100,
        "error_rate": model.error_rate(X, y) * 100,
        "sse": model.sse(X, y),
        "mse": model.mse(X, y)
    }


# =====================================
# 1. Train and Test
# =====================================

@router.post("/train")
def train_model():
    global model, training_results

    with training_lock:

        # Load training dataset
        X_train, y_train = load_dataset(
            "greenhouse_train.csv"
        )

        # Initialize model
        new_model = Perceptron(
            learning_rate=0.1,
            epochs=1000
        )

        # Train model
        new_model.train(X_train, y_train)

        # Evaluate training performance
        train_metrics = evaluate(
            new_model, X_train, y_train
        )

        # Load test dataset
        X_test, y_test = load_dataset(
            "greenhouse_test.csv"
        )

        # Evaluate test performance
        test_metrics = evaluate(
            new_model, X_test, y_test
        )

        results = {
            "status": "trained",
            "training": train_metrics,
            "testing": test_metrics,

            "parameters": {
                "learning_rate": new_model.learning_rate,
                "max_epochs": new_model.epochs,
                "best_epoch": new_model.best_epoch,
                "completed_epochs": len(
                    new_model.training_history
                ),
                "weights": new_model.weights.tolist(),
                "bias": float(new_model.bias)
            },

            "history": [
                {
                    "epoch": i + 1,
                    "accuracy": float(accuracy * 100),
                    "mse": float(mse)
                }
                for i, (accuracy, mse) in enumerate(
                    zip(
                        new_model.training_history,
                        new_model.error_history
                    )
                )
            ]
        }

        model = new_model
        training_results = results

        return results


# =====================================
# Prediction Helper
# =====================================

def make_prediction(current_model, readings):

    X = np.array([[
        readings.soil_moisture_pct,
        readings.air_temperature_c,
        readings.hours_since_watering
    ]])

    X_scaled = scale_inputs(X)

    weighted_sum = float(
        np.dot(X_scaled[0], current_model.weights)
        + current_model.bias
    )

    prediction = int(
        current_model.predict(X_scaled)[0]
    )

    return {
        "prediction": prediction,
        "decision": "Water" if prediction == 1 else "Skip",
        "weighted_sum": weighted_sum
    }


# =====================================
# 2. Single Prediction
# =====================================

@router.post(
    "/predict",
    response_model=PredictionResponse
)
def predict(request: PredictionRequest):

    current_model = model

    if current_model is None:
        raise HTTPException(
            status_code=400,
            detail="Train the model first."
        )

    return make_prediction(current_model, request)


# =====================================
# 3. Batch Prediction
# =====================================

@router.post(
    "/predict-batch",
    response_model=BatchPredictionResponse
)
def predict_batch(request: BatchPredictionRequest):

    current_model = model

    if current_model is None:
        raise HTTPException(
            status_code=400,
            detail="Train the model first."
        )

    results = []

    for bed in request.beds:

        result = make_prediction(current_model, bed)

        results.append(
            PlantBedResponse(
                bed_id=bed.bed_id,
                **result
            )
        )

    water_count = sum(
        item.prediction == 1 for item in results
    )

    return BatchPredictionResponse(
        predictions=results,
        total_beds=len(results),
        water_count=water_count,
        skip_count=len(results) - water_count
    )


# =====================================
# 4. Model Status
# =====================================

@router.get("/status")
def get_status():

    results = training_results

    if results is None:
        return {
            "status": "not_trained"
        }

    return results
