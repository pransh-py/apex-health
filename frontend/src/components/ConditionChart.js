import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";

function getConditionColor(confidence) {
  if (confidence > 70) return "#ef4444";
  if (confidence >= 40) return "#f59e0b";
  return "#22c55e";
}

function ConditionChart({ conditions }) {
  if (!conditions || conditions.length === 0) return null;

  const data = conditions.map((c) => ({
    name: c.condition,
    confidence: typeof c.confidence === "number" ? c.confidence : parseFloat(c.confidence) || 0,
  }));

  return (
    <div style={{
      background: "#fff",
      borderRadius: "12px",
      padding: "16px",
      boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      border: "1px solid #f1f5f9",
      marginTop: "16px",
    }}>
      <h4 style={{
        margin: "0 0 12px 0",
        fontSize: "13px",
        color: "#64748b",
        textTransform: "uppercase",
        letterSpacing: "0.05em",
      }}>
        Condition Suggestions
      </h4>
      <p style={{ margin: "0 0 14px 0", fontSize: "12px", color: "#94a3b8" }}>
        Doctor-facing suggestions only. These do not drive routing, assignment, or comparison.
      </p>
      <ResponsiveContainer width="100%" height={Math.max(data.length * 45, 80)}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 50, bottom: 0, left: 0 }}
        >
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: "#475569", fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={150}
          />
          <Tooltip
            contentStyle={{
              background: "rgba(255,255,255,0.95)",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(val) => [`${val.toFixed(1)}%`, "Confidence"]}
          />
          <Bar dataKey="confidence" radius={[0, 6, 6, 0]} barSize={20}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={getConditionColor(entry.confidence)} />
            ))}
            <LabelList
              dataKey="confidence"
              position="right"
              formatter={(v) => `${v.toFixed(1)}%`}
              style={{ fontSize: "11px", fontWeight: 600, fill: "#475569" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ConditionChart;
