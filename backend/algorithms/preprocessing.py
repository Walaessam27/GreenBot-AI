import numpy as np
import pandas as pd
from pathlib import Path


DATA_DIR = Path(__file__).resolve().parent.parent / "data"

FEATURES = [
    "soil_moisture_pct",
    "air_temperature_c",
    "hours_since_watering"
]


def scale_inputs(X):
    X = np.array(X, dtype=float).copy()

    X[:, 0] = X[:, 0] / 100
    X[:, 1] = (X[:, 1] - 10) / 35
    X[:, 2] = X[:, 2] / 120

    return X


def load_dataset(filename):
    data = pd.read_csv(DATA_DIR / filename)

    X = data[FEATURES].to_numpy(dtype=float)
    y = data["water_label"].to_numpy(dtype=int)

    return scale_inputs(X), y
