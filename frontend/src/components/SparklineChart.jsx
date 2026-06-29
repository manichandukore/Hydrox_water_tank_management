// src/components/SparklineChart.jsx
import React, { useRef, useEffect } from 'react';

export default function SparklineChart({
  data = [], color = '#00d4ff', height = 60, label = '', unit = '',
  showArea = true, currentValue = null
}) {
  const svgRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || data.length < 2) return;
    const svg = svgRef.current;
    const W = svg.clientWidth || 300;
    const H = height;
    const pad = 4;

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    const toX = i => pad + (i / (data.length - 1)) * (W - pad * 2);
    const toY = v => H - pad - ((v - min) / range) * (H - pad * 2);

    const pts = data.map((v, i) => `${toX(i)},${toY(v)}`).join(' ');
    const lastX = toX(data.length - 1);
    const lastY = toY(data[data.length - 1]);

    // Polyline
    const line = svg.querySelector('.spark-line');
    if (line) line.setAttribute('points', pts);

    // Area
    if (showArea) {
      const area = svg.querySelector('.spark-area');
      if (area) {
        area.setAttribute('d',
          `M${toX(0)},${H} ` +
          data.map((v, i) => `L${toX(i)},${toY(v)}`).join(' ') +
          ` L${lastX},${H} Z`
        );
      }
    }

    // Dot
    const dot = svg.querySelector('.spark-dot');
    if (dot) { dot.setAttribute('cx', lastX); dot.setAttribute('cy', lastY); }

  }, [data, height]);

  return (
    <div>
      <div style={{
        display: 'flex', justifyContent: 'space-between', marginBottom: '4px'
      }}>
        <span style={{ fontSize: '11px', color: '#6ca3bf', fontFamily: 'Rajdhani', letterSpacing: '1px' }}>
          {label.toUpperCase()}
        </span>
        {currentValue !== null && (
          <span style={{
            fontSize: '13px', fontWeight: 700, color, fontFamily: 'Orbitron'
          }}>
            {typeof currentValue === 'number' ? currentValue.toFixed(1) : currentValue}
            <span style={{ fontSize: '10px', marginLeft: '2px' }}>{unit}</span>
          </span>
        )}
      </div>
      <svg
        ref={svgRef}
        width="100%"
        height={height}
        style={{ overflow: 'visible' }}
      >
        <defs>
          <linearGradient id={`area-${label}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {showArea && (
          <path className="spark-area"
            fill={`url(#area-${label})`}
            d="M0,60 L0,60 Z"
          />
        )}
        <polyline className="spark-line"
          points="0,30 1,30"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
          style={{ filter: `drop-shadow(0 0 4px ${color})` }}
        />
        <circle className="spark-dot"
          cx="0" cy="30" r="3"
          fill={color}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }}
        >
          <animate attributeName="r" values="3;5;3" dur="1.5s" repeatCount="indefinite" />
        </circle>
      </svg>
    </div>
  );
}

/* Multi-line chart for daily/weekly stats */
export function BarChart({ data = [], color = '#00d4ff', label = '' }) {
  if (!data.length) return null;
  const max = Math.max(...data.map(d => d.value || 0)) || 1;

  return (
    <div>
      <div style={{ fontSize: '11px', color: '#6ca3bf', marginBottom: '8px', letterSpacing: '1px' }}>
        {label.toUpperCase()}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '60px' }}>
        {data.map((d, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
            <div style={{
              width: '100%', background: `${color}22`, borderRadius: '3px 3px 0 0',
              height: `${(d.value / max) * 56}px`,
              position: 'relative', overflow: 'hidden',
              border: `1px solid ${color}44`, borderBottom: 'none',
              minHeight: '4px',
            }}>
              <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                background: `linear-gradient(0deg, ${color} 0%, ${color}88 100%)`,
                height: '100%',
                boxShadow: `0 0 8px ${color}66`,
                transition: 'height 0.6s ease'
              }} />
            </div>
            <span style={{ fontSize: '9px', color: '#6ca3bf', fontFamily: 'Rajdhani' }}>
              {d.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
