"""
HydroX – AI/ML Models
Trains and exports models for:
  1. Water Demand Forecasting (Linear Regression + ARIMA-lite)
  2. Leakage Detection (Isolation Forest)
  3. Pump Failure Prediction (Random Forest / XGBoost)
  4. Water Quality Classification (Random Forest)
  5. Remaining Useful Life (RUL) Regression

Run: python ml_models.py
Outputs: models/ directory with .pkl files + feature_importance charts
"""

import json, os, warnings
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from datetime import datetime, timedelta

warnings.filterwarnings('ignore')

# ── sklearn ────────────────────────────────────────────────────────────────────
from sklearn.ensemble import (RandomForestClassifier, RandomForestRegressor,
                              IsolationForest, GradientBoostingRegressor)
from sklearn.linear_model  import LinearRegression, Ridge
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (classification_report, mean_absolute_error,
                             mean_squared_error, r2_score, accuracy_score)
from sklearn.pipeline import Pipeline
import joblib

os.makedirs('models', exist_ok=True)
os.makedirs('charts',  exist_ok=True)

# ────────────────────────────────────────────────────────────────────────────────
# 1. Synthetic Data Generator (replace with real Firebase exports)
# ────────────────────────────────────────────────────────────────────────────────

def generate_synthetic_data(n=5000, seed=42):
    np.random.seed(seed)
    df = pd.DataFrame()
    t  = np.arange(n)

    # Time features
    df['hour']         = (t // 12) % 24
    df['day_of_week']  = (t // (12 * 24)) % 7
    df['day_of_month'] = (t // (12 * 24)) % 30 + 1
    df['month']        = (t // (12 * 24 * 30)) % 12 + 1

    # Sensor readings
    df['water_level_pct'] = 50 + 30 * np.sin(t / 200) + np.random.normal(0, 5, n)
    df['water_level_pct'] = df['water_level_pct'].clip(0, 100)
    df['tds']             = 250 + 150 * np.random.rand(n) + 20 * np.sin(t / 500)
    df['temperature']     = 22 + 8 * np.sin(t / 2000) + np.random.normal(0, 1, n)
    df['flow_rate']       = np.abs(2 + 1.5 * np.sin(t / 100) + np.random.normal(0, 0.5, n))
    df['current']         = 2.5 + 0.8 * np.random.rand(n) + np.random.normal(0, 0.1, n)
    df['vibration']       = np.random.choice([0, 1], n, p=[0.9, 0.1])
    df['pump_on']         = (df['water_level_pct'] < 70).astype(int)

    # Pump age and health (simulated degradation)
    df['pump_age_days']   = np.linspace(0, 500, n)
    df['pump_health']     = 100 - df['pump_age_days'] * 0.15 - df['current'] * 5 + np.random.normal(0, 3, n)
    df['pump_health']     = df['pump_health'].clip(0, 100)

    # Labels
    df['failure_label']   = (df['pump_health'] < 30).astype(int)  # 1 = near failure
    df['rul_days']        = (df['pump_health'] / 100) * 365

    # Water quality label: Good / Moderate / Poor
    def quality_label(row):
        if row['tds'] < 300 and 18 <= row['temperature'] <= 28: return 'Good'
        if row['tds'] < 600: return 'Moderate'
        return 'Poor'
    df['water_quality'] = df.apply(quality_label, axis=1)

    # Leakage: flow high but pump off
    df['leakage'] = ((df['flow_rate'] > 3.5) & (df['pump_on'] == 0)).astype(int)
    # Theft: unusual night-time flow
    df['theft']   = ((df['hour'].between(1, 5)) & (df['flow_rate'] > 4.0)).astype(int)

    # Daily consumption (aggregate)
    df['daily_consumption_L'] = df['flow_rate'] * 5 * (24 / 12) * df['pump_on'] + \
                                 np.random.normal(0, 20, n)
    df['daily_consumption_L'] = df['daily_consumption_L'].clip(0, 2000)

    return df

print("Generating synthetic training data …")
df = generate_synthetic_data(8000)
print(f"  Dataset: {df.shape[0]} rows × {df.shape[1]} cols")

# ────────────────────────────────────────────────────────────────────────────────
# 2. Water Demand Forecasting
# ────────────────────────────────────────────────────────────────────────────────
print("\n[1/5] Training Demand Forecasting model …")

DEMAND_FEATURES = ['hour', 'day_of_week', 'day_of_month', 'month',
                   'water_level_pct', 'temperature', 'tds']
X_d = df[DEMAND_FEATURES]
y_d = df['daily_consumption_L']

X_tr, X_te, y_tr, y_te = train_test_split(X_d, y_d, test_size=0.2, random_state=42)

demand_pipe = Pipeline([
    ('scaler', StandardScaler()),
    ('model',  GradientBoostingRegressor(n_estimators=200, max_depth=4, random_state=42))
])
demand_pipe.fit(X_tr, y_tr)
y_pred = demand_pipe.predict(X_te)

print(f"  MAE: {mean_absolute_error(y_te, y_pred):.2f} L")
print(f"  R²:  {r2_score(y_te, y_pred):.3f}")
joblib.dump(demand_pipe, 'models/demand_forecast.pkl')

# Feature importance chart
fi = demand_pipe.named_steps['model'].feature_importances_
plt.figure(figsize=(8, 4))
plt.barh(DEMAND_FEATURES, fi, color='steelblue')
plt.title('Demand Forecast – Feature Importance')
plt.tight_layout()
plt.savefig('charts/demand_feature_importance.png', dpi=150)
plt.close()

# ────────────────────────────────────────────────────────────────────────────────
# 3. Leakage / Anomaly Detection (Isolation Forest)
# ────────────────────────────────────────────────────────────────────────────────
print("\n[2/5] Training Leakage Detection model …")

LEAK_FEATURES = ['flow_rate', 'water_level_pct', 'pump_on', 'hour']
X_l = df[LEAK_FEATURES]

iso = Pipeline([
    ('scaler', StandardScaler()),
    ('model',  IsolationForest(contamination=0.05, random_state=42, n_estimators=200))
])
iso.fit(X_l)
predictions = iso.predict(X_l)
anomalies = (predictions == -1)
print(f"  Anomalies detected: {anomalies.sum()} / {len(anomalies)} ({100*anomalies.mean():.1f}%)")
joblib.dump(iso, 'models/leakage_detector.pkl')

# ────────────────────────────────────────────────────────────────────────────────
# 4. Pump Failure Prediction (Random Forest Classifier)
# ────────────────────────────────────────────────────────────────────────────────
print("\n[3/5] Training Pump Failure Prediction model …")

PUMP_FEATURES = ['current', 'vibration', 'water_level_pct',
                 'flow_rate', 'temperature', 'pump_age_days', 'hour']
X_p = df[PUMP_FEATURES]
y_p = df['failure_label']

X_tr, X_te, y_tr, y_te = train_test_split(X_p, y_p, test_size=0.2,
                                           random_state=42, stratify=y_p)
pump_pipe = Pipeline([
    ('scaler', StandardScaler()),
    ('model',  RandomForestClassifier(n_estimators=300, class_weight='balanced',
                                      random_state=42, n_jobs=-1))
])
pump_pipe.fit(X_tr, y_tr)
y_pred_p = pump_pipe.predict(X_te)
print(classification_report(y_te, y_pred_p, target_names=['Healthy', 'Near Failure']))
joblib.dump(pump_pipe, 'models/pump_failure.pkl')

# Feature importance
fi_p = pump_pipe.named_steps['model'].feature_importances_
plt.figure(figsize=(8, 4))
plt.barh(PUMP_FEATURES, fi_p, color='tomato')
plt.title('Pump Failure – Feature Importance')
plt.tight_layout()
plt.savefig('charts/pump_failure_feature_importance.png', dpi=150)
plt.close()

# ────────────────────────────────────────────────────────────────────────────────
# 5. Water Quality Classification
# ────────────────────────────────────────────────────────────────────────────────
print("\n[4/5] Training Water Quality Classifier …")

WQ_FEATURES = ['tds', 'temperature', 'flow_rate', 'water_level_pct', 'hour']
le = LabelEncoder()
y_wq = le.fit_transform(df['water_quality'])
X_wq = df[WQ_FEATURES]

X_tr, X_te, y_tr, y_te = train_test_split(X_wq, y_wq, test_size=0.2, random_state=42)
wq_pipe = Pipeline([
    ('scaler', StandardScaler()),
    ('model',  RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1))
])
wq_pipe.fit(X_tr, y_tr)
print(f"  Accuracy: {accuracy_score(y_te, wq_pipe.predict(X_te)):.3f}")
joblib.dump(wq_pipe, 'models/water_quality.pkl')
joblib.dump(le,      'models/wq_label_encoder.pkl')

# ────────────────────────────────────────────────────────────────────────────────
# 6. Remaining Useful Life (RUL) Regression
# ────────────────────────────────────────────────────────────────────────────────
print("\n[5/5] Training RUL Regression model …")

RUL_FEATURES = ['current', 'vibration', 'flow_rate', 'temperature',
                'pump_age_days', 'pump_health']
X_r = df[RUL_FEATURES]
y_r = df['rul_days']

X_tr, X_te, y_tr, y_te = train_test_split(X_r, y_r, test_size=0.2, random_state=42)
rul_pipe = Pipeline([
    ('scaler', StandardScaler()),
    ('model',  RandomForestRegressor(n_estimators=300, random_state=42, n_jobs=-1))
])
rul_pipe.fit(X_tr, y_tr)
y_pred_r = rul_pipe.predict(X_te)
print(f"  MAE: {mean_absolute_error(y_te, y_pred_r):.1f} days")
print(f"  R²:  {r2_score(y_te, y_pred_r):.3f}")
joblib.dump(rul_pipe, 'models/rul_predictor.pkl')

# ────────────────────────────────────────────────────────────────────────────────
# 7. Export model metadata for API
# ────────────────────────────────────────────────────────────────────────────────
meta = {
    "version": "2.0",
    "trained_at": datetime.now().isoformat(),
    "models": {
        "demand_forecast": {
            "file": "demand_forecast.pkl",
            "features": DEMAND_FEATURES,
            "output": "daily_consumption_litres"
        },
        "leakage_detector": {
            "file": "leakage_detector.pkl",
            "features": LEAK_FEATURES,
            "output": "anomaly_score (-1=anomaly, 1=normal)"
        },
        "pump_failure": {
            "file": "pump_failure.pkl",
            "features": PUMP_FEATURES,
            "output": "failure_probability (0-1)"
        },
        "water_quality": {
            "file": "water_quality.pkl",
            "features": WQ_FEATURES,
            "output": "Good | Moderate | Poor"
        },
        "rul_predictor": {
            "file": "rul_predictor.pkl",
            "features": RUL_FEATURES,
            "output": "remaining_useful_life_days"
        }
    }
}
with open('models/metadata.json', 'w') as f:
    json.dump(meta, f, indent=2)

print("\n✅ All models trained and saved to models/")
print("   Charts saved to charts/")
