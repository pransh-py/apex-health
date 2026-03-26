import React, { useState } from "react";

const API = "http://localhost:8000";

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

function PredictionComparison({ triageItem }) {
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  // If report data already exists on the triage item, allow re-comparing
  const hasExistingReport =
    triageItem.report_conditions && triageItem.report_conditions.length > 0;

  const handlePDFUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      // Step 1: Analyze PDF
      const formData = new FormData();
      formData.append("file", file);

      const analyzeRes = await fetch(`${API}/api/inpatient-analyze/`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!analyzeRes.ok) {
        const errData = await analyzeRes.json();
        setError(errData.error || "Failed to analyze PDF");
        setUploading(false);
        return;
      }

      const analyzeData = await analyzeRes.json();

      // Step 2: Compare predictions
      const compareRes = await fetch(`${API}/api/predictions/compare/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken"),
        },
        body: JSON.stringify({
          triage_request_id: triageItem.id,
          report_conditions: analyzeData.extracted_conditions || [],
          report_vitals: analyzeData.extracted_vitals || {},
        }),
      });

      if (!compareRes.ok) {
        const errData = await compareRes.json();
        setError(errData.error || "Comparison failed");
        setUploading(false);
        return;
      }

      const compareData = await compareRes.json();
      setComparison(compareData);
    } catch (err) {
      setError("Network error: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  // Load existing comparison from saved report data
  const loadExistingComparison = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/predictions/compare/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken"),
        },
        body: JSON.stringify({
          triage_request_id: triageItem.id,
          report_conditions: triageItem.report_conditions,
          report_vitals: triageItem.report_vitals || {},
        }),
      });
      if (res.ok) {
        setComparison(await res.json());
      }
    } catch (err) {
      setError("Failed to load comparison");
    } finally {
      setLoading(false);
    }
  };

  const sectionStyle = {
    background: "#fff",
    borderRadius: "12px",
    padding: "16px",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
    border: "1px solid #f1f5f9",
    marginTop: "16px",
  };

  const headerStyle = {
    margin: "0 0 14px 0",
    fontSize: "13px",
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  };

  // Upload / load state
  if (!comparison) {
    return (
      <div style={sectionStyle}>
        <h4 style={headerStyle}>Report Review</h4>

        {error && (
          <div style={{
            padding: "8px 12px",
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.2)",
            borderRadius: "8px",
            color: "#ef4444",
            fontSize: "12px",
            marginBottom: "12px",
          }}>
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <label style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 16px",
            background: "#3b82f6",
            color: "#fff",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: 600,
            cursor: uploading ? "wait" : "pointer",
            opacity: uploading ? 0.6 : 1,
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
            </svg>
            {uploading ? "Analyzing..." : "Upload Medical Report (PDF)"}
            <input
              type="file"
              accept=".pdf"
              onChange={handlePDFUpload}
              disabled={uploading}
              style={{ display: "none" }}
            />
          </label>

          {hasExistingReport && (
            <button
              onClick={loadExistingComparison}
              disabled={loading}
              style={{
                padding: "8px 16px",
                background: "#f1f5f9",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                color: "#475569",
                cursor: "pointer",
              }}
            >
              {loading ? "Loading..." : "View Previous Comparison"}
            </button>
          )}
        </div>

        {!hasExistingReport && (
          <p style={{ fontSize: "12px", color: "#94a3b8", marginTop: "10px" }}>
            Upload a patient's medical report to review extracted findings against the current case data
          </p>
        )}
      </div>
    );
  }

  // Render comparison results
  const { ml_predictions, report_findings, comparison: comp } = comparison;

  return (
    <div style={sectionStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
        <h4 style={{ ...headerStyle, margin: 0 }}>Report Review</h4>
        <button
          onClick={() => setComparison(null)}
          style={{
            padding: "4px 10px",
            background: "#f1f5f9",
            border: "1px solid #e2e8f0",
            borderRadius: "6px",
            fontSize: "11px",
            color: "#64748b",
            cursor: "pointer",
          }}
        >
          Upload New
        </button>
      </div>

      {/* Side by side columns */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
        {/* Current case summary */}
        <div style={{
          background: "#f0f9ff",
          border: "1px solid #bae6fd",
          borderRadius: "10px",
          padding: "12px",
        }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#0369a1", textTransform: "uppercase", marginBottom: "10px" }}>
            Current Case
          </div>
          <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "8px" }}>
            Risk: <strong style={{ color: ml_predictions.risk === "High" ? "#ef4444" : ml_predictions.risk === "Moderate" ? "#f59e0b" : "#22c55e" }}>
              {ml_predictions.risk || "N/A"}
            </strong>
            {" | "}Dept: <strong>{(ml_predictions.department || "N/A").replace(/_/g, " ")}</strong>
          </div>
          <div style={{ fontSize: "12px", color: "#475569", lineHeight: 1.5 }}>
            Suggested conditions are shown separately above for doctor review and are not used in this report comparison.
          </div>
        </div>

        {/* Report Findings */}
        <div style={{
          background: "#fefce8",
          border: "1px solid #fde68a",
          borderRadius: "10px",
          padding: "12px",
        }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#92400e", textTransform: "uppercase", marginBottom: "10px" }}>
            Medical Report
          </div>
          {(report_findings.conditions || []).map((c, i) => (
            <div key={i} style={{
              padding: "4px 0",
              borderBottom: i < report_findings.conditions.length - 1 ? "1px solid #fef3c7" : "none",
              fontSize: "12px",
              color: "#1e293b",
            }}>
              {c}
            </div>
          ))}
          {(!report_findings.conditions || report_findings.conditions.length === 0) && (
            <div style={{ fontSize: "12px", color: "#94a3b8" }}>No conditions extracted</div>
          )}
          {report_findings.vitals && Object.keys(report_findings.vitals).length > 0 && (
            <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid #fde68a" }}>
              <div style={{ fontSize: "10px", color: "#92400e", fontWeight: 600, marginBottom: "4px" }}>Report Vitals</div>
              {Object.entries(report_findings.vitals).map(([k, v]) => (
                <div key={k} style={{ fontSize: "11px", color: "#475569" }}>
                  {k.replace(/_/g, " ")}: <strong>{v}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Vital Changes */}
      {Object.keys(comp.vital_deviation).length > 0 && (
        <div style={{
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          padding: "12px",
        }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: "8px" }}>
            Vital Changes (Report vs Current)
          </div>
          {Object.entries(comp.vital_deviation).map(([key, v]) => {
            const dirColor = v.direction === "improved" ? "#22c55e" : v.direction === "declined" ? "#ef4444" : "#94a3b8";
            const arrow = v.direction === "improved" ? "\u2193" : v.direction === "declined" ? "\u2191" : "\u2192";
            return (
              <div key={key} style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "4px 0",
                fontSize: "12px",
              }}>
                <span style={{ color: "#475569", fontWeight: 500, minWidth: "80px" }}>
                  {key.replace(/_/g, " ").toUpperCase()}
                </span>
                <span style={{ color: "#94a3b8" }}>
                  {v.report} {v.unit}
                </span>
                <span style={{ color: dirColor, fontWeight: 700, fontSize: "14px" }}>{arrow}</span>
                <span style={{ color: "#1e293b", fontWeight: 600 }}>
                  {v.current} {v.unit}
                </span>
                <span style={{
                  fontSize: "10px",
                  fontWeight: 600,
                  color: dirColor,
                  background: dirColor + "15",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  textTransform: "capitalize",
                }}>
                  {v.direction}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PredictionComparison;
