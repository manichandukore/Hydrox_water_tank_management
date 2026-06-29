# 💧 HydroX – AI-Powered Smart Water Management & Predictive Maintenance

> *"HydroX – An AI-Powered Smart Water Management and Predictive Maintenance System"*

---

## ⚡ Quick Start (Development)

```bash
# Terminal 1: Backend API (port 5000)
cd backend
npm install
npm start

# Terminal 2: Frontend Dashboard (port 5173)
cd frontend
npm install
npm run dev

# Terminal 3: ML Inference (optional, auto-called by backend)
cd ml_models
python inference.py
```

**Access:**
- Dashboard: http://localhost:5173/
- API Docs: http://localhost:5000/
- ML Endpoint: http://localhost:5000/api/ml/predict

---

## ✅ Current Status

| Component      | Status | Details                                      |
|----------------|--------|----------------------------------------------|
| ML Models      | ✅ Ready | 5/5 models integrated & tested               |
| Backend API    | ✅ Ready | All endpoints operational                    |
| Frontend UI    | ✅ Ready | 3D dashboard with real-time predictions      |
| Firebase       | ⏳ Pending | Requires serviceAccountKey.json setup       |
| ESP32 Firmware | ⏳ Pending | Requires WiFi & Firebase configuration      |

**ML Models Integrated:**
- ✅ Demand Forecasting (Water_Demand_Model.pkl)
- ✅ Leakage Detection (Leak_Model.pkl)
- ✅ Pump Failure Prediction (Pump_Model.pkl)
- ✅ Water Quality Classifier (Water_Quality_Model.pkl)
- ✅ RUL Predictor (RUL_Model.pkl)

---

## 🗂 Project Structure

```
HydroX/
├── firmware/               ESP32 Arduino code
│   ├── hydro_x_esp32.ino   Main firmware
│   └── libraries_required.txt
├── backend/                Node.js REST API
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/               React + Vite 3D Dashboard
│   ├── src/
│   │   ├── components/     TankVisualization3D, GaugeCircle, AlertPanel, etc.
│   │   ├── hooks/          useHydroXData (Firebase real-time)
│   │   ├── pages/          Dashboard.jsx (main page)
│   │   └── utils/          firebase.js
│   ├── package.json
│   └── vite.config.js
└── ml_models/              Python ML training + inference
    ├── models/             ✅ Pre-trained models
    │   ├── demand_forecast.pkl
    │   ├── leakage_detector.pkl
    │   ├── pump_failure.pkl
    │   ├── water_quality.pkl
    │   └── rul_predictor.pkl
    ├── train_models.py     Train all 5 models
    ├── inference.py        Real-time prediction API
    └── requirements.txt
```

---

## ⚙️ Hardware Components

| Component         | Model              | Purpose                         |
|-------------------|--------------------|---------------------------------|
| Microcontroller   | ESP32-WROOM-32     | Main controller, WiFi           |
| Ultrasonic        | JSN-SR04T          | Water level detection           |
| TDS Sensor        | TDS Meter V1.0     | Water purity measurement        |
| Temperature       | DS18B20            | Water temperature                |
| Flow Sensor       | YF-S201            | Water flow rate                 |
| Current Sensor    | ACS712 (30A)       | Pump current monitoring         |
| Vibration         | SW-420 / ADXL345   | Pump vibration                  |
| Float Switch      | Vertical float     | Low/high level backup           |
| Relay Module      | 4-Channel 5V       | Pump / valve control            |
| Buzzer            | Active 5V          | Audible alerts                  |
| LEDs              | Red/Green/Yellow   | Status indicators               |
| Power Supply      | HLK-PM01 / LM2596 | 5V regulated supply             |

---

## 🚀 Full Setup Instructions

### 1. ESP32 Firmware
```bash
# Open Arduino IDE
# Install ESP32 board (Espressif)
# Install libraries: FirebaseESP32, DallasTemperature, OneWire, ArduinoJson
# Open firmware/hydro_x_esp32.ino
# Update WiFi credentials and Firebase config
# Upload at 921600 baud
```

### 2. Firebase (Free Tier)
1. Go to https://console.firebase.google.com
2. Create project → Enable **Realtime Database**
3. Set rules to authenticated write / public read for dev
4. Download `serviceAccountKey.json` for backend

### 3. Backend API
```bash
cd backend
npm install
# Place serviceAccountKey.json in backend/ folder
npm start                    # Runs on port 5000
```

### 4. ML Models ✅ (Already Integrated)
Pre-trained models are located in `ml_models/models/`:
```
ml_models/models/
├── demand_forecast.pkl       # Water demand prediction
├── leakage_detector.pkl      # Leak detection
├── pump_failure.pkl          # Pump failure prediction
├── water_quality.pkl         # Water quality classification
└── rul_predictor.pkl         # Remaining useful life
```

To retrain models:
```bash
cd ml_models
pip install scikit-learn pandas numpy matplotlib joblib
python train_models.py       # Retrains all 5 models
```

### 5. React Dashboard
```bash
cd frontend
npm install
npm run dev                  # http://localhost:5173
```

---

## 🤖 AI/ML Models

| Model                    | Algorithm            | Output                    |
|--------------------------|----------------------|---------------------------|
| Demand Forecasting       | Gradient Boosting    | Daily consumption (L)     |
| Leakage Detection        | Isolation Forest     | Anomaly score             |
| Pump Failure Prediction  | Random Forest        | Failure probability       |
| Water Quality Classifier | Random Forest        | Good / Moderate / Poor    |
| RUL Prediction           | Random Forest Reg.   | Remaining days            |

### Features Used
- Sensor data: TDS, temperature, flow rate, current, vibration
- Time features: hour, day of week, month
- Derived: pump age, pump health score

---

## 🌐 Dashboard Features

- **3D Animated Water Tank** – real-time level with wave animation
- **Circular Gauges** – Level, Health, Quality, TDS, Temperature
- **Real-time Sparklines** – 4 sensor streams
- **Alert Panel** – LEAKAGE / THEFT / DRY_RUN / VIBRATION
- **Pump Control** – one-click ON/OFF with status visualization
- **AI Predictions** – demand, RUL, leakage, theft
- **Analytics Tab** – detailed charts and ML confidence scores
- **Maintenance Tab** – scheduled tasks + pump health
- **Settings Tab** – thresholds and automation toggles

---

## 📡 API Endpoints

| Method | Endpoint           | Description                              | Example                          |
|--------|--------------------|--------------------------------------------|----------------------------------|
| GET    | `/`                | API documentation & endpoints list       | http://localhost:5000/           |
| GET    | `/api/sensor`      | Latest sensor readings                   | `{success, data}`                |
| GET    | `/api/history`     | Time-series data (24h)                   | `?hours=24`                      |
| POST   | `/api/pump/control`| Toggle pump on/off                       | `{action: "on" \| "off"}`        |
| GET    | `/api/ml/predict`  | ML inference (5 models)                  | Returns all predictions          |
| GET    | `/api/alerts`      | Recent system alerts                     | `{success, data}`                |
| POST   | `/api/alerts/clear`| Clear latest alert                       | `{success}`                      |
| GET    | `/api/stream`      | SSE real-time stream                     | Event stream format              |
| GET    | `/api/health`      | Server health check                      | `{status, timestamp, version}`   |

**ML Predictions Response Example:**
```json
{
  "predicted_demand_L": 862.7,
  "leakage_detected": false,
  "failure_probability": null,
  "water_quality": "Good",
  "rul_days": 4890.5,
  "pump_health_score": 87.5,
  "water_quality_score": 100
}
```

---

## 🧪 Testing & Validation

### Test ML Models Directly
```bash
cd ml_models
python inference.py '{"hour":12,"day_of_week":1,"water_level_pct":75,"tds":250,"temperature":25,"flow_rate":2.5,"current":1.8,"vibration":0,"pump_on":1,"pump_age_days":100}'
```

### Test Backend API
```powershell
# Get API info
curl http://localhost:5000/

# Test ML endpoint
curl "http://localhost:5000/api/ml/predict"

# Test health
curl http://localhost:5000/api/health
```

### Verify All Services Running
- Frontend: http://localhost:5173/
- Backend: http://localhost:5000/
- Both should respond without "Cannot GET" errors

---

## 🔌 Pin Map

```
ESP32 Pin  →  Component
GPIO  5    →  JSN-SR04T TRIG
GPIO 18    →  JSN-SR04T ECHO
GPIO 34    →  TDS Sensor (ADC)
GPIO  4    →  DS18B20 Data
GPIO 19    →  YF-S201 Flow (interrupt)
GPIO 35    →  ACS712 Output (ADC)
GPIO 32    →  SW-420 Vibration
GPIO 25    →  Float Switch LOW
GPIO 26    →  Float Switch HIGH
GPIO 27    →  Relay CH1 (Pump)
GPIO 14    →  Relay CH2 (Valve)
GPIO 12    →  Relay CH3 (Aux)
GPIO 13    →  Relay CH4 (Aux)
GPIO 33    →  Buzzer
GPIO 15    →  LED Red
GPIO  2    →  LED Green
GPIO  0    →  LED Yellow
```

---

## 🆓 Free Stack

| Service        | Provider    | Free Tier              |
|----------------|-------------|------------------------|
| Database       | Firebase    | 1 GB, 10 GB/month      |
| Backend host   | Render.com  | 512 MB RAM             |
| Frontend host  | Vercel      | Unlimited static       |
| ML training    | Google Colab| Free GPU/CPU           |
| Monitoring     | Blynk       | Free plan (basic)      |
| IDE            | Arduino IDE | Free                   |
| OTA Updates    | Firebase    | Via HTTPS              |

---

## � Troubleshooting

| Issue | Solution |
|-------|----------|
| `Cannot GET /` | Root endpoint not defined. Update backend/server.js or use `/api/health` |
| Port 5000/5173 already in use | `lsof -ti :5000 \| xargs kill -9` (Mac/Linux) or use different ports |
| Python module not found | `pip install scikit-learn pandas numpy joblib` |
| Models not loading | Verify all 5 .pkl files exist in `ml_models/models/` |
| Firebase connection failed | Ensure `serviceAccountKey.json` is in backend/ folder |
| Frontend blank page | Check browser console, verify backend is running on port 5000 |
| ML predictions null/error | Check backend logs for Python errors, models may need retraining |

---

## �📄 License
MIT License – Free for educational and personal use.
Built for: Siddhartha Academy B.Tech AI & ML Project (2024–2026)
