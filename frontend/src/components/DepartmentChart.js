import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const DEPT_COLORS = {
  Emergency: "#ef4444",
  General_Medicine: "#3b82f6",
  Cardiology: "#f43f5e",
  Neurology: "#8b5cf6",
  Pulmonology: "#06b6d4",
  Gastroenterology: "#f59e0b",
  Orthopedics: "#10b981",
  Pediatrics: "#ec4899",
  Nephrology: "#6366f1",
  Endocrinology: "#14b8a6",
};

function DepartmentChart({ triageData, emergencyData }) {
  // Count patients per department from both sources
  const deptCounts = {};

  (triageData || []).forEach((item) => {
    const dept = item.recommended_department || "Unassigned";
    if (!deptCounts[dept]) deptCounts[dept] = { triage: 0, emergency: 0 };
    deptCounts[dept].triage++;
  });

  (emergencyData || []).forEach((item) => {
    const dept = item.department || "Emergency";
    if (!deptCounts[dept]) deptCounts[dept] = { triage: 0, emergency: 0 };
    deptCounts[dept].emergency++;
  });

  const data = Object.entries(deptCounts)
    .map(([name, counts]) => ({
      name: name.replace(/_/g, " "),
      rawName: name,
      total: counts.triage + counts.emergency,
      triage: counts.triage,
      emergency: counts.emergency,
    }))
    .sort((a, b) => b.total - a.total);

  if (data.length === 0) {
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
        No department data available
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
        margin: "0 0 12px 0",
        fontSize: "13px",
        color: "#64748b",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
      }}>
        Department Load
      </h4>
      <ResponsiveContainer width="100%" height={Math.max(data.length * 40, 120)}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 10, bottom: 0, left: 0 }}
        >
          <XAxis
            type="number"
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: "#475569" }}
            axisLine={false}
            tickLine={false}
            width={110}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(255,255,255,0.95)",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(val, name) => [
              `${val} patients`,
              name === "triage" ? "Triage" : "Emergency",
            ]}
          />
          <Bar dataKey="triage" stackId="a" radius={[0, 0, 0, 0]} barSize={18}>
            {data.map((entry) => (
              <Cell
                key={entry.rawName}
                fill={DEPT_COLORS[entry.rawName] || "#94a3b8"}
                fillOpacity={0.8}
              />
            ))}
          </Bar>
          <Bar dataKey="emergency" stackId="a" radius={[0, 4, 4, 0]} barSize={18}>
            {data.map((entry) => (
              <Cell
                key={entry.rawName}
                fill={DEPT_COLORS[entry.rawName] || "#94a3b8"}
                fillOpacity={0.45}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      {/* Legend */}
      <div style={{ display: "flex", gap: "16px", marginTop: "8px", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#64748b" }}>
          <div style={{ width: 12, height: 8, borderRadius: 2, background: "#3b82f6", opacity: 0.8 }} />
          Triage
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#64748b" }}>
          <div style={{ width: 12, height: 8, borderRadius: 2, background: "#3b82f6", opacity: 0.45 }} />
          Emergency
        </div>
      </div>
    </div>
  );
}

export default DepartmentChart;
