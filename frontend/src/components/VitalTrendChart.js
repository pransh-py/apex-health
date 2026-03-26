import React, { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceArea,
  ResponsiveContainer,
} from "recharts";

const VITAL_CHART_CONFIG = {
  heart_rate: {
    label: "Heart Rate",
    unit: "bpm",
    color: "#ef4444",
    bands: [
      { y1: 0, y2: 60, fill: "#ef4444", label: "Low" },
      { y1: 60, y2: 100, fill: "#22c55e", label: "Normal" },
      { y1: 100, y2: 130, fill: "#f59e0b", label: "Warning" },
      { y1: 130, y2: 200, fill: "#ef4444", label: "Critical" },
    ],
    domain: [40, 180],
  },
  oxygen: {
    label: "SpO2",
    unit: "%",
    color: "#3b82f6",
    bands: [
      { y1: 70, y2: 90, fill: "#ef4444", label: "Low" },
      { y1: 90, y2: 94, fill: "#f59e0b", label: "Warning" },
      { y1: 94, y2: 100, fill: "#22c55e", label: "Normal" },
    ],
    domain: [80, 100],
  },
  temperature: {
    label: "Temperature",
    unit: "°C",
    color: "#f97316",
    bands: [
      { y1: 34, y2: 36.1, fill: "#3b82f6", label: "Low" },
      { y1: 36.1, y2: 37.2, fill: "#22c55e", label: "Normal" },
      { y1: 37.2, y2: 38.5, fill: "#f59e0b", label: "Fever" },
      { y1: 38.5, y2: 42, fill: "#ef4444", label: "High Fever" },
    ],
    domain: [35, 41],
  },
  systolic_bp: {
    label: "Blood Pressure",
    unit: "mmHg",
    color: "#8b5cf6",
    bands: [
      { y1: 60, y2: 90, fill: "#f59e0b", label: "Low" },
      { y1: 90, y2: 120, fill: "#22c55e", label: "Normal" },
      { y1: 120, y2: 140, fill: "#eab308", label: "Elevated" },
      { y1: 140, y2: 180, fill: "#f59e0b", label: "High" },
      { y1: 180, y2: 220, fill: "#ef4444", label: "Crisis" },
    ],
    domain: [70, 200],
  },
};

function VitalTrendChart({ vitalHistory }) {
  const [activeVital, setActiveVital] = useState("heart_rate");
  const config = VITAL_CHART_CONFIG[activeVital];

  if (!vitalHistory || vitalHistory.length === 0) {
    return (
      <div style={{
        padding: "20px",
        textAlign: "center",
        color: "#94a3b8",
        fontSize: "13px",
        background: "#fff",
        borderRadius: "12px",
        border: "1px solid #f1f5f9",
      }}>
        No vital history available
      </div>
    );
  }

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div style={{
      background: "#fff",
      borderRadius: "12px",
      padding: "16px",
      boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      border: "1px solid #f1f5f9",
    }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "12px",
      }}>
        <h4 style={{
          margin: 0,
          fontSize: "13px",
          color: "#64748b",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}>
          Vital Trends
        </h4>
        <div style={{ display: "flex", gap: "6px" }}>
          {Object.keys(VITAL_CHART_CONFIG).map((key) => (
            <button
              key={key}
              onClick={() => setActiveVital(key)}
              style={{
                padding: "4px 10px",
                fontSize: "11px",
                fontWeight: activeVital === key ? 700 : 500,
                border: "1px solid",
                borderColor: activeVital === key ? VITAL_CHART_CONFIG[key].color : "#e2e8f0",
                background: activeVital === key ? VITAL_CHART_CONFIG[key].color + "15" : "#fff",
                color: activeVital === key ? VITAL_CHART_CONFIG[key].color : "#64748b",
                borderRadius: "6px",
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              {VITAL_CHART_CONFIG[key].label}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={vitalHistory} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
          {config.bands.map((band, i) => (
            <ReferenceArea
              key={i}
              y1={band.y1}
              y2={band.y2}
              fill={band.fill}
              fillOpacity={0.07}
            />
          ))}
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatTime}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            axisLine={{ stroke: "#e2e8f0" }}
            tickLine={false}
          />
          <YAxis
            domain={config.domain}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            width={35}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(255,255,255,0.95)",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              fontSize: "12px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            }}
            labelFormatter={formatTime}
            formatter={(val) => [`${val} ${config.unit}`, config.label]}
          />
          <Line
            type="monotone"
            dataKey={activeVital}
            stroke={config.color}
            strokeWidth={2.5}
            dot={{ r: 4, fill: config.color, strokeWidth: 2, stroke: "#fff" }}
            activeDot={{ r: 6, fill: config.color, stroke: "#fff", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default VitalTrendChart;
