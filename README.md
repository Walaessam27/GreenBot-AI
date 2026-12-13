# 🌱 GreenBot AI — Intelligent Greenhouse Watering Robot

An intelligent greenhouse watering system that combines Machine Learning, route optimization, and interactive 3D visualization to automate plant irrigation.

Developed as an academic Artificial Intelligence project at An-Najah National University.

## 📖 Project Overview

GreenBot AI aims to improve greenhouse irrigation by identifying plant beds that require watering and planning an efficient route for an autonomous watering robot.

The system combines three main components:

- **Perceptron:** Classifies plant beds into Water or Skip.
- **Simulated Annealing:** Optimizes the robot's watering route from the dock and visualizes convergence.
- **3D Greenhouse Digital Twin:** Provides an interactive visualization of the greenhouse and robot operations.

## ✨ Key Features

- Interactive and responsive dashboard.
- Perceptron implemented from scratch using NumPy.
- Real-time model training and evaluation.
- Single and batch plant bed predictions.
- Interactive training accuracy and error charts.
- Visualization of learned weights and bias.
- Simulated Annealing route optimization reducing path distance by 43.45% (from 57.57 m to 32.55 m) while visualizing convergence.
- Realistic interactive 3D greenhouse environment.
- Animated watering robot and water particles.
- Multiple camera perspectives.
- Interactive plant bed sensor readings.
- RESTful API integration.
- Input validation and error handling.

## 🛠️ Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Three.js
- React Three Fiber
- React Three Drei
- Recharts
- Axios
- Lucide React

### Backend

- Python
- FastAPI
- NumPy
- Pandas
- Pydantic
- Uvicorn

### Artificial Intelligence

- Single-Layer Perceptron
- Supervised Learning
- Binary Classification
- Pocket Algorithm
- Simulated Annealing

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Greenhouse Sensor Readings] --> B[Data Preprocessing]
    B --> C[Perceptron Classifier]
    C --> D{Watering Decision}
    D -->|Water +1| E[Selected Plant Beds]
    D -->|Skip -1| F[Exclude Plant Bed]
    E --> G[Simulated Annealing Route Optimization]
    G --> H[Optimized Watering Route]
    H --> I[3D Greenhouse Robot]
    I --> J[Watering Mission]
```

## 📊 Dataset

The system uses simulated greenhouse sensor readings provided in two CSV files.

| Dataset | Number of Samples |
|---|---:|
| Training Dataset | 800 |
| Testing Dataset | 200 |
| Total | 1000 |

### Input Features

| Feature | Range | Unit |
|---|---|---|
| Soil Moisture | 0–100 | % |
| Air Temperature | 10–45 | °C |
| Hours Since Watering | 0–120 | Hours |

### Target Labels

| Label | Decision |
|---|---|
| +1 | Water |
| -1 | Skip |

## 🔄 Data Preprocessing

All input features are normalized to the range [0, 1] before training and prediction.

```math
x_1 = \frac{soil\_moisture}{100}
```

```math
x_2 = \frac{air\_temperature - 10}{35}
```

```math
x_3 = \frac{hours\_since\_watering}{120}
```

The same normalization process is applied to training data, testing data, and user-provided sensor readings.

## 🧠 Perceptron Model

The Perceptron is implemented from scratch without using pre-built machine learning classifiers.

The model consists of:

- Three input features.
- Three trainable weights.
- One trainable bias.
- A weighted sum function.
- A binary step activation function.

### Weighted Sum

```math
z = w_1x_1 + w_2x_2 + w_3x_3 + b
```

### Activation Function

```math
\hat{y} =
\begin{cases}
+1 & z \geq 0 \\
-1 & z < 0
\end{cases}
```

### Weight Update Rule

When a sample is incorrectly classified:

```math
w_i \leftarrow w_i + \eta y x_i
```

```math
b \leftarrow b + \eta y
```

Where:

- η represents the learning rate.
- y represents the actual target label.
- x represents the normalized input features.

### Training Configuration

| Parameter | Value |
|---|---:|
| Learning Rate | 0.1 |
| Maximum Epochs | 1000 |
| Random Seed | 42 |
| Initial Weights | 0 |
| Initial Bias | 0 |
| Data Shuffling | Enabled |
| Best Epoch | 534 |

The Pocket Algorithm retains the weights and bias associated with the highest training accuracy.

## 🎯 Learned Model Parameters

| Parameter | Value |
|---|---:|
| Soil Moisture Weight | -7.6487 |
| Air Temperature Weight | 1.506 |
| Hours Since Watering Weight | 1.43625 |
| Bias | 1.7 |

The final decision function is:

```math
z = -7.6487x_1 + 1.506x_2 + 1.43625x_3 + 1.7
```

The learned weights indicate that higher soil moisture reduces the tendency to predict watering, while higher temperatures and longer periods without watering increase it.

## 📈 Model Performance

| Evaluation Metric | Training | Testing |
|---|---:|---:|
| Total Samples | 800 | 200 |
| Correct Predictions | 789 | 195 |
| Incorrect Predictions | 11 | 5 |
| Accuracy | 98.625% | 97.5% |
| Error Rate | 1.375% | 2.5% |
| SSE | 44 | 20 |
| MSE | 0.055 | 0.1 |

The model achieved a testing accuracy of **97.5%** on unseen data.

The generalization gap between training and testing accuracy is only 1.125 percentage points, indicating good generalization on the supplied simulated dataset.

### Route Optimization Performance (Simulated Annealing)

- **Route Distance Reduction:** **43.45%** (reduced from **57.57 m** to **32.55 m** from the dock) while visualizing convergence.

## 🤖 Greenhouse Digital Twin

The application includes an interactive 3D greenhouse environment designed to visualize the robot's watering operations.

Features include:

- Realistic greenhouse structure.
- Interactive plant beds.
- Autonomous robot visualization.
- Animated watering operations.
- Camera controls.
- Plant sensor inspection.
- Water and Skip classification indicators.
- Mission progress visualization.
- Optimized route execution and convergence visualization.

The greenhouse uses real Perceptron predictions to identify plant beds requiring watering and Simulated Annealing route optimization to compute cost-efficient watering paths from the dock.

## 🔌 API Documentation

The backend exposes the following REST API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/perceptron/train | Train and test the model |
| POST | /api/perceptron/predict | Predict a single plant bed |
| POST | /api/perceptron/predict-batch | Predict multiple plant beds |
| GET | /api/perceptron/status | Retrieve model status |

### Example Prediction Request

```json
{
  "soil_moisture_pct": 20,
  "air_temperature_c": 35,
  "hours_since_watering": 80
}
```

### Example Prediction Response

```json
{
  "prediction": 1,
  "decision": "Water",
  "weighted_sum": 2.203474285714126
}
```

Interactive API documentation is available at:

http://127.0.0.1:8000/docs

## 📁 Project Structure

```text
Greenhouse-Robot/
│
├── backend/
│   ├── algorithms/
│   │   ├── __init__.py
│   │   ├── preprocessing.py
│   │   └── perceptron.py
│   ├── data/
│   │   ├── greenhouse_train.csv
│   │   └── greenhouse_test.csv
│   ├── routes/
│   │   ├── __init__.py
│   │   └── perceptron_routes.py
│   ├── schemas/
│   │   ├── __init__.py
│   │   └── perceptron_schema.py
│   ├── evaluate_model.py
│   ├── requirements.txt
│   └── main.py
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Python 3
- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Walaessam27/GreenBot-AI.git
cd GreenBot-AI
```

### 2. Backend Setup

```bash
cd backend

python3 -m venv venv

source venv/bin/activate

pip install -r requirements.txt

python -m uvicorn main:app --reload
```

For Windows, activate the virtual environment using:

```bash
venv\Scripts\activate
```

The backend runs at:

http://127.0.0.1:8000

### 3. Frontend Setup

Open a separate terminal from the project root:

```bash
cd frontend

npm install

npm run dev
```

The frontend runs at:

http://localhost:5173

### 4. Using the Application

1. Open the frontend dashboard.
2. Navigate to the Perceptron page.
3. Click Train and Test.
4. Explore the model performance and training charts.
5. Enter plant sensor readings.
6. Click Predict to obtain a watering decision.
7. Open the 3D Greenhouse page.
8. Analyze plant beds and explore the interactive environment.

Both the frontend and backend servers must remain running.

The trained model is currently stored in memory and must be retrained after restarting the backend.

## 📸 Application Screenshots

Screenshots of the dashboard, prediction interface, and 3D greenhouse will be added here.

## 📌 Project Status

- [x] Dataset preprocessing
- [x] Perceptron implementation
- [x] Model training and evaluation
- [x] REST API development
- [x] Single and batch predictions
- [x] Interactive dashboard
- [x] Frontend and backend integration
- [x] 3D greenhouse visualization
- [x] Simulated Annealing integration
- [x] Optimized robot route execution
- [x] Final end-to-end system testing

## 🔮 Future Improvements

- Persistent model storage.
- Integration with physical IoT sensors.
- Real-time greenhouse monitoring.
- Physical autonomous robot integration.
- Water consumption optimization.
- Support for multiple greenhouse environments.

## 👩‍💻 Authors

**Rawan Zanabeet**

Master's Student in Artificial Intelligence  
An-Najah National University

Responsibilities:

- Perceptron implementation.
- Data preprocessing.
- Model training and evaluation.
- Backend API development.
- Frontend dashboard development.
- Interactive 3D greenhouse visualization.

**Walaa Issam Ashqar**

Master's Student in Artificial Intelligence  
An-Najah National University

Responsibilities:

- Simulated Annealing algorithm.
- Watering route optimization
-  convergence visualization.

## 🎓 Academic Purpose

This project was developed for educational and academic purposes to demonstrate the practical application of supervised machine learning, optimization algorithms, software engineering, and interactive 3D visualization.

---

🌱 GreenBot AI — Intelligent Decisions. Efficient Irrigation.
