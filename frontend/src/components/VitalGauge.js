import React from "react";

const VITAL_CONFIG = {
  heart_rate: {
    label: "Heart Rate",
    unit: "bpm",
    min: 0,
    max: 200,
    ranges: [
      { max: 39, status: "critical", label: "Severe Bradycardia", color: "#ef4444" },
      { max: 49, status: "warning", label: "Bradycardia", color: "#f59e0b" },
      { max: 59, status: "warning", label: "Low Normal", color: "#eab308" },
      { max: 100, status: "normal", label: "Normal", color: "#22c55e" },
      { max: 119, status: "warning", label: "Tachycardia", color: "#f59e0b" },
      { max: 139, status: "warning", label: "High Tachycardia", color: "#f97316" },
      { max: 200, status: "critical", label: "Severe Tachycardia", color: "#ef4444" },
    ],
  },
  oxygen: {
    label: "SpO2",
    unit: "%",
    min: 70,
    max: 100,
    ranges: [
      { max: 84, status: "critical", label: "Severe Hypoxia", color: "#ef4444" },
      { max: 89, status: "critical", label: "Hypoxia", color: "#ef4444" },
      { max: 93, status: "warning", label: "Mild Hypoxia", color: "#f59e0b" },
      { max: 100, status: "normal", label: "Normal", color: "#22c55e" },
    ],
  },
  temperature: {
    label: "Temp",
    unit: "°C",
    min: 34,
    max: 42,
    ranges: [
      { max: 34.9, status: "critical", label: "Severe Hypothermia", color: "#ef4444" },
      { max: 36.0, status: "warning", label: "Hypothermia", color: "#f59e0b" },
      { max: 37.2, status: "normal", label: "Normal", color: "#22c55e" },
      { max: 38.0, status: "warning", label: "Low-Grade Fever", color: "#eab308" },
      { max: 39.0, status: "warning", label: "Fever", color: "#f59e0b" },
      { max: 40.0, status: "critical", label: "High Fever", color: "#f97316" },
      { max: 42, status: "critical", label: "Hyperpyrexia", color: "#ef4444" },
    ],
  },
  systolic_bp: {
    label: "Blood Pressure",
    unit: "mmHg",
    min: 60,
    max: 220,
    ranges: [
      { max: 79, status: "critical", label: "Severe Hypotension", color: "#ef4444" },
      { max: 89, status: "warning", label: "Hypotension", color: "#f59e0b" },
      { max: 120, status: "normal", label: "Normal", color: "#22c55e" },
      { max: 139, status: "warning", label: "Elevated", color: "#eab308" },
      { max: 159, status: "warning", label: "HTN Stage 1", color: "#f59e0b" },
      { max: 179, status: "critical", label: "HTN Stage 2", color: "#f97316" },
      { max: 220, status: "critical", label: "Crisis", color: "#ef4444" },
    ],
  },
};

function getVitalAnalysis(vitalKey, value) {
  const config = VITAL_CONFIG[vitalKey];
  if (!config || value == null) return { color: "#94a3b8", label: "N/A", status: "unknown" };
  for (const r of config.ranges) {
    if (value <= r.max) return r;
  }
  return { color: "#94a3b8", label: "Unknown", status: "unknown" };
}

function GaugeSVG({ vitalKey, value }) {
  const config = VITAL_CONFIG[vitalKey];
  if (!config) return null;

  const analysis = getVitalAnalysis(vitalKey, value);
  const { min, max, label, unit } = config;

  // Semicircular gauge: arc from -180deg to 0deg (left to right)
  const cx = 100, cy = 90, r = 70;
  const startAngle = Math.PI; // 180 degrees (left)
  const endAngle = 0;        // 0 degrees (right)

  // Clamp value within range
  const clamped = value != null ? Math.max(min, Math.min(max, value)) : min;
  const fraction = (clamped - min) / (max - min);
  const needleAngle = startAngle - fraction * Math.PI;

  // Arc path for background
  const arcPath = (startA, endA) => {
    const x1 = cx + r * Math.cos(startA);
    const y1 = cy - r * Math.sin(startA);
    const x2 = cx + r * Math.cos(endA);
    const y2 = cy - r * Math.sin(endA);
    const largeArc = startA - endA > Math.PI ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
  };

  // Colored arc segments
  const arcSegments = [];
  const ranges = config.ranges;
  let prevMax = min;
  for (const range of ranges) {
    const segStart = (prevMax - min) / (max - min);
    const segEnd = (Math.min(range.max, max) - min) / (max - min);
    const a1 = startAngle - segStart * Math.PI;
    const a2 = startAngle - segEnd * Math.PI;
    arcSegments.push(
      <path
        key={range.max}
        d={arcPath(a1, a2)}
        fill="none"
        stroke={range.color}
        strokeWidth="12"
        strokeLinecap="butt"
        opacity="0.3"
      />
    );
    prevMax = range.max;
  }

  // Needle
  const needleLen = r - 8;
  const nx = cx + needleLen * Math.cos(needleAngle);
  const ny = cy - needleLen * Math.sin(needleAngle);

  // Active arc (filled portion)
  const activeArcEnd = startAngle - fraction * Math.PI;

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "12px 8px 8px",
      background: "#fff",
      borderRadius: "12px",
      boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      border: "1px solid #f1f5f9",
      minWidth: "140px",
      flex: 1,
    }}>
      <svg viewBox="0 0 200 110" width="100%" style={{ maxWidth: "180px" }}>
        {/* Background track */}
        <path
          d={arcPath(startAngle, endAngle)}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* Colored range segments */}
        {arcSegments}
        {/* Active fill arc */}
        {value != null && (
          <path
            d={arcPath(startAngle, activeArcEnd)}
            fill="none"
            stroke={analysis.color}
            strokeWidth="14"
            strokeLinecap="round"
          />
        )}
        {/* Needle */}
        {value != null && (
          <>
            <line
              x1={cx}
              y1={cy}
              x2={nx}
              y2={ny}
              stroke={analysis.color}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="5" fill={analysis.color} />
          </>
        )}
        {/* Center value */}
        <text
          x={cx}
          y={cy + 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="22"
          fontWeight="700"
          fill={analysis.color}
        >
          {value != null ? value : "--"}
        </text>
        {/* Min / Max labels */}
        <text x={cx - r - 2} y={cy + 14} textAnchor="middle" fontSize="9" fill="#94a3b8">
          {min}
        </text>
        <text x={cx + r + 2} y={cy + 14} textAnchor="middle" fontSize="9" fill="#94a3b8">
          {max}
        </text>
      </svg>
      <div style={{ fontSize: "11px", fontWeight: 600, color: "#475569", marginTop: "2px" }}>
        {label}
        {value != null && <span style={{ fontWeight: 400, marginLeft: 3, opacity: 0.7 }}>{unit}</span>}
      </div>
      <div style={{
        fontSize: "10px",
        fontWeight: 600,
        color: analysis.color,
        marginTop: "2px",
        letterSpacing: "0.03em",
      }}>
        {value != null ? analysis.label : "No Data"}
      </div>
    </div>
  );
}

function VitalGauges({ item }) {
  const vitals = [
    { key: "heart_rate", vitalKey: "heart_rate" },
    { key: "oxygen", vitalKey: "oxygen" },
    { key: "temperature", vitalKey: "temperature" },
    { key: "systolic_bp", vitalKey: "systolic_bp" },
  ];

  return (
    <div style={{
      display: "flex",
      gap: "12px",
      flexWrap: "wrap",
      marginTop: "16px",
    }}>
      {vitals.map(({ key, vitalKey }) => (
        <GaugeSVG key={key} vitalKey={vitalKey} value={item[key]} />
      ))}
    </div>
  );
}

export default VitalGauges;
export { GaugeSVG, VITAL_CONFIG, getVitalAnalysis };
