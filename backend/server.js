/**
 * HydroX – Backend REST API
 * Node.js + Express  |  Firebase Admin  |  Python ML inference
 */

const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const rateLimit    = require('express-rate-limit');
const admin        = require('firebase-admin');
const { spawn }    = require('child_process');
const path         = require('path');
require('dotenv').config();

const app = express();

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));

// ── Firebase Admin ─────────────────────────────────────────────────────────────
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
let serviceAccount;
if (serviceAccountJson) {
  try {
    serviceAccount = JSON.parse(serviceAccountJson);
  } catch (err) {
    console.error('Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err.message);
    process.exit(1);
  }
} else {
  serviceAccount = require('./serviceAccountKey.json');
}

admin.initializeApp({
  credential:   admin.credential.cert(serviceAccount),
  databaseURL:  process.env.FIREBASE_DB_URL
});
const db = admin.database();

// ── Routes ────────────────────────────────────────────────────────────────────

/** GET / – API info */
app.get('/', (req, res) => {
  res.json({
    name: 'HydroX API',
    version: '2.0',
    status: 'running',
    endpoints: {
      'GET /api/sensor': 'Latest sensor readings',
      'GET /api/history': 'Time-series data (24h)',
      'POST /api/pump/control': 'Toggle pump on/off',
      'GET /api/ml/predict': 'ML predictions',
      'GET /api/alerts': 'Recent alerts',
      'GET /api/health': 'Health check',
      'GET /api/stream': 'Real-time SSE stream'
    },
    frontend: 'http://localhost:5173'
  });
});

/** GET /api/sensor – latest sensor readings */
app.get('/api/sensor', async (req, res) => {
  try {
    const snap = await db.ref('/hydrox').once('value');
    res.json({ success: true, data: snap.val() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/** GET /api/history?hours=24 – time-series data */
app.get('/api/history', async (req, res) => {
  const hours = parseInt(req.query.hours) || 24;
  const cutoff = Date.now() - hours * 3600 * 1000;
  try {
    const snap = await db.ref('/hydrox/history')
      .orderByChild('timestamp')
      .startAt(cutoff / 1000)
      .limitToLast(500)
      .once('value');
    const rows = [];
    snap.forEach(child => rows.push(child.val()));
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/** POST /api/pump/control – toggle pump */
app.post('/api/pump/control', async (req, res) => {
  const { action } = req.body; // 'on' | 'off'
  if (!['on', 'off'].includes(action))
    return res.status(400).json({ error: 'action must be on|off' });
  try {
    await db.ref('/hydrox/commands/pump').set(action);
    res.json({ success: true, message: `Pump command: ${action}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/** GET /api/ml/predict – run ML inference */
app.get('/api/ml/predict', async (req, res) => {
  const snap = await db.ref('/hydrox/sensors').once('value');
  const s    = snap.val() || {};

  const inputData = {
    water_level_pct: s.waterLevel      || 50,
    tds:             s.tds             || 250,
    temperature:     s.temperature     || 24,
    flow_rate:       s.flowRate        || 2,
    current:         s.pumpCurrent     || 2.5,
    vibration:       s.vibration ? 1 : 0,
    pump_on:         s.pump ? 1 : 0,
    hour:            new Date().getHours(),
    day_of_week:     new Date().getDay(),
    day_of_month:    new Date().getDate(),
    month:           new Date().getMonth() + 1,
    pump_age_days:   0   // Replace with real value from DB
  };

  runPythonInference(inputData)
    .then(result => res.json({ success: true, predictions: result }))
    .catch(err  => res.status(500).json({ success: false, error: err.message }));
});

/** GET /api/alerts – recent alerts */
app.get('/api/alerts', async (req, res) => {
  try {
    const snap = await db.ref('/hydrox/alerts').once('value');
    res.json({ success: true, data: snap.val() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/** POST /api/alerts/clear – clear alert */
app.post('/api/alerts/clear', async (req, res) => {
  await db.ref('/hydrox/alerts/latest').set('NONE');
  res.json({ success: true });
});

/** GET /api/health – health check */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now(), version: '2.0' });
});

// ── SSE: Real-time stream ─────────────────────────────────────────────────────
app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type',  'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection',    'keep-alive');

  const ref = db.ref('/hydrox');
  const handler = snap => {
    res.write(`data: ${JSON.stringify(snap.val())}\n\n`);
  };
  ref.on('value', handler);
  req.on('close', () => ref.off('value', handler));
});

// ── Python inference helper ───────────────────────────────────────────────────
function runPythonInference(data) {
  return new Promise((resolve, reject) => {
    const py = spawn('python', [
      path.join(__dirname, '../ml_models/inference.py'),
      JSON.stringify(data)
    ]);
    let out = '';
    py.stdout.on('data', d => out += d);
    py.stderr.on('data', d => console.error('PY:', d.toString()));
    py.on('close', code => {
      if (code !== 0) return reject(new Error(`Python exited ${code}`));
      try { resolve(JSON.parse(out)); }
      catch { reject(new Error('Invalid JSON from inference')); }
    });
  });
}

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`HydroX API running on port ${PORT}`));
module.exports = app;
