import React, { useState, useEffect, useCallback } from "react";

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

function timeAgo(dateStr) {
  const now = new Date();
  const then = new Date(dateStr);
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function AlertBanner({ patientId = null, title = "Active Alerts", maxItems = 5 }) {
  const [alerts, setAlerts] = useState([]);
  const [dismissed, setDismissed] = useState(new Set());

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/alerts/active/`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setAlerts(data);
      }
    } catch {
      // Silently fail on network errors
    }
  }, []);

  // Poll every 30 seconds
  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const handleAcknowledge = async (alertId) => {
    // Optimistically remove from UI
    setDismissed((prev) => new Set(prev).add(alertId));

    try {
      await fetch(`${API}/api/alerts/${alertId}/acknowledge/`, {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRFToken": getCookie("csrftoken") },
      });
    } catch {
      // Revert on failure
      setDismissed((prev) => {
        const next = new Set(prev);
        next.delete(alertId);
        return next;
      });
    }
  };

  const visibleAlerts = alerts.filter(
    (a) => !dismissed.has(a.id) && (!patientId || a.patient_id === patientId)
  );

  if (visibleAlerts.length === 0) return null;

  const criticalCount = visibleAlerts.filter((a) => a.severity === "critical").length;
  const warningCount = visibleAlerts.filter((a) => a.severity === "warning").length;

  return (
    <div style={{ marginBottom: "16px" }}>
      {/* Summary badge */}
      <div style={{
        display: "flex",
        gap: "8px",
        marginBottom: "8px",
        alignItems: "center",
      }}>
        <span style={{
          fontSize: "12px",
          fontWeight: 700,
          color: "#475569",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}>
          {title}
        </span>
        {criticalCount > 0 && (
          <span style={{
            background: "#ef4444",
            color: "#fff",
            fontSize: "11px",
            fontWeight: 700,
            padding: "2px 8px",
            borderRadius: "10px",
          }}>
            {criticalCount} Critical
          </span>
        )}
        {warningCount > 0 && (
          <span style={{
            background: "#f59e0b",
            color: "#fff",
            fontSize: "11px",
            fontWeight: 700,
            padding: "2px 8px",
            borderRadius: "10px",
          }}>
            {warningCount} Warning
          </span>
        )}
      </div>

      {/* Alert items */}
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        {visibleAlerts.slice(0, maxItems).map((alert) => {
          const isCritical = alert.severity === "critical";
          return (
            <div
              key={alert.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: "10px",
                background: isCritical ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.08)",
                border: `1px solid ${isCritical ? "rgba(239,68,68,0.25)" : "rgba(245,158,11,0.25)"}`,
                animation: isCritical ? "alertPulse 2s ease-in-out infinite" : "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1 }}>
                {/* Severity icon */}
                <div style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  background: isCritical ? "#ef4444" : "#f59e0b",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <span style={{ color: "#fff", fontWeight: 700, fontSize: "14px" }}>!</span>
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: isCritical ? "#dc2626" : "#d97706",
                    marginBottom: "2px",
                  }}>
                    {isCritical ? "CRITICAL" : "WARNING"}: {alert.patient_name}
                  </div>
                  <div style={{ fontSize: "12px", color: "#475569" }}>
                    {alert.message}
                  </div>
                </div>

                <span style={{
                  fontSize: "10px",
                  color: "#94a3b8",
                  whiteSpace: "nowrap",
                  marginRight: "10px",
                }}>
                  {timeAgo(alert.created_at)}
                </span>
              </div>

              <button
                onClick={() => handleAcknowledge(alert.id)}
                style={{
                  width: "24px",
                  height: "24px",
                  borderRadius: "6px",
                  border: "1px solid #e2e8f0",
                  background: "#fff",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "12px",
                  color: "#94a3b8",
                  flexShrink: 0,
                }}
                title="Acknowledge"
              >
                x
              </button>
            </div>
          );
        })}

        {visibleAlerts.length > maxItems && (
          <div style={{
            textAlign: "center",
            fontSize: "11px",
            color: "#94a3b8",
            padding: "4px",
          }}>
            +{visibleAlerts.length - maxItems} more alerts
          </div>
        )}
      </div>

      {/* Pulse animation */}
      <style>{`
        @keyframes alertPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.85; }
        }
      `}</style>
    </div>
  );
}

// Alert count badge component for headers
function AlertCountBadge() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const fetchCount = async () => {
      try {
        const res = await fetch(`${API}/api/alerts/active/`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setCount(data.length);
        }
      } catch {
        // silent
      }
    };
    fetchCount();
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, []);

  if (count === 0) return null;

  return (
    <span style={{
      background: "#ef4444",
      color: "#fff",
      fontSize: "10px",
      fontWeight: 700,
      padding: "2px 6px",
      borderRadius: "8px",
      marginLeft: "6px",
      minWidth: "18px",
      textAlign: "center",
      display: "inline-block",
    }}>
      {count}
    </span>
  );
}

export default AlertBanner;
export { AlertCountBadge };
