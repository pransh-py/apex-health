import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const RISK_COLORS = {
  High: "#ef4444",
  Moderate: "#f59e0b",
  Low: "#22c55e",
  Unknown: "#94a3b8",
};

function RiskDistributionChart({ triageList }) {
  // Count risk levels
  const counts = { High: 0, Moderate: 0, Low: 0 };
  (triageList || []).forEach((t) => {
    const risk = t.predicted_risk || "";
    if (risk.toLowerCase().includes("high") || risk.toLowerCase().includes("critical")) {
      counts.High++;
    } else if (risk.toLowerCase().includes("moderate") || risk.toLowerCase().includes("medium")) {
      counts.Moderate++;
    } else if (risk.toLowerCase().includes("low")) {
      counts.Low++;
    }
  });

  const data = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));

  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) {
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
        No risk data available
      </div>
    );
  }

  return (
    <div style={{
      background: "#fff",
      borderRadius: "12px",
      padding: "16px",
      boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      border: "1px solid #f1f5f9",
    }}>
      <h4 style={{
        margin: "0 0 8px 0",
        fontSize: "13px",
        color: "#64748b",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
      }}>
        Risk Distribution
      </h4>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div style={{ width: "140px", height: "140px", position: "relative" }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={60}
                paddingAngle={3}
                dataKey="value"
                strokeWidth={0}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={RISK_COLORS[entry.name] || RISK_COLORS.Unknown} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "rgba(255,255,255,0.95)",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(val, name) => [`${val} patients`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center text */}
          <div style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            textAlign: "center",
            pointerEvents: "none",
          }}>
            <div style={{ fontSize: "20px", fontWeight: 700, color: "#1e293b", lineHeight: 1 }}>
              {total}
            </div>
            <div style={{ fontSize: "9px", color: "#94a3b8", marginTop: "2px" }}>
              patients
            </div>
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {data.map((entry) => (
            <div key={entry.name} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div style={{
                width: "10px",
                height: "10px",
                borderRadius: "3px",
                background: RISK_COLORS[entry.name] || RISK_COLORS.Unknown,
              }} />
              <span style={{ fontSize: "12px", color: "#475569", fontWeight: 500 }}>
                {entry.name}
              </span>
              <span style={{ fontSize: "12px", color: "#94a3b8", fontWeight: 600 }}>
                {entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default RiskDistributionChart;
