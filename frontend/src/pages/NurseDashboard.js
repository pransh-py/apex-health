import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./NurseDashboard.css";
import Layout from "../components/Layout";
import DepartmentChart from "../components/DepartmentChart";
import RiskDistributionChart from "../components/RiskDistributionChart";

function getCookie(name) {
  let cookieValue = null;
  if (document.cookie && document.cookie !== "") {
    const cookies = document.cookie.split(";");
    for (let cookie of cookies) {
      cookie = cookie.trim();
      if (cookie.startsWith(name + "=")) {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
        break;
      }
    }
  }
  return cookieValue;
}

function getRiskClass(risk) {
  if (!risk) return "risk-unknown";
  const r = risk.toLowerCase();
  if (r === "high" || r === "critical") return "risk-high";
  if (r === "moderate" || r === "medium") return "risk-moderate";
  if (r === "low") return "risk-low";
  return "risk-unknown";
}

// Vital range analysis (matches backend vital_analysis.py)
const VITAL_RANGES = {
  heart_rate: [
    { min: 0, max: 39, status: "critical", label: "Severe Bradycardia", color: "#ef4444" },
    { min: 40, max: 49, status: "warning", label: "Bradycardia", color: "#f59e0b" },
    { min: 50, max: 59, status: "warning", label: "Low Normal", color: "#eab308" },
    { min: 60, max: 100, status: "normal", label: "Normal", color: "#22c55e" },
    { min: 101, max: 119, status: "warning", label: "Tachycardia", color: "#f59e0b" },
    { min: 120, max: 139, status: "warning", label: "High Tachycardia", color: "#f97316" },
    { min: 140, max: 999, status: "critical", label: "Severe Tachycardia", color: "#ef4444" },
  ],
  oxygen: [
    { min: 0, max: 84, status: "critical", label: "Severe Hypoxia", color: "#ef4444" },
    { min: 85, max: 89, status: "critical", label: "Hypoxia", color: "#ef4444" },
    { min: 90, max: 93, status: "warning", label: "Mild Hypoxia", color: "#f59e0b" },
    { min: 94, max: 100, status: "normal", label: "Normal", color: "#22c55e" },
  ],
  temperature: [
    { min: 0, max: 34.9, status: "critical", label: "Severe Hypothermia", color: "#ef4444" },
    { min: 35.0, max: 36.0, status: "warning", label: "Hypothermia", color: "#f59e0b" },
    { min: 36.1, max: 37.2, status: "normal", label: "Normal", color: "#22c55e" },
    { min: 37.3, max: 38.0, status: "warning", label: "Low-Grade Fever", color: "#eab308" },
    { min: 38.1, max: 39.0, status: "warning", label: "Fever", color: "#f59e0b" },
    { min: 39.1, max: 40.0, status: "critical", label: "High Fever", color: "#f97316" },
    { min: 40.1, max: 99.0, status: "critical", label: "Hyperpyrexia", color: "#ef4444" },
  ],
  systolic_bp: [
    { min: 0, max: 79, status: "critical", label: "Severe Hypotension", color: "#ef4444" },
    { min: 80, max: 89, status: "warning", label: "Hypotension", color: "#f59e0b" },
    { min: 90, max: 120, status: "normal", label: "Normal", color: "#22c55e" },
    { min: 121, max: 139, status: "warning", label: "Elevated", color: "#eab308" },
    { min: 140, max: 159, status: "warning", label: "HTN Stage 1", color: "#f59e0b" },
    { min: 160, max: 179, status: "critical", label: "HTN Stage 2", color: "#f97316" },
    { min: 180, max: 999, status: "critical", label: "Crisis", color: "#ef4444" },
  ],
};

function analyzeVital(vitalName, value) {
  if (value == null || !VITAL_RANGES[vitalName]) return null;
  const ranges = VITAL_RANGES[vitalName];
  for (const r of ranges) {
    if (value >= r.min && value <= r.max) return r;
  }
  return { status: "unknown", label: "Unknown", color: "#6b7280" };
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function NurseDashboard() {
  const [data, setData] = useState([]);
  const [nurseName, setNurseName] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // CSV upload state
  const [csvResults, setCsvResults] = useState(null);
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvError, setCsvError] = useState("");
  const [showCsv, setShowCsv] = useState(false);

  const handleCsvUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvLoading(true);
    setCsvError("");
    setCsvResults(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("http://localhost:8000/api/vitals/csv-analyze/", {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRFToken": getCookie("csrftoken") },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setCsvError(json.error || "Upload failed");
      } else {
        setCsvResults(json);
      }
    } catch {
      setCsvError("Network error uploading CSV");
    } finally {
      setCsvLoading(false);
      e.target.value = "";
    }
  }, []);

  // Protect route + get nurse name
  useEffect(() => {
    fetch("http://localhost:8000/api/user-role/", {
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) {
          navigate("/login");
          return null;
        }
        return res.json();
      })
      .then((roleData) => {
        if (!roleData) return;
        if (roleData.role !== "nurse") {
          navigate("/login");
          return;
        }
        setNurseName(roleData.name || "");
      });
  }, [navigate]);

  // Load dashboard data
  useEffect(() => {
    fetch("http://localhost:8000/api/nurse-dashboard/", {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((result) => {
        if (Array.isArray(result)) setData(result);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleLogout = async () => {
    const csrfToken = getCookie("csrftoken");
    await fetch("http://localhost:8000/api/logout/", {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRFToken": csrfToken },
    });
    navigate("/login");
  };

  if (loading) return <div className="nurse-loading">Loading...</div>;

  return (
    <Layout role="nurse" userName={nurseName} onLogout={handleLogout}>
    <div className="nurse-page">
      {/* Main */}
      <main className="nurse-main">
        {/* Action Buttons */}
        <div className="nurse-actions">
          <button
            className="action-btn action-btn-emergency"
            onClick={() => navigate("/nurse/emergency")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
            Emergency Cases
          </button>
          <button
            className="action-btn action-btn-inpatient"
            onClick={() => navigate("/nurse/inpatients")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Inpatients
          </button>
        </div>

        {/* CSV Dataset Analysis */}
        <div style={{ marginBottom: "20px" }}>
          <button
            onClick={() => setShowCsv((p) => !p)}
            style={{
              padding: "10px 18px",
              background: showCsv ? "#4361ee" : "#f8fafc",
              color: showCsv ? "#fff" : "#4361ee",
              border: "1px solid #4361ee",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            CSV Dataset Analysis
          </button>

          {showCsv && (
            <div style={{
              marginTop: "12px",
              padding: "16px",
              background: "#fff",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
            }}>
              <p style={{ color: "#475569", fontSize: "13px", margin: "0 0 12px 0" }}>
                Upload a CSV with vital columns (<code>Age, Gender, Heart_Rate, Oxygen, Temperature, Systolic_BP</code> + symptom/history booleans) to run batch ML predictions.
              </p>
              <label style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 18px",
                background: "#f1f5f9",
                border: "2px dashed #cbd5e1",
                borderRadius: "10px",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: 600,
                color: "#475569",
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                {csvLoading ? "Analyzing..." : "Choose CSV File"}
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpload}
                  disabled={csvLoading}
                  style={{ display: "none" }}
                />
              </label>

              {csvError && (
                <div style={{
                  marginTop: "12px",
                  padding: "10px 14px",
                  background: "rgba(239,68,68,0.08)",
                  border: "1px solid rgba(239,68,68,0.2)",
                  borderRadius: "8px",
                  color: "#ef4444",
                  fontSize: "12px",
                }}>
                  {csvError}
                </div>
              )}

              {csvResults && (
                <div style={{ marginTop: "16px" }}>
                  <div style={{ display: "flex", gap: "12px", marginBottom: "12px", flexWrap: "wrap" }}>
                    <span style={{
                      padding: "6px 12px", background: "#f0fdf4", border: "1px solid #bbf7d0",
                      borderRadius: "8px", fontSize: "12px", fontWeight: 600, color: "#16a34a",
                    }}>
                      {csvResults.total_rows} rows analyzed
                    </span>
                    <span style={{
                      padding: "6px 12px", background: "#fef2f2", border: "1px solid #fecaca",
                      borderRadius: "8px", fontSize: "12px", fontWeight: 600, color: "#ef4444",
                    }}>
                      {csvResults.results.filter((r) => r.predicted_risk === "High").length} High Risk
                    </span>
                    <span style={{
                      padding: "6px 12px", background: "#fffbeb", border: "1px solid #fde68a",
                      borderRadius: "8px", fontSize: "12px", fontWeight: 600, color: "#d97706",
                    }}>
                      {csvResults.results.filter((r) => r.predicted_risk === "Moderate" || r.predicted_risk === "Medium").length} Moderate
                    </span>
                    <span style={{
                      padding: "6px 12px", background: "#f0fdf4", border: "1px solid #bbf7d0",
                      borderRadius: "8px", fontSize: "12px", fontWeight: 600, color: "#22c55e",
                    }}>
                      {csvResults.results.filter((r) => r.predicted_risk === "Low").length} Low Risk
                    </span>
                  </div>

                  {/* Risk distribution chart for CSV results */}
                  <div style={{ marginBottom: "16px" }}>
                    <RiskDistributionChart triageList={csvResults.results.filter((r) => !r.error).map((r) => ({ predicted_risk: r.predicted_risk }))} />
                  </div>

                  {/* Results table */}
                  <div style={{ overflowX: "auto", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                      <thead>
                        <tr style={{ background: "#f8fafc" }}>
                          <th style={{ padding: "10px 12px", textAlign: "left", color: "#475569", fontWeight: 700, borderBottom: "2px solid #e2e8f0" }}>Row</th>
                          <th style={{ padding: "10px 12px", textAlign: "left", color: "#475569", fontWeight: 700, borderBottom: "2px solid #e2e8f0" }}>Risk</th>
                          <th style={{ padding: "10px 12px", textAlign: "left", color: "#475569", fontWeight: 700, borderBottom: "2px solid #e2e8f0" }}>Dept</th>
                          <th style={{ padding: "10px 12px", textAlign: "left", color: "#475569", fontWeight: 700, borderBottom: "2px solid #e2e8f0" }}>Conditions</th>
                          <th style={{ padding: "10px 12px", textAlign: "left", color: "#475569", fontWeight: 700, borderBottom: "2px solid #e2e8f0" }}>Alerts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {csvResults.results.slice(0, 100).map((r) => {
                          if (r.error) {
                            return (
                              <tr key={r.row} style={{ background: "rgba(239,68,68,0.05)" }}>
                                <td style={{ padding: "8px 12px", borderBottom: "1px solid #f1f5f9" }}>{r.row}</td>
                                <td colSpan={4} style={{ padding: "8px 12px", color: "#ef4444", borderBottom: "1px solid #f1f5f9" }}>{r.error}</td>
                              </tr>
                            );
                          }
                          const riskColor = r.predicted_risk === "High" ? "#ef4444" : r.predicted_risk === "Low" ? "#22c55e" : "#f59e0b";
                          return (
                            <tr key={r.row}>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid #f1f5f9", fontWeight: 600 }}>{r.row}</td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid #f1f5f9" }}>
                                <span style={{
                                  padding: "3px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: 700,
                                  background: `${riskColor}15`, color: riskColor, border: `1px solid ${riskColor}30`,
                                }}>
                                  {r.predicted_risk} ({r.risk_confidence}%)
                                </span>
                              </td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid #f1f5f9", color: "#334155", fontWeight: 500 }}>{r.predicted_department}</td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid #f1f5f9" }}>
                                {r.predicted_conditions?.length > 0
                                  ? r.predicted_conditions.map((c) => (
                                      <span key={c.condition} style={{
                                        display: "inline-block", margin: "2px 4px 2px 0", padding: "2px 6px",
                                        background: "#eef2ff", border: "1px solid #c7d2fe", borderRadius: "4px",
                                        fontSize: "10px", color: "#4338ca", fontWeight: 600,
                                      }}>
                                        {c.condition} ({c.confidence}%)
                                      </span>
                                    ))
                                  : <span style={{ color: "#94a3b8" }}>None</span>}
                              </td>
                              <td style={{ padding: "8px 12px", borderBottom: "1px solid #f1f5f9" }}>
                                {r.alerts?.length > 0
                                  ? r.alerts.map((a, i) => (
                                      <span key={i} style={{
                                        display: "inline-block", margin: "2px 4px 2px 0", padding: "2px 6px",
                                        background: a.severity === "critical" ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)",
                                        border: `1px solid ${a.severity === "critical" ? "rgba(239,68,68,0.3)" : "rgba(245,158,11,0.3)"}`,
                                        borderRadius: "4px", fontSize: "10px", fontWeight: 600,
                                        color: a.severity === "critical" ? "#ef4444" : "#d97706",
                                      }}>
                                        {a.message}
                                      </span>
                                    ))
                                  : <span style={{ color: "#94a3b8" }}>Normal</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {csvResults.results.length > 100 && (
                    <div style={{ textAlign: "center", padding: "8px", color: "#94a3b8", fontSize: "12px" }}>
                      Showing first 100 of {csvResults.results.length} rows
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Department Load Chart */}
        {data.length > 0 && (
          <div style={{ marginBottom: "20px" }}>
            <DepartmentChart
              triageData={data.filter((d) => d.type === "triage").map((d) => ({
                recommended_department: d.recommended_department,
              }))}
              emergencyData={data.filter((d) => d.type === "emergency").map((d) => ({
                department: d.department,
              }))}
            />
          </div>
        )}

        {/* Triage Requests */}
        <h2 className="section-title"> Requests</h2>

        {data.length === 0 ? (
          <p className="no-data">No requests found.</p>
        ) : (
          <div className="triage-grid">
            {data.map((item) => (
              <div
                key={`${item.type}-${item.id}`}
                className={`triage-card ${
                  item.type === "emergency" ? "emergency-card" : ""
                }`}
              >
                <div className="triage-card-header">
                  <div>
                    <div className="patient-name">
                      {item.patient_name || `Patient #${item.id}`}
                    </div>
                    <div className="patient-meta">
                      {item.patient_age && `${item.patient_age} yrs`}
                      {item.patient_gender && ` · ${item.patient_gender}`}
                    </div>
                  </div>
                  <span
                    className={`risk-badge ${
                      item.type === "emergency"
                        ? "risk-high"
                        : getRiskClass(item.predicted_risk)
                    }`}
                  >
                    {item.type === "emergency"
                      ? "EMERGENCY"
                      : item.predicted_risk || "Pending"}
                  </span>
                </div>

                {item.type === "triage" && (
                  <div className="vitals-grid">
                    {[
                      { key: "systolic_bp", label: "BP", unit: "mmHg", vitalKey: "systolic_bp" },
                      { key: "heart_rate", label: "HR", unit: "bpm", vitalKey: "heart_rate" },
                      { key: "temperature", label: "Temp", unit: "°C", vitalKey: "temperature" },
                      { key: "oxygen", label: "SpO2", unit: "%", vitalKey: "oxygen" },
                    ].map(({ key, label, unit, vitalKey }) => {
                      const val = item[key];
                      const analysis = analyzeVital(vitalKey, val);
                      return (
                        <div
                          className="vital-item"
                          key={key}
                          style={analysis ? {
                            borderLeft: `3px solid ${analysis.color}`,
                            background: analysis.status === "critical"
                              ? "rgba(239,68,68,0.08)"
                              : analysis.status === "warning"
                              ? "rgba(245,158,11,0.08)"
                              : "rgba(34,197,94,0.05)"
                          } : {}}
                        >
                          <div className="vital-label">{label}</div>
                          <div className="vital-value" style={analysis ? { color: analysis.color } : {}}>
                            {val != null ? `${val}` : "—"}
                            {val != null && <span style={{ fontSize: "0.65em", opacity: 0.7, marginLeft: 2 }}>{unit}</span>}
                          </div>
                          {analysis && analysis.status !== "normal" && (
                            <div style={{
                              fontSize: "0.6rem",
                              color: analysis.color,
                              fontWeight: 600,
                              marginTop: 2,
                              letterSpacing: "0.02em"
                            }}>
                              {analysis.label}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="triage-card-footer">
                  <span className="department">
                    {item.type === "emergency"
                      ? item.department || "Emergency"
                      : item.recommended_department || "Unassigned"}
                  </span>
                  <span className="timestamp">
                    {formatDate(item.created_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
    </Layout>
  );
}

export default NurseDashboard;
