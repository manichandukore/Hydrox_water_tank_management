// src/pages/Dashboard.jsx
import React, { useMemo, useState } from 'react';
import TankVisualization3D from '../components/TankVisualization3D';
import GaugeCircle, { ScoreBar } from '../components/GaugeCircle';
import AlertPanel from '../components/AlertPanel';
import PumpControl from '../components/PumpControl';
import SparklineChart, { BarChart } from '../components/SparklineChart';
import { useHydroXData } from '../hooks/useHydroXData';

const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function Dashboard() {
  const { data, history, connected, lastUpdate, togglePump } = useHydroXData();
  const s   = data?.sensors || {};
  const ml  = data?.ml      || {};
  const a   = data?.alerts  || {};
  const pump= data?.pump    || {};
  const [tab, setTab] = useState('overview');

  // History arrays for charts
  const levelHistory = useMemo(() => history.map(h => h.waterLevel  || 0), [history]);
  const tdsHistory   = useMemo(() => history.map(h => h.tds         || 0), [history]);
  const tempHistory  = useMemo(() => history.map(h => h.temperature || 0), [history]);
  const flowHistory  = useMemo(() => history.map(h => h.flowRate    || 0), [history]);
  const currHistory  = useMemo(() => history.map(h => h.pumpCurrent || 0), [history]);

  const weeklyData = useMemo(() => {
    const today = new Date().getDay();
    return days.map((d, i) => ({
      label: d,
      value: 200 + Math.sin(i) * 80 + Math.random() * 50
    }));
  }, []);

  const secondsAgo = Math.floor((Date.now() - lastUpdate) / 1000);

  return (
    <div style={{ minHeight: '100vh', padding: '0' }}>
      {/* ── Header ── */}
      <header style={{
        background: 'linear-gradient(180deg, #020d18 0%, #041829 100%)',
        borderBottom: '1px solid #00d4ff22',
        padding: '12px 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 100,
        backdropFilter: 'blur(20px)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {/* Animated logo */}
          <svg width="36" height="36" viewBox="0 0 36 36">
            <defs>
              <radialGradient id="logoGrad">
                <stop offset="0%" stopColor="#00fff7" />
                <stop offset="100%" stopColor="#00d4ff" />
              </radialGradient>
            </defs>
            <circle cx="18" cy="18" r="16" fill="none" stroke="url(#logoGrad)"
              strokeWidth="2">
              <animateTransform attributeName="transform" type="rotate"
                from="0 18 18" to="360 18 18" dur="8s" repeatCount="indefinite" />
            </circle>
            <path d="M18 8 C14 14, 10 20, 18 26 C26 20, 22 14, 18 8Z"
              fill="url(#logoGrad)" opacity="0.9" />
            <circle cx="18" cy="18" r="3" fill="#fff" opacity="0.8" />
          </svg>
          <div>
            <div style={{
              fontFamily: 'Orbitron', fontSize: '20px', fontWeight: 900,
              background: 'linear-gradient(90deg, #00fff7, #00d4ff, #a259ff)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              letterSpacing: '3px'
            }}>
              HYDROX
            </div>
            <div style={{ fontSize: '10px', color: '#6ca3bf', letterSpacing: '2px' }}>
              AI-POWERED SMART WATER MANAGEMENT
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {/* Connection status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: connected ? '#00ff9d' : '#ffb300',
              boxShadow: connected ? '0 0 10px #00ff9d' : '0 0 10px #ffb300',
              animation: 'blink 2s infinite'
            }} />
            <span style={{ fontSize: '11px', color: '#6ca3bf', fontFamily: 'Orbitron' }}>
              {connected ? 'LIVE' : 'DEMO'}
            </span>
          </div>

          {/* Clock */}
          <ClockWidget />

          {/* Last update */}
          <span style={{ fontSize: '10px', color: '#6ca3bf' }}>
            Updated {secondsAgo}s ago
          </span>
        </div>
      </header>

      {/* ── Tabs ── */}
      <div style={{
        display: 'flex', gap: '2px', padding: '12px 24px 0',
        borderBottom: '1px solid #00d4ff11'
      }}>
        {['overview', 'analytics', 'maintenance', 'settings'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '8px 18px',
            background: tab === t ? '#00d4ff15' : 'transparent',
            border: 'none', borderBottom: tab === t ? '2px solid #00d4ff' : '2px solid transparent',
            color: tab === t ? '#00d4ff' : '#6ca3bf',
            fontFamily: 'Rajdhani', fontWeight: 600, fontSize: '13px',
            letterSpacing: '1.5px', textTransform: 'uppercase',
            cursor: 'pointer', transition: 'all 0.2s'
          }}>
            {t}
          </button>
        ))}
      </div>

      {/* ── Main Content ── */}
      <main style={{ padding: '20px 24px' }}>

        {/* ── KPI Row ── */}
        <div className="grid-4" style={{ marginBottom: '20px' }}>
          {[
            { label: 'Water Level',    value: (s.waterLevel || 0).toFixed(1),    unit: '%',    color: '#00d4ff',  icon: '💧' },
            { label: 'TDS',            value: (s.tds || 0).toFixed(0),           unit: 'ppm',  color: '#a259ff',  icon: '🔬' },
            { label: 'Temperature',    value: (s.temperature || 0).toFixed(1),   unit: '°C',   color: '#ffb300',  icon: '🌡' },
            { label: 'Flow Rate',      value: (s.flowRate || 0).toFixed(2),      unit: 'L/min',color: '#00ff9d',  icon: '🌊' },
          ].map(k => (
            <KpiCard key={k.label} {...k} />
          ))}
        </div>

        {/* ── Central Layout ── */}
        {tab === 'overview' && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '200px 1fr 280px',
            gridTemplateRows: 'auto auto',
            gap: '20px',
          }}>
            {/* Col 1: Tank */}
            <div className="panel" style={{
              padding: '20px', gridRow: '1 / 3',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: '20px'
            }}>
              <TankVisualization3D
                level={s.waterLevel || 0}
                pumpRunning={pump.running || false}
              />
              {/* Mini stats */}
              <div style={{ width: '100%' }}>
                {[
                  { label: 'Volume',   value: `${((s.waterLevel||0)/100 * 1000).toFixed(0)} L` },
                  { label: 'Height',   value: `${(s.waterLevelCm || 0).toFixed(1)} cm` },
                  { label: 'Total Used', value: `${(s.totalFlow || 0).toFixed(1)} L` },
                ].map(i => (
                  <div key={i.label} style={{
                    display: 'flex', justifyContent: 'space-between',
                    padding: '6px 0', borderBottom: '1px solid #00d4ff11',
                    fontSize: '12px'
                  }}>
                    <span style={{ color: '#6ca3bf' }}>{i.label}</span>
                    <span style={{ color: '#00d4ff', fontFamily: 'Orbitron', fontSize: '11px' }}>
                      {i.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Col 2: Charts */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Gauge row */}
              <div className="panel" style={{ padding: '20px' }}>
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: '10px', alignItems: 'center'
                }}>
                  <GaugeCircle value={s.waterLevel || 0}    label="Level"    unit="%"    color="#00d4ff" />
                  <GaugeCircle value={ml.pumpHealthScore||0} label="Health"   unit="%"    color="#00ff9d" max={100} />
                  <GaugeCircle value={ml.waterQualityScore||0} label="Quality" unit="%"  color="#a259ff" max={100} />
                  <GaugeCircle value={s.tds || 0}            label="TDS"      unit="ppm"  color="#ffb300" max={1000} />
                  <GaugeCircle value={s.temperature || 0}    label="Temp"     unit="°C"   color="#ff3860" max={50} />
                </div>
              </div>

              {/* Sparklines 2×2 */}
              <div className="grid-2">
                <div className="panel" style={{ padding: '14px' }}>
                  <SparklineChart data={levelHistory} color="#00d4ff"
                    label="Water Level" unit="%" currentValue={s.waterLevel} />
                </div>
                <div className="panel" style={{ padding: '14px' }}>
                  <SparklineChart data={tdsHistory} color="#a259ff"
                    label="TDS" unit="ppm" currentValue={s.tds} />
                </div>
                <div className="panel" style={{ padding: '14px' }}>
                  <SparklineChart data={tempHistory} color="#ffb300"
                    label="Temperature" unit="°C" currentValue={s.temperature} />
                </div>
                <div className="panel" style={{ padding: '14px' }}>
                  <SparklineChart data={flowHistory} color="#00ff9d"
                    label="Flow Rate" unit="L/min" currentValue={s.flowRate} />
                </div>
              </div>

              {/* Weekly consumption */}
              <div className="panel" style={{ padding: '14px' }}>
                <BarChart data={weeklyData} color="#00d4ff" label="Weekly Water Consumption (L)" />
              </div>
            </div>

            {/* Col 3: Right sidebar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <AlertPanel alerts={a} ml={ml} />
              <PumpControl
                running={pump.running || false}
                current={s.pumpCurrent || 0}
                healthScore={ml.pumpHealthScore || 100}
                rul={ml.predictedRUL || 365}
                onToggle={togglePump}
              />
              {/* AI Predictions */}
              <div className="panel" style={{ padding: '16px' }}>
                <div style={{
                  fontFamily: 'Orbitron', fontSize: '11px', letterSpacing: '2px',
                  color: '#6ca3bf', marginBottom: '14px'
                }}>AI PREDICTIONS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    { label: '📊 Demand Today', value: `${(ml.predictedDemand||0).toFixed(0)} L`, color: '#00d4ff' },
                    { label: '⚙️ Pump RUL',     value: `${(ml.predictedRUL||0).toFixed(0)} days`, color: '#00ff9d' },
                    { label: '💧 Leakage',       value: ml.leakage ? 'DETECTED' : 'Clear',          color: ml.leakage ? '#ff3860' : '#00ff9d' },
                    { label: '🚨 Theft',          value: ml.theft   ? 'DETECTED' : 'Clear',          color: ml.theft   ? '#ff3860' : '#00ff9d' },
                  ].map(p => (
                    <div key={p.label} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '7px 10px', borderRadius: '8px', background: '#0a2a3d',
                      border: `1px solid ${p.color}22`
                    }}>
                      <span style={{ fontSize: '12px', color: '#9ca3af' }}>{p.label}</span>
                      <span style={{ fontSize: '12px', fontFamily: 'Orbitron', color: p.color,
                        textShadow: `0 0 8px ${p.color}` }}>{p.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'analytics' && (
          <AnalyticsTab history={history} s={s} ml={ml} weeklyData={weeklyData}
            currHistory={currHistory} flowHistory={flowHistory} />
        )}

        {tab === 'maintenance' && (
          <MaintenanceTab ml={ml} s={s} />
        )}

        {tab === 'settings' && (
          <SettingsTab />
        )}
      </main>
    </div>
  );
}

// ── Sub-views ────────────────────────────────────────────────────────────────

function KpiCard({ label, value, unit, color, icon }) {
  return (
    <div className="panel animate-float" style={{
      padding: '16px 20px',
      border: `1px solid ${color}33`,
      background: `linear-gradient(135deg, ${color}08, #06243d)`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '11px', color: '#6ca3bf', letterSpacing: '1.5px',
            fontFamily: 'Rajdhani', marginBottom: '6px' }}>
            {label.toUpperCase()}
          </div>
          <div style={{
            fontFamily: 'Orbitron', fontSize: '26px', fontWeight: 700,
            color, textShadow: `0 0 14px ${color}`,
            animation: 'counter-up 0.6s ease-out'
          }}>
            {value}
          </div>
          <div style={{ fontSize: '11px', color: '#6ca3bf', marginTop: '2px' }}>{unit}</div>
        </div>
        <div style={{ fontSize: '28px', opacity: 0.7 }}>{icon}</div>
      </div>
      {/* Animated bottom bar */}
      <div style={{
        position: 'absolute', bottom: 0, left: '20px', right: '20px',
        height: '2px', background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
        animation: 'pulse-glow 2s infinite'
      }} />
    </div>
  );
}

function ClockWidget() {
  const [time, setTime] = React.useState(new Date());
  React.useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div style={{ fontFamily: 'Orbitron', fontSize: '13px', color: '#00d4ff',
      textShadow: '0 0 8px #00d4ff', letterSpacing: '2px' }}>
      {time.toLocaleTimeString()}
    </div>
  );
}

function AnalyticsTab({ history, s, ml, weeklyData, currHistory, flowHistory }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
      <div className="panel" style={{ padding: '20px' }}>
        <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
          letterSpacing: '2px', marginBottom: '16px' }}>CURRENT DRAW</div>
        <SparklineChart data={currHistory} color="#a259ff" label="Current" unit="A"
          currentValue={s.pumpCurrent} height={80} />
      </div>
      <div className="panel" style={{ padding: '20px' }}>
        <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
          letterSpacing: '2px', marginBottom: '16px' }}>FLOW ANALYSIS</div>
        <SparklineChart data={flowHistory} color="#00ff9d" label="Flow" unit="L/min"
          currentValue={s.flowRate} height={80} />
      </div>
      <div className="panel" style={{ padding: '20px', gridColumn: '1 / -1' }}>
        <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
          letterSpacing: '2px', marginBottom: '16px' }}>WEEKLY USAGE PATTERN</div>
        <BarChart data={weeklyData} color="#00d4ff" label="" />
      </div>
      <div className="panel" style={{ padding: '20px' }}>
        <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
          letterSpacing: '2px', marginBottom: '16px' }}>WATER QUALITY SCORES</div>
        <ScoreBar label="Overall Quality" value={ml.waterQualityScore || 78} color="#00d4ff" />
        <ScoreBar label="TDS Score"       value={s.tds < 300 ? 100 : s.tds < 600 ? 70 : 40} color="#a259ff" />
        <ScoreBar label="Temperature OK"  value={s.temperature > 5 && s.temperature < 30 ? 100 : 50} color="#ffb300" />
      </div>
      <div className="panel" style={{ padding: '20px' }}>
        <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
          letterSpacing: '2px', marginBottom: '16px' }}>ML CONFIDENCE</div>
        <ScoreBar label="Demand Forecast" value={87} color="#00ff9d" />
        <ScoreBar label="Leakage Detection" value={93} color="#00d4ff" />
        <ScoreBar label="Failure Prediction" value={81} color="#a259ff" />
        <ScoreBar label="Quality Classifier" value={95} color="#ffb300" />
      </div>
    </div>
  );
}

function MaintenanceTab({ ml, s }) {
  const items = [
    { task: 'Clean tank interior',       due: 45,  priority: 'LOW',    color: '#00ff9d' },
    { task: 'Replace inlet filter',      due: 12,  priority: 'MEDIUM', color: '#ffb300' },
    { task: 'Pump bearing inspection',   due: 5,   priority: 'HIGH',   color: '#ff3860' },
    { task: 'Sensor calibration check',  due: 30,  priority: 'LOW',    color: '#00ff9d' },
    { task: 'TDS probe replacement',     due: 90,  priority: 'LOW',    color: '#00ff9d' },
    { task: 'Electrical connection check', due: 60, priority: 'LOW',   color: '#00ff9d' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '20px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="panel" style={{ padding: '20px' }}>
          <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
            letterSpacing: '2px', marginBottom: '16px' }}>MAINTENANCE SCHEDULE</div>
          {items.map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              padding: '12px', marginBottom: '8px', borderRadius: '10px',
              background: '#0a2a3d', border: `1px solid ${item.color}33`
            }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '50%',
                background: `${item.color}22`, border: `2px solid ${item.color}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'Orbitron', fontSize: '11px', color: item.color,
                flexShrink: 0
              }}>
                {item.due}d
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14px', color: '#e0f7ff', fontWeight: 600 }}>{item.task}</div>
                <div style={{ fontSize: '11px', color: '#6ca3bf' }}>Due in {item.due} days</div>
              </div>
              <span style={{
                padding: '3px 10px', borderRadius: '12px', fontSize: '10px',
                background: `${item.color}22`, border: `1px solid ${item.color}`,
                color: item.color, fontFamily: 'Orbitron', letterSpacing: '1px'
              }}>
                {item.priority}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="panel" style={{ padding: '20px' }}>
          <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
            letterSpacing: '2px', marginBottom: '16px' }}>PUMP HEALTH</div>
          <GaugeCircle value={ml.pumpHealthScore || 82} max={100}
            label="Health Score" unit="%" color="#00ff9d" size={150} />
          <div style={{ marginTop: '16px' }}>
            <ScoreBar label="Mechanical Health" value={ml.pumpHealthScore || 82} color="#00ff9d" />
            <ScoreBar label="Electrical Health"
              value={Math.max(0, 100 - (s.pumpCurrent || 2.5) * 15)} color="#a259ff" />
            <ScoreBar label="Vibration OK"
              value={s.vibration ? 30 : 95} color="#ffb300" />
          </div>
        </div>
        <div className="panel" style={{ padding: '20px' }}>
          <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
            letterSpacing: '2px', marginBottom: '12px' }}>REMAINING USEFUL LIFE</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              fontFamily: 'Orbitron', fontSize: '40px', fontWeight: 900,
              color: '#00d4ff', textShadow: '0 0 20px #00d4ff'
            }}>
              {Math.round(ml.predictedRUL || 299)}
            </div>
            <div style={{ color: '#6ca3bf', fontSize: '13px' }}>days remaining</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsTab() {
  const [settings, setSettings] = React.useState({
    autoMode: true, lowLevelThreshold: 30, highLevelThreshold: 90,
    tdsAlertThreshold: 600, alertSound: true, nightMode: false,
  });

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
      <div className="panel" style={{ padding: '24px' }}>
        <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
          letterSpacing: '2px', marginBottom: '20px' }}>AUTOMATION SETTINGS</div>
        {[
          { key: 'autoMode',    label: 'Auto Pump Mode',    desc: 'AI controls pump automatically' },
          { key: 'alertSound',  label: 'Alert Sounds',      desc: 'Buzzer for critical alerts' },
          { key: 'nightMode',   label: 'Night Mode',        desc: 'Reduce alerts 10PM–6AM' },
        ].map(s => (
          <div key={s.key} style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '14px 0', borderBottom: '1px solid #00d4ff11'
          }}>
            <div>
              <div style={{ fontSize: '14px', color: '#e0f7ff' }}>{s.label}</div>
              <div style={{ fontSize: '11px', color: '#6ca3bf', marginTop: '2px' }}>{s.desc}</div>
            </div>
            <div
              onClick={() => setSettings(p => ({ ...p, [s.key]: !p[s.key] }))}
              style={{
                width: '44px', height: '24px', borderRadius: '12px', cursor: 'pointer',
                background: settings[s.key] ? '#00d4ff' : '#0a2a3d',
                border: `1px solid ${settings[s.key] ? '#00d4ff' : '#6ca3bf33'}`,
                position: 'relative', transition: 'all 0.3s',
                boxShadow: settings[s.key] ? '0 0 12px #00d4ff88' : 'none',
              }}
            >
              <div style={{
                width: '18px', height: '18px', borderRadius: '50%', background: '#fff',
                position: 'absolute', top: '3px',
                left: settings[s.key] ? '23px' : '3px',
                transition: 'left 0.3s ease',
                boxShadow: '0 1px 4px rgba(0,0,0,0.4)'
              }} />
            </div>
          </div>
        ))}
      </div>
      <div className="panel" style={{ padding: '24px' }}>
        <div style={{ fontFamily: 'Orbitron', fontSize: '12px', color: '#6ca3bf',
          letterSpacing: '2px', marginBottom: '20px' }}>THRESHOLD SETTINGS</div>
        {[
          { key: 'lowLevelThreshold',  label: 'Low Level Alert (%)',   min: 5,  max: 50 },
          { key: 'highLevelThreshold', label: 'High Level Stop (%)',   min: 60, max: 99 },
          { key: 'tdsAlertThreshold',  label: 'TDS Alert (ppm)',       min: 100, max: 2000 },
        ].map(f => (
          <div key={f.key} style={{ marginBottom: '20px' }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', marginBottom: '8px'
            }}>
              <span style={{ fontSize: '13px', color: '#e0f7ff' }}>{f.label}</span>
              <span style={{
                fontFamily: 'Orbitron', fontSize: '12px', color: '#00d4ff'
              }}>{settings[f.key]}</span>
            </div>
            <input
              type="range" min={f.min} max={f.max} value={settings[f.key]}
              onChange={e => setSettings(p => ({ ...p, [f.key]: +e.target.value }))}
              style={{
                width: '100%', accentColor: '#00d4ff',
                background: 'transparent', cursor: 'pointer'
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
