// src/components/GaugeCircle.jsx
import React, { useState, useEffect, useRef } from 'react';

export default function GaugeCircle({
  value = 0, max = 100, label = '', unit = '',
  color = '#00d4ff', size = 120, strokeWidth = 10
}) {
  const [animated, setAnimated] = useState(0);
  const ref = useRef(0);

  useEffect(() => {
    const target = Math.max(0, Math.min(max, value));
    const id = setInterval(() => {
      const diff = target - ref.current;
      if (Math.abs(diff) < 0.5) { ref.current = target; setAnimated(target); clearInterval(id); return; }
      ref.current += diff * 0.08;
      setAnimated(ref.current);
    }, 16);
    return () => clearInterval(id);
  }, [value, max]);

  const r = (size - strokeWidth * 2) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const arcLength = circumference * 0.75; // 270° arc
  const dashOffset = arcLength * (1 - animated / max);
  const startAngle = 135; // degrees
  const pct = (animated / max) * 100;

  // Color by value
  const dynamicColor = pct > 70 ? color : pct > 40 ? '#ffb300' : '#ff3860';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-135deg)' }}>
          {/* Background track */}
          <circle cx={cx} cy={cy} r={r}
            fill="none" stroke="#0a2a3d" strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference - arcLength}`}
            strokeLinecap="round"
          />
          {/* Value arc */}
          <circle cx={cx} cy={cy} r={r}
            fill="none"
            stroke={dynamicColor}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength - dashOffset} ${circumference - (arcLength - dashOffset)}`}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 6px ${dynamicColor})`,
              transition: 'stroke-dasharray 0.05s ease'
            }}
          />
          {/* Tick marks */}
          {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
            const angle = (startAngle + t * 270) * (Math.PI / 180);
            const innerR = r - strokeWidth / 2 - 3;
            const outerR = r + strokeWidth / 2 + 2;
            return (
              <line key={i}
                x1={cx + innerR * Math.cos(angle)} y1={cy + innerR * Math.sin(angle)}
                x2={cx + outerR * Math.cos(angle)} y2={cy + outerR * Math.sin(angle)}
                stroke="#00d4ff33" strokeWidth="1.5"
              />
            );
          })}
        </svg>
        {/* Center value */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center', lineHeight: 1.1
        }}>
          <div style={{
            fontFamily: 'Orbitron, monospace',
            fontSize: size > 100 ? '20px' : '14px',
            fontWeight: 700,
            color: dynamicColor,
            textShadow: `0 0 12px ${dynamicColor}`,
          }}>
            {typeof animated === 'number' ? animated.toFixed(0) : animated}
          </div>
          {unit && <div style={{ fontSize: '10px', color: '#6ca3bf', marginTop: '1px' }}>{unit}</div>}
        </div>
      </div>
      <div style={{
        fontFamily: 'Rajdhani', fontSize: '11px', fontWeight: 600,
        color: '#6ca3bf', letterSpacing: '1.5px', textTransform: 'uppercase',
        textAlign: 'center'
      }}>
        {label}
      </div>
    </div>
  );
}

/* Mini score bar */
export function ScoreBar({ label, value, max = 100, color = '#00d4ff' }) {
  const pct = (value / max) * 100;
  const barColor = pct > 70 ? color : pct > 40 ? '#ffb300' : '#ff3860';
  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', color: '#6ca3bf', fontFamily: 'Rajdhani' }}>{label}</span>
        <span style={{ fontSize: '12px', color: barColor, fontFamily: 'Orbitron', fontWeight: 700 }}>
          {value.toFixed(1)}%
        </span>
      </div>
      <div style={{
        height: '6px', background: '#0a2a3d', borderRadius: '3px', overflow: 'hidden'
      }}>
        <div style={{
          height: '100%', width: `${pct}%`, background: barColor,
          borderRadius: '3px',
          boxShadow: `0 0 8px ${barColor}`,
          transition: 'width 0.6s ease'
        }} />
      </div>
    </div>
  );
}
