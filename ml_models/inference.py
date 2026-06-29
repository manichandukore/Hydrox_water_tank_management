"""
HydroX – ML Inference Script
Called by Node.js backend with JSON sensor data via CLI
"""
import sys, json, os
import numpy as np
import joblib

MODEL_DIR = os.path.join(os.path.dirname(__file__), 'models')

def load(name):
    return joblib.load(os.path.join(MODEL_DIR, name))

def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else '{}'
    data = json.loads(raw)

    h      = data.get('hour',            12)
    dow    = data.get('day_of_week',      1)
    dom    = data.get('day_of_month',     1)
    month  = data.get('month',            1)
    level  = data.get('water_level_pct', 50)
    tds    = data.get('tds',            250)
    temp   = data.get('temperature',     24)
    flow   = data.get('flow_rate',        2)
    curr   = data.get('current',        2.5)
    vib    = data.get('vibration',        0)
    pump   = data.get('pump_on',          1)
    age    = data.get('pump_age_days',    0)

    # Assume pump_health from health score or compute simply
    pump_health = max(0, 100 - age * 0.15 - curr * 5)

    results = {}

    try:
        demand_model = load('demand_forecast.pkl')
        X_d = [[h, dow, dom, month, level, temp, tds]]
        results['predicted_demand_L'] = round(float(demand_model.predict(X_d)[0]), 1)
    except Exception as e:
        results['predicted_demand_L'] = None
        results['demand_error'] = str(e)

    try:
        leak_model = load('leakage_detector.pkl')
        X_l = [[flow, level, pump, h]]
        score = leak_model.predict(X_l)[0]
        results['leakage_detected'] = bool(score == -1)
    except Exception as e:
        results['leakage_detected'] = False

    try:
        pump_model = load('pump_failure.pkl')
        X_p = [[curr, vib, level, flow, temp, age, h]]
        proba = pump_model.predict_proba(X_p)[0]
        results['failure_probability'] = round(float(proba[1]), 3)
        results['pump_healthy'] = bool(proba[1] < 0.5)
    except Exception as e:
        results['failure_probability'] = None

    try:
        wq_model = load('water_quality.pkl')
        le       = load('wq_label_encoder.pkl')
        X_w = [[tds, temp, flow, level, h]]
        label = le.inverse_transform(wq_model.predict(X_w))[0]
        proba_wq = wq_model.predict_proba(X_w)[0]
        results['water_quality'] = label
        results['wq_confidence'] = round(float(max(proba_wq)), 3)
    except Exception as e:
        results['water_quality'] = 'Unknown'

    try:
        rul_model = load('rul_predictor.pkl')
        X_r = [[curr, vib, flow, temp, age, pump_health]]
        rul = rul_model.predict(X_r)[0]
        results['rul_days'] = round(float(rul), 1)
    except Exception as e:
        results['rul_days'] = None

    # Pump Health Score
    results['pump_health_score'] = round(max(0, min(100, pump_health)), 1)

    # Water Quality Score (numeric)
    tds_score  = 100 if tds < 300 else (70 if tds < 600 else 40)
    temp_score = 100 if (5 < temp < 30) else 60
    results['water_quality_score'] = round(tds_score * 0.7 + temp_score * 0.3, 1)

    print(json.dumps(results))

if __name__ == '__main__':
    main()
