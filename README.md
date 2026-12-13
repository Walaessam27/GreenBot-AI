# 🌱 GreenBot AI — Intelligent Greenhouse Watering Robot

An intelligent greenhouse watering system that combines Machine Learning, route optimization, and interactive 3D visualization to automate plant irrigation.

Developed as an academic Artificial Intelligence project at An-Najah National University.

## 📖 Project Overview

GreenBot AI aims to improve greenhouse irrigation by identifying plant beds that require watering and planning an efficient route for an autonomous watering robot.

The system combines three main components:

- **Perceptron:** Classifies plant beds into Water or Skip.
- **Simulated Annealing:** Optimizes the robot's round-trip watering route from the dock `(0, 0)` and visualizes search convergence.
- **3D Greenhouse Digital Twin:** Provides an interactive visualization of the greenhouse and robot operations.

## ✨ Key Features

- Interactive and responsive dashboard.
- Perceptron implemented from scratch using NumPy.
- Real-time model training and evaluation.
- Single and batch plant bed predictions.
- Interactive training accuracy and error charts.
- Visualization of learned weights and bias.
- Simulated Annealing route optimization reducing path distance by 43.45% (from 57.57 m to 32.55 m) on the 8-bed greenhouse sample while visualizing convergence.
- Interactive `x–y` route map distinguishing Dock, Water, and Skip beds with ordered stop sequences.
- Editable search parameters and custom/preset plant bed management.
- Realistic interactive 3D greenhouse environment.
- Animated watering robot and water particles.
- Multiple camera perspectives.
- Interactive plant bed sensor readings.
- RESTful API integration with strict input validation and error handling.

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
- Simulated Annealing (TSP Route Optimization)

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Greenhouse Sensor Readings] --> B[Data Preprocessing]
    B --> C[Perceptron Classifier]
    C --> D{Watering Decision}
    D -->|Water +1| E[Selected Plant Beds]
    D -->|Skip -1| F[Exclude Plant Bed]
    E --> G[Simulated Annealing Route Optimization]
    G --> H[Optimized Watering Route & Convergence Plot]
    D --> I[3D Greenhouse Digital Twin]
    I --> J[Watering Mission Visualization]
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

## 🔥 Simulated Annealing Route Optimization

Once the Perceptron classifies each plant bed, only beds predicted as **Water (`+1`)** are included in the watering trip. Beds predicted as **Skip (`-1`)** are excluded from the tour and plotted separately on the map.

The route planner solves a closed-loop **Traveling Salesman Problem (TSP)** starting and ending at the docking station at `(0, 0)`.

### Route Cost & Savings Formulation

The Euclidean distance between any two stops $A(x_A, y_A)$ and $B(x_B, y_B)$ is:

```math
d(A, B) = \sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}
```

For an ordered sequence of $k$ Water beds $[b_1, b_2, \dots, b_k]$, the total round-trip route cost is:

```math
C = d(\text{Dock}, b_1) + \sum_{i=1}^{k-1} d(b_i, b_{i+1}) + d(b_k, \text{Dock})
```

Distance savings in meters and percentage are computed as:

```math
\text{Savings (m)} = C_{\text{start}} - C_{\text{best}}
```

```math
\text{Savings (\%)} =
\begin{cases}
\dfrac{C_{\text{start}} - C_{\text{best}}}{C_{\text{start}}} \times 100 & C_{\text{start}} > 0 \\
0\% & C_{\text{start}} = 0
\end{cases}
```

### Neighbor Generation

At each iteration, a candidate route is generated from the current route using one of two neighborhood moves:

- **Swap:** Exchanges the visit order of two randomly selected Water beds.
- **2-opt Segment Reversal:** When $k \ge 4$, reverses a randomly selected sub-segment of the route (with 50% probability) to eliminate crossing paths.

### Acceptance Criterion & Cooling Schedule

Given the cost change $\Delta = C_{\text{new}} - C_{\text{current}}$, the candidate route is accepted according to the Metropolis criterion:

```math
P(\text{accept}) =
\begin{cases}
1 & \Delta \le 0 \\
e^{-\Delta / T} & \Delta > 0
\end{cases}
```

After each iteration, the temperature is reduced geometrically using the cooling rate $\alpha$:

```math
T_{t+1} = \alpha \cdot T_t
```

### Search Configuration

| Parameter | Default | Allowed Values |
|---|---:|---|
| Initial Temperature ($T_0$) | 20 | $> 0$ |
| Cooling Rate ($\alpha$) | 0.997 | $0 < \alpha < 1$ |
| Random Seed | 42 | Nonnegative integer |
| Max Iterations | 2000 | Integer $1\text{–}20000$ |
| Dock Coordinates | `(0, 0)` | Fixed origin |

### Route Optimization Performance & Analysis

| Scenario | Total Beds | Water / Skip | Starting Distance | Best Distance | Savings (m) | Savings (%) |
|---|---:|---|---:|---:|---:|---:|
| 8-Bed Greenhouse Sample | 8 | 5 Water · 3 Skip | 57.57 m | 32.55 m | 25.02 m | 43.45% |
| PDF Benchmark Example | 4 | 3 Water · 1 Skip | 32.00 m | 28.00 m | 4.00 m | 12.50% |

**Convergence Behavior:**
- **Early Exploration (High $T$):** Worse candidate routes are occasionally accepted, allowing the search to escape local minima (visible as fluctuations in the *Current distance* curve).
- **Late Exploitation (Low $T$):** As $T$ cools geometrically via $\alpha = 0.997$, acceptance of worse moves approaches zero and the search converges smoothly.
- **Best-So-Far Tracking:** Both *Current distance* and *Best distance so far* begin at iteration `0` with the starting route distance, ensuring the best tour discovered is always retained.
- **Edge Cases:** Handled safely when 0 beds require watering (`0 m`, `0%` savings) or only 1 bed requires watering.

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
- Demonstration route execution.

The 3D greenhouse uses real Perceptron predictions to classify plant beds into Water and Skip, while the Route Planner workspace performs Simulated Annealing route optimization from the dock `(0, 0)`.

## 🔌 API Documentation

The backend exposes the following REST API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/perceptron/train` | Train and test the Perceptron model |
| POST | `/api/perceptron/predict` | Predict watering decision for a single plant bed |
| POST | `/api/perceptron/predict-batch` | Predict watering decisions for multiple plant beds |
| GET | `/api/perceptron/status` | Retrieve Perceptron model training status |
| POST | `/api/annealing/optimize` | Classify beds via the trained Perceptron and optimize route using Simulated Annealing |

### Example Perceptron Prediction Request

`POST /api/perceptron/predict`

```json
{
  "soil_moisture_pct": 20,
  "air_temperature_c": 35,
  "hours_since_watering": 80
}
```

### Example Perceptron Prediction Response

```json
{
  "prediction": 1,
  "decision": "Water",
  "weighted_sum": 2.203474285714126
}
```

### Example Route Optimization Request

`POST /api/annealing/optimize`

```json
{
  "beds": [
    { "bed_id": "A", "x": 6, "y": 0, "soil_moisture_pct": 22, "air_temperature_c": 33, "hours_since_watering": 80 },
    { "bed_id": "C", "x": 0, "y": 8, "soil_moisture_pct": 20, "air_temperature_c": 34, "hours_since_watering": 85 },
    { "bed_id": "B", "x": 6, "y": 8, "soil_moisture_pct": 25, "air_temperature_c": 31, "hours_since_watering": 75 },
    { "bed_id": "D", "x": 4, "y": 4, "soil_moisture_pct": 60, "air_temperature_c": 22, "hours_since_watering": 12 }
  ],
  "initial_temperature": 20,
  "cooling_rate": 0.997,
  "random_seed": 42,
  "max_iterations": 2000
}
```

### Example Route Optimization Response

```json
{
  "dock": { "label": "Dock", "kind": "Dock", "x": 0, "y": 0 },
  "water_count": 3,
  "skip_count": 1,
  "starting_distance": 32.0,
  "best_distance": 28.0,
  "savings_meters": 4.0,
  "savings_percent": 12.5,
  "best_stops": [
    { "label": "Dock", "kind": "Dock", "x": 0, "y": 0 },
    { "label": "A", "kind": "Bed", "x": 6, "y": 0 },
    { "label": "B", "kind": "Bed", "x": 6, "y": 8 },
    { "label": "C", "kind": "Bed", "x": 0, "y": 8 },
    { "label": "Dock", "kind": "Dock", "x": 0, "y": 0 }
  ],
  "history": [
    { "iteration": 0, "current_distance": 32.0, "best_distance": 32.0 }
  ]
}
```

Interactive API documentation is available at:

http://127.0.0.1:8000/docs

## 📁 Project Structure

```text
GreenBot-AI/
│
├── backend/
│   ├── algorithms/
│   │   ├── __init__.py
│   │   ├── preprocessing.py
│   │   ├── perceptron.py
│   │   └── simulated_annealing.py
│   ├── data/
│   │   ├── greenhouse_train.csv
│   │   └── greenhouse_test.csv
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── perceptron_routes.py
│   │   └── annealing_routes.py
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── perceptron_schema.py
│   │   └── annealing_schema.py
│   ├── evaluate_model.py
│   ├── requirements.txt
│   └── main.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DashboardCard.tsx
│   │   │   ├── DistanceChart.tsx
│   │   │   ├── ModelForms.tsx
│   │   │   ├── Performance.tsx
│   │   │   ├── RouteMap.tsx
│   │   │   └── sensorFields.ts
│   │   ├── greenhouse/
│   │   ├── pages/
│   │   │   ├── Perceptron.tsx
│   │   │   ├── Annealing.tsx
│   │   │   ├── Annealing.css
│   │   │   ├── Greenhouse.tsx
│   │   │   └── Greenhouse.css
│   │   ├── services/
│   │   │   ├── perceptronApi.ts
│   │   │   └── annealingApi.ts
│   │   ├── state/
│   │   ├── types/
│   │   │   ├── perceptron.ts
│   │   │   └── annealing.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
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
- Node.js (v20.19+ or v22.12+ recommended)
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
2. Navigate to the **Perceptron** page.
3. Click **Train and Test** to train the model and inspect training/testing accuracy and charts.
4. Enter plant bed sensor readings and click **Predict** to test individual Water/Skip decisions.
5. Navigate to the **Simulated Annealing** page (Route Planner).
6. Configure the search settings (`Initial temperature`, `Cooling rate`, `Random seed`, `Max iterations`) and choose a preset or customize plant beds.
7. Click **Optimize Watering Route** to classify beds using the trained Perceptron, inspect the `x–y` route map, review distance savings, and analyze the convergence plot.
8. Open the **3D Greenhouse** page to inspect plant beds and explore the interactive 3D environment.

Both the frontend and backend servers must remain running.

The trained Perceptron model is currently stored in memory and must be retrained after restarting the backend.

## 📸 Application Screenshots

Screenshots of the dashboard, prediction interface, route planner, and 3D greenhouse can be added here.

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
- [x] Route visualization and convergence plotting
- [x] Final end-to-end system testing

## 🔮 Future Improvements

- Persistent model storage.
- Direct execution of Simulated Annealing routes inside the 3D Greenhouse robot simulation.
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

- Simulated Annealing algorithm implementation.
- Watering route optimization and input validation.
- Route Planner UI (`x–y` route map, savings metrics, and convergence visualization).
- Backend integration with the trained Perceptron model.

## 🎓 Academic Purpose

This project was developed for educational and academic purposes to demonstrate the practical application of supervised machine learning, optimization algorithms, software engineering, and interactive 3D visualization.

---

🌱 GreenBot AI — Intelligent Decisions. Efficient Irrigation.
