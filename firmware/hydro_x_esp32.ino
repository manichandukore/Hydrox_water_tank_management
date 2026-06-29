/*
 * HydroX – AI-Powered Smart Water Management System
 * ESP32-WROOM-32 Main Firmware
 * Version: 2.0
 */

#include <WiFi.h>
#include <FirebaseESP32.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>
#include <PubSubClient.h>
#include <HTTPClient.h>
#include <math.h>

// ─── WiFi & Firebase Config ───────────────────────────────────────────────────
const char* WIFI_SSID     = "iPhone";
const char* WIFI_PASSWORD = "mani@3272";

// ---------- Firebase ----------
#define API_KEY        "AIzaSyAd0pKsBnw4R1ESILWT9Va8qMNLW1Dt3Ys"
#define DATABASE_URL   "https://hydrox-7970a-default-rtdb.asia-southeast1.firebasedatabase.app/"
#define USER_EMAIL     "manjunadhadapa@gmail.com"
#define USER_PASSWORD  "@Manjunadh901"

// ─── Pin Definitions ──────────────────────────────────────────────────────────
// Ultrasonic JSN-SR04T
#define TRIG_PIN         5
#define ECHO_PIN         18

// TDS Sensor (TDS Meter V1.0)
#define TDS_PIN          34   // ADC1_CH6

// DS18B20 Temperature
#define TEMP_PIN         4

// Water Flow YF-S201
#define FLOW_PIN         19   // Interrupt capable

// ACS712 Current Sensor (30A)
#define CURRENT_PIN      35   // ADC1_CH7

// Vibration SW-420
#define VIBRATION_PIN    32

// Float Switch
#define FLOAT_LOW_PIN    25
#define FLOAT_HIGH_PIN   26

// Relay Module (4-Channel)
#define RELAY_PUMP       27   // Pump ON/OFF
#define RELAY_VALVE      14   // Inlet valve
#define RELAY_AUX1       12
#define RELAY_AUX2       13

// Buzzer & LEDs
#define BUZZER_PIN       33
#define LED_RED          15
#define LED_GREEN        2
#define LED_YELLOW       0

// ─── Constants ────────────────────────────────────────────────────────────────
#define TANK_HEIGHT_CM   150    // Total tank height in cm
#define TANK_CAPACITY_L  1000   // Total capacity in litres
#define SENSOR_OFFSET_CM 5      // Sensor to water surface offset

// Flow sensor calibration
#define FLOW_CALIBRATION 7.5    // Pulses per litre (YF-S201)

// ACS712 calibration
#define ACS712_SENSITIVITY  0.066  // 66mV/A for 30A version
#define ACS712_VREF         2.5    // Reference voltage

// TDS calibration
#define TDS_VREF         3.3
#define TDS_SCOUNT       30

// ─── Global Variables ─────────────────────────────────────────────────────────
FirebaseData   fbData;
FirebaseConfig fbConfig;
FirebaseAuth   fbAuth;

OneWire        oneWire(TEMP_PIN);
DallasTemperature tempSensor(&oneWire);

volatile int   flowPulseCount = 0;
float          flowRate       = 0.0;
float          totalFlowL     = 0.0;
unsigned long  lastFlowTime   = 0;

// ML model state
float  pumpCurrentHistory[24] = {0};
float  vibrationHistory[24]   = {0};
float  flowHistory[24]        = {0};
float  consumptionHistory[7]  = {0};   // daily totals
int    historyIdx             = 0;

// Sensor readings
float  waterLevelPct   = 0.0;
float  waterLevelCm    = 0.0;
float  tdsValue        = 0.0;
float  waterTemp       = 0.0;
float  pumpCurrent     = 0.0;
bool   vibrationAlert  = false;
bool   floatLow        = false;
bool   floatHigh       = false;
bool   pumpRunning     = false;

// Scores
float  pumpHealthScore    = 100.0;
float  waterQualityScore  = 100.0;
float  predictedRUL       = 365.0;   // days
float  predictedDemand    = 0.0;     // litres/day
bool   leakageDetected    = false;
bool   theftDetected      = false;

unsigned long lastUploadTime = 0;
unsigned long lastMLTime     = 0;

// ─── ISR: Flow Pulse Count ────────────────────────────────────────────────────
void IRAM_ATTR flowISR() {
  flowPulseCount++;
}

// ─── Setup ────────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(200);

  // Pin modes
  pinMode(TRIG_PIN,      OUTPUT);
  pinMode(ECHO_PIN,      INPUT);
  pinMode(FLOW_PIN,      INPUT_PULLUP);
  pinMode(VIBRATION_PIN, INPUT);
  pinMode(FLOAT_LOW_PIN, INPUT_PULLUP);
  pinMode(FLOAT_HIGH_PIN,INPUT_PULLUP);
  pinMode(RELAY_PUMP,    OUTPUT);
  pinMode(RELAY_VALVE,   OUTPUT);
  pinMode(RELAY_AUX1,    OUTPUT);
  pinMode(RELAY_AUX2,    OUTPUT);
  pinMode(BUZZER_PIN,    OUTPUT);
  pinMode(LED_RED,       OUTPUT);
  pinMode(LED_GREEN,     OUTPUT);
  pinMode(LED_YELLOW,    OUTPUT);

  // Default relay OFF (active LOW relay module)
  digitalWrite(RELAY_PUMP,  HIGH);
  digitalWrite(RELAY_VALVE, HIGH);
  digitalWrite(RELAY_AUX1,  HIGH);
  digitalWrite(RELAY_AUX2,  HIGH);

  // Flow sensor interrupt
  attachInterrupt(digitalPinToInterrupt(FLOW_PIN), flowISR, FALLING);

  // Temperature sensor
  tempSensor.begin();

  // Connect WiFi
  connectWiFi();

  // Firebase init
  fbConfig.host       = FIREBASE_HOST;
  fbConfig.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.begin(&fbConfig, &fbAuth);
  Firebase.reconnectWiFi(true);

  Serial.println("HydroX System Initialized ✓");
  blinkLED(LED_GREEN, 3);
}

// ─── Main Loop ────────────────────────────────────────────────────────────────
void loop() {
  unsigned long now = millis();

  // Read all sensors every 2 seconds
  readUltrasonicLevel();
  readTDS();
  readTemperature();
  readCurrent();
  readVibration();
  readFloatSwitches();
  calculateFlowRate();

  // Pump automation logic
  autoPumpControl();

  // LED status
  updateLEDs();

  // ML inference every 30 seconds
  if (now - lastMLTime > 30000) {
    runMLInference();
    lastMLTime = now;
  }

  // Firebase upload every 5 seconds
  if (now - lastUploadTime > 5000) {
    uploadToFirebase();
    lastUploadTime = now;
  }

  delay(2000);
}

// ─── Sensor Functions ─────────────────────────────────────────────────────────
void readUltrasonicLevel() {
  digitalWrite(TRIG_PIN, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  float distanceCm = (duration * 0.034) / 2.0;

  waterLevelCm  = max(0.0f, (float)TANK_HEIGHT_CM - distanceCm - SENSOR_OFFSET_CM);
  waterLevelPct = (waterLevelCm / TANK_HEIGHT_CM) * 100.0;
  waterLevelPct = constrain(waterLevelPct, 0.0, 100.0);
}

void readTDS() {
  int analogBuffer[TDS_SCOUNT];
  for (int i = 0; i < TDS_SCOUNT; i++) {
    analogBuffer[i] = analogRead(TDS_PIN);
    delay(40);
  }
  // Median filter
  int sorted[TDS_SCOUNT];
  memcpy(sorted, analogBuffer, sizeof(analogBuffer));
  for (int i = 0; i < TDS_SCOUNT - 1; i++)
    for (int j = i + 1; j < TDS_SCOUNT; j++)
      if (sorted[i] > sorted[j]) { int t = sorted[i]; sorted[i] = sorted[j]; sorted[j] = t; }
  int medianVal = sorted[TDS_SCOUNT / 2];

  float voltage = medianVal * TDS_VREF / 4095.0;
  float compensationCoeff = 1.0 + 0.02 * (waterTemp - 25.0);
  float compensatedVoltage = voltage / compensationCoeff;
  tdsValue = (133.42 * pow(compensatedVoltage, 3)
             - 255.86 * pow(compensatedVoltage, 2)
             + 857.39 * compensatedVoltage) * 0.5;
}

void readTemperature() {
  tempSensor.requestTemperatures();
  float t = tempSensor.getTempCByIndex(0);
  if (t != DEVICE_DISCONNECTED_C) waterTemp = t;
}

void readCurrent() {
  int raw = analogRead(CURRENT_PIN);
  float voltage = (raw / 4095.0) * 3.3;
  pumpCurrent = (voltage - ACS712_VREF) / ACS712_SENSITIVITY;
  if (pumpCurrent < 0) pumpCurrent = 0;
}

void readVibration() {
  vibrationAlert = (digitalRead(VIBRATION_PIN) == HIGH);
}

void readFloatSwitches() {
  floatLow  = (digitalRead(FLOAT_LOW_PIN)  == LOW);
  floatHigh = (digitalRead(FLOAT_HIGH_PIN) == LOW);
}

void calculateFlowRate() {
  unsigned long now = millis();
  float elapsed = (now - lastFlowTime) / 1000.0;
  if (elapsed >= 1.0) {
    noInterrupts();
    int pulses = flowPulseCount;
    flowPulseCount = 0;
    interrupts();
    flowRate    = (pulses / FLOW_CALIBRATION) / elapsed * 60.0; // L/min
    totalFlowL += (pulses / FLOW_CALIBRATION);
    lastFlowTime = now;
  }
}

// ─── Pump Automation ──────────────────────────────────────────────────────────
void autoPumpControl() {
  // Dry-run protection: pump off if level < 10%
  if (waterLevelPct < 10.0 && pumpRunning) {
    setPump(false);
    triggerAlert("DRY_RUN");
    return;
  }
  // Overflow prevention: stop pump if level > 95%
  if (waterLevelPct >= 95.0 && pumpRunning) {
    setPump(false);
    return;
  }
  // Float high: tank full, stop pump
  if (floatHigh && pumpRunning) {
    setPump(false);
    return;
  }
  // Float low: tank low, start pump
  if (floatLow && !pumpRunning && waterLevelPct < 80.0) {
    setPump(true);
    return;
  }
  // Auto fill below 30%
  if (waterLevelPct < 30.0 && !pumpRunning) {
    setPump(true);
  }
  // Stop at 90%
  if (waterLevelPct >= 90.0 && pumpRunning) {
    setPump(false);
  }
}

void setPump(bool state) {
  pumpRunning = state;
  digitalWrite(RELAY_PUMP, state ? LOW : HIGH);  // Active LOW relay
  Serial.printf("Pump %s\n", state ? "ON" : "OFF");
}

// ─── ML Inference (Edge) ─────────────────────────────────────────────────────
void runMLInference() {
  // Store history samples
  pumpCurrentHistory[historyIdx] = pumpCurrent;
  vibrationHistory[historyIdx]   = vibrationAlert ? 1.0 : 0.0;
  flowHistory[historyIdx]        = flowRate;
  historyIdx = (historyIdx + 1) % 24;

  // ── Pump Health Score (simple weighted model) ──
  float avgCurrent = 0, avgVib = 0;
  for (int i = 0; i < 24; i++) {
    avgCurrent += pumpCurrentHistory[i];
    avgVib     += vibrationHistory[i];
  }
  avgCurrent /= 24.0;
  avgVib     /= 24.0;

  float currentDeviation = fabs(pumpCurrent - avgCurrent) / max(avgCurrent, 0.1f);
  float vibScore = 1.0 - avgVib;
  pumpHealthScore = max(0.0f, 100.0f - (currentDeviation * 30.0f) - (avgVib * 40.0f));

  // ── RUL Prediction (linear degradation model) ──
  predictedRUL = max(0.0f, pumpHealthScore * 3.65f); // 365 days at 100%

  // ── Water Quality Score ──
  float tdsScore   = (tdsValue < 300) ? 100 : (tdsValue < 600) ? 70 : 40;
  float tempScore  = (waterTemp > 5 && waterTemp < 30) ? 100 : 60;
  waterQualityScore = (tdsScore * 0.7f) + (tempScore * 0.3f);

  // ── Leakage Detection ──
  if (pumpRunning && flowRate < 0.5 && pumpCurrent > 1.0) {
    leakageDetected = true;
    triggerAlert("LEAKAGE");
  } else {
    leakageDetected = false;
  }

  // ── Theft Detection ──
  if (!pumpRunning && flowRate > 2.0) {
    theftDetected = true;
    triggerAlert("THEFT");
  } else {
    theftDetected = false;
  }

  // ── Demand Forecasting (7-day moving average) ──
  float sum = 0;
  for (int i = 0; i < 7; i++) sum += consumptionHistory[i];
  predictedDemand = sum / 7.0;

  Serial.printf("Health:%.1f%% RUL:%.0fd Quality:%.1f%% Demand:%.1fL\n",
    pumpHealthScore, predictedRUL, waterQualityScore, predictedDemand);
}

// ─── Firebase Upload ──────────────────────────────────────────────────────────
void uploadToFirebase() {
  if (!Firebase.ready()) return;

  FirebaseJson json;
  json.set("sensors/waterLevel",     waterLevelPct);
  json.set("sensors/waterLevelCm",   waterLevelCm);
  json.set("sensors/tds",            tdsValue);
  json.set("sensors/temperature",    waterTemp);
  json.set("sensors/flowRate",       flowRate);
  json.set("sensors/totalFlow",      totalFlowL);
  json.set("sensors/pumpCurrent",    pumpCurrent);
  json.set("sensors/vibration",      vibrationAlert);
  json.set("sensors/floatLow",       floatLow);
  json.set("sensors/floatHigh",      floatHigh);
  json.set("pump/running",           pumpRunning);
  json.set("ml/pumpHealthScore",     pumpHealthScore);
  json.set("ml/waterQualityScore",   waterQualityScore);
  json.set("ml/predictedRUL",        predictedRUL);
  json.set("ml/predictedDemand",     predictedDemand);
  json.set("alerts/leakage",         leakageDetected);
  json.set("alerts/theft",           theftDetected);
  json.set("alerts/vibration",       vibrationAlert);
  json.set("meta/timestamp",         (int)(millis() / 1000));
  json.set("meta/uptime",            (int)(millis() / 1000));

  Firebase.updateNode(fbData, "/hydrox", json);
}

// ─── Alerts ───────────────────────────────────────────────────────────────────
void triggerAlert(const char* type) {
  Serial.printf("⚠ ALERT: %s\n", type);
  tone(BUZZER_PIN, 1000, 500);
  Firebase.setString(fbData, "/hydrox/alerts/latest", type);
}

// ─── LED Status ───────────────────────────────────────────────────────────────
void updateLEDs() {
  // Red: alert condition
  digitalWrite(LED_RED,    (leakageDetected || theftDetected || pumpHealthScore < 30) ? HIGH : LOW);
  // Green: pump running OK
  digitalWrite(LED_GREEN,  pumpRunning ? HIGH : LOW);
  // Yellow: warning (low level or water quality)
  digitalWrite(LED_YELLOW, (waterLevelPct < 30 || waterQualityScore < 60) ? HIGH : LOW);
}

void blinkLED(int pin, int times) {
  for (int i = 0; i < times; i++) {
    digitalWrite(pin, HIGH); delay(200);
    digitalWrite(pin, LOW);  delay(200);
  }
}

// ─── WiFi ─────────────────────────────────────────────────────────────────────
void connectWiFi() {
  Serial.printf("Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 30) {
    delay(500); Serial.print("."); tries++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\nConnected! IP: %s\n", WiFi.localIP().toString().c_str());
    blinkLED(LED_GREEN, 2);
  } else {
    Serial.println("\nWiFi failed – offline mode");
    blinkLED(LED_RED, 3);
  }
}
