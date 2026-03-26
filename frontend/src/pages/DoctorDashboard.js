import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import "./DoctorDashboard.css";
import "./NurseDashboard.css";
import "./EmergencyCases.css";
import VitalGauges from "../components/VitalGauge";
import RiskDistributionChart from "../components/RiskDistributionChart";
import ConditionChart from "../components/ConditionChart";
import VitalTrendChart from "../components/VitalTrendChart";
import PredictionComparison from "../components/PredictionComparison";
import AlertBanner from "../components/AlertBanner";
import { ECGStaticChart } from "../components/ECGWaveform";

const API = "http://localhost:8000";
const LIVE_MONITOR_WS = "ws://localhost:8766";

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

// ── Symptom metadata ──
const SYMPTOM_FIELDS = [
  "chest_pain",
  "severe_breathlessness",
  "sudden_confusion",
  "stroke_symptoms",
  "seizure",
  "severe_trauma",
  "uncontrolled_bleeding",
  "loss_of_consciousness",
  "severe_allergic_reaction",
  "persistent_fever",
  "vomiting",
  "moderate_abdominal_pain",
  "persistent_cough",
  "moderate_breathlessness",
  "severe_headache",
  "dizziness",
  "dehydration",
  "palpitations",
  "migraine",
  "mild_headache",
  "sore_throat",
  "runny_nose",
  "mild_cough",
  "fatigue",
  "body_ache",
  "mild_abdominal_pain",
  "skin_rash",
  "mild_back_pain",
  "mild_joint_pain",
];

const CRITICAL_SYMPTOMS = [
  "chest_pain",
  "severe_breathlessness",
  "sudden_confusion",
  "stroke_symptoms",
  "seizure",
  "severe_trauma",
  "uncontrolled_bleeding",
  "loss_of_consciousness",
  "severe_allergic_reaction",
];
const MODERATE_SYMPTOMS = [
  "persistent_fever",
  "vomiting",
  "moderate_abdominal_pain",
  "persistent_cough",
  "moderate_breathlessness",
  "severe_headache",
  "dizziness",
  "dehydration",
  "palpitations",
  "migraine",
];

function symptomSeverity(s) {
  if (CRITICAL_SYMPTOMS.includes(s)) return "critical";
  if (MODERATE_SYMPTOMS.includes(s)) return "moderate";
  return "mild";
}

function symptomLabel(s) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Body region mapping ──
const BODY_REGIONS = [
  {
    id: "head",
    name: "Head",
    cx: 150,
    cy: 55,
    symptoms: [
      "sudden_confusion",
      "stroke_symptoms",
      "severe_headache",
      "migraine",
      "mild_headache",
      "dizziness",
    ],
  },
  { id: "throat", name: "Throat", cx: 150, cy: 85, symptoms: ["sore_throat"] },
  {
    id: "chest",
    name: "Chest",
    cx: 150,
    cy: 135,
    symptoms: [
      "chest_pain",
      "palpitations",
      "persistent_cough",
      "moderate_breathlessness",
      "severe_breathlessness",
    ],
  },
  {
    id: "abdomen",
    name: "Abdomen",
    cx: 150,
    cy: 185,
    symptoms: ["moderate_abdominal_pain", "mild_abdominal_pain", "vomiting"],
  },
  {
    id: "l_arm",
    name: "Left Arm",
    cx: 95,
    cy: 150,
    symptoms: ["severe_trauma", "uncontrolled_bleeding"],
  },
  {
    id: "r_arm",
    name: "Right Arm",
    cx: 205,
    cy: 150,
    symptoms: ["severe_trauma", "uncontrolled_bleeding"],
  },
  {
    id: "l_leg",
    name: "Left Leg",
    cx: 130,
    cy: 300,
    symptoms: ["mild_joint_pain"],
  },
  {
    id: "r_leg",
    name: "Right Leg",
    cx: 170,
    cy: 300,
    symptoms: ["mild_joint_pain"],
  },
];

const HISTORY_BOOLEANS = [
  "diabetes",
  "hypertension",
  "heart_disease",
  "asthma",
  "chronic_kidney_disease",
  "previous_stroke",
  "smoker",
  "obese",
  "previous_heart_attack",
  "previous_hospitalization",
];

function getActiveSymptoms(item) {
  return SYMPTOM_FIELDS.filter((s) => item[s]);
}

function getRegionSeverity(activeSymptoms, regionSymptoms) {
  const matched = regionSymptoms.filter((s) => activeSymptoms.includes(s));
  if (matched.length === 0) return null;
  if (matched.some((s) => CRITICAL_SYMPTOMS.includes(s))) return "critical";
  if (matched.some((s) => MODERATE_SYMPTOMS.includes(s))) return "moderate";
  return "mild";
}

function severityColor(sev) {
  if (sev === "critical") return "#ef4444";
  if (sev === "moderate") return "#f59e0b";
  return "#4ade80";
}

function riskClass(risk) {
  if (!risk) return "risk-unknown";
  const r = risk.toLowerCase();
  if (r.includes("high") || r.includes("critical")) return "risk-high";
  if (r.includes("moderate") || r.includes("medium")) return "risk-moderate";
  if (r.includes("low")) return "risk-low";
  return "risk-unknown";
}

function formatDateTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function inferEcgPatternFromHeartRate(heartRate) {
  if (heartRate > 120) return "Sinus Tachycardia";
  if (heartRate < 50) return "Sinus Bradycardia";
  return "Normal Sinus";
}

const VITAL_THRESHOLDS = {
  heart_rate: { critical_low: 40, warning_low: 50, warning_high: 120, critical_high: 150, unit: "bpm", label: "Heart Rate" },
  oxygen: { critical_low: 85, warning_low: 92, unit: "%", label: "SpO2" },
  temperature: { warning_low: 35.5, critical_low: 35.0, warning_high: 38.5, critical_high: 40.0, unit: "°C", label: "Temperature" },
  systolic_bp: { critical_low: 80, warning_low: 90, warning_high: 140, critical_high: 180, unit: "mmHg", label: "Systolic BP" },
};

function checkVitalThresholds(vitals) {
  const alerts = [];
  for (const [key, config] of Object.entries(VITAL_THRESHOLDS)) {
    const value = vitals[key];
    if (value == null) continue;
    if (config.critical_low != null && value <= config.critical_low) {
      alerts.push({ vital: key, severity: "critical", message: `${config.label} critically low at ${value}${config.unit}` });
    } else if (config.warning_low != null && value <= config.warning_low) {
      alerts.push({ vital: key, severity: "warning", message: `${config.label} low at ${value}${config.unit}` });
    } else if (config.critical_high != null && value >= config.critical_high) {
      alerts.push({ vital: key, severity: "critical", message: `${config.label} critically high at ${value}${config.unit}` });
    } else if (config.warning_high != null && value >= config.warning_high) {
      alerts.push({ vital: key, severity: "warning", message: `${config.label} elevated at ${value}${config.unit}` });
    }
  }
  return alerts;
}

function getConditionSuggestions(item) {
  return Array.isArray(item?.predicted_conditions) ? item.predicted_conditions : [];
}

// ────────────────────────────
// HumanBody SVG Component (Read-Only)
// ────────────────────────────
function HumanBodySVG({ item }) {
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  const activeSymptoms = getActiveSymptoms(item);

  const getRegionActiveSymptoms = (region) =>
    region.symptoms.filter((s) => activeSymptoms.includes(s));

  const handleMouseMove = (e) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
  };

  return (
    <div
      className="body-svg-container"
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoveredRegion(null)}
      style={{ position: "relative", cursor: "default" }}
    >
      <svg
        viewBox="0 0 1000 1800"
        width="100%"
        height="auto"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <filter id="bodyShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow
              dx="0"
              dy="15"
              stdDeviation="10"
              floodColor="#000"
              floodOpacity="0.2"
            />
          </filter>
          <linearGradient id="skinGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f3f4f6" />
            <stop offset="100%" stopColor="#e5e7eb" />
          </linearGradient>
        </defs>

        <g
          filter="url(#bodyShadow)"
          stroke="#94a3b8"
          strokeWidth="4"
          fill="url(#skinGradient)"
        >
          {/* Body Parts - Visual Only */}
          <path
            d="M320 250 C 250 280, 200 400, 220 550 C 230 600, 260 600, 280 550 C 300 450, 320 350, 380 300 Z"
            className={`body-part ${getRegionSeverity(activeSymptoms, BODY_REGIONS.find((r) => r.id === "l_arm").symptoms) ? "active-part" : ""}`}
            onMouseEnter={() =>
              setHoveredRegion(BODY_REGIONS.find((r) => r.id === "l_arm"))
            }
          />
          <path
            d="M680 250 C 750 280, 800 400, 780 550 C 770 600, 740 600, 720 550 C 700 450, 680 350, 620 300 Z"
            className={`body-part ${getRegionSeverity(activeSymptoms, BODY_REGIONS.find((r) => r.id === "r_arm").symptoms) ? "active-part" : ""}`}
            onMouseEnter={() =>
              setHoveredRegion(BODY_REGIONS.find((r) => r.id === "r_arm"))
            }
          />
          <path
            d="M380 800 L 380 1400 C 380 1450, 420 1450, 420 1400 L 420 900 L 480 900 L 480 1600"
            fill="none"
            stroke="none"
          />
          <path
            d="M400 850 C 380 1100, 380 1300, 360 1600 C 400 1620, 440 1620, 460 1600 C 460 1300, 480 1100, 480 900 Z"
            className={`body-part ${getRegionSeverity(activeSymptoms, BODY_REGIONS.find((r) => r.id === "l_leg").symptoms) ? "active-part" : ""}`}
            onMouseEnter={() =>
              setHoveredRegion(BODY_REGIONS.find((r) => r.id === "l_leg"))
            }
          />
          <path
            d="M600 850 C 620 1100, 620 1300, 640 1600 C 600 1620, 560 1620, 540 1600 C 540 1300, 520 1100, 520 900 Z"
            className={`body-part ${getRegionSeverity(activeSymptoms, BODY_REGIONS.find((r) => r.id === "r_leg").symptoms) ? "active-part" : ""}`}
            onMouseEnter={() =>
              setHoveredRegion(BODY_REGIONS.find((r) => r.id === "r_leg"))
            }
          />
          <path
            d="M350 200 C 300 220, 300 700, 350 850 C 500 900, 650 850, 650 850 C 700 700, 700 220, 650 200 Z"
            className={`body-part ${getRegionSeverity(activeSymptoms, BODY_REGIONS.find((r) => r.id === "abdomen").symptoms) ? "active-part" : ""}`}
            onMouseEnter={() =>
              setHoveredRegion(BODY_REGIONS.find((r) => r.id === "abdomen"))
            }
          />
          <circle
            cx="500"
            cy="150"
            r="90"
            className={`body-part ${getRegionSeverity(activeSymptoms, BODY_REGIONS.find((r) => r.id === "head").symptoms) ? "active-part" : ""}`}
            onMouseEnter={() =>
              setHoveredRegion(BODY_REGIONS.find((r) => r.id === "head"))
            }
          />
        </g>

        {/* Markers - Purely visual now */}
        {BODY_REGIONS.map((region) => {
          const matched = getRegionActiveSymptoms(region);
          if (matched.length === 0) return null;

          const severity =
            getRegionSeverity(activeSymptoms, region.symptoms) || "none";
          const x = region.cx * 3.3;
          const y = region.cy * 3.3;

          return (
            <g key={region.name} style={{ pointerEvents: "none" }}>
              <circle
                cx={x}
                cy={y}
                r="50"
                fill={severityColor(severity)}
                opacity="0.3"
                className="pulse"
              />
              <circle
                cx={x}
                cy={y}
                r="20"
                fill={severityColor(severity)}
                stroke="#fff"
                strokeWidth="3"
              />
            </g>
          );
        })}
      </svg>

      {/* Floating Tooltip following mouse */}
      {hoveredRegion && getRegionActiveSymptoms(hoveredRegion).length > 0 && (
        <div
          className="hover-symptom-panel"
          style={{
            position: "absolute",
            top: tooltipPos.y + 15 + "px",
            left: tooltipPos.x + 15 + "px",
            pointerEvents: "none",
            zIndex: 100,
            background: "rgba(255, 255, 255, 0.95)",
            padding: "8px 12px",
            borderRadius: "8px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            backdropFilter: "blur(4px)",
            border: "1px solid #e2e8f0",
            minWidth: "max-content",
          }}
        >
          <h4
            style={{
              margin: "0 0 6px 0",
              fontSize: "12px",
              color: "#64748b",
              textTransform: "uppercase",
            }}
          >
            {hoveredRegion.name}
          </h4>
          <div
            className="symptom-tags"
            style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}
          >
            {getRegionActiveSymptoms(hoveredRegion).map((s) => (
              <span key={s} className={`symptom-tag ${symptomSeverity(s)}`}>
                {symptomLabel(s)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ────────────────────────────
// Main Component
// ────────────────────────────
function DoctorDashboard() {
  const [triageList, setTriageList] = useState([]);
  const [emergencyList, setEmergencyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const [tab, setTab] = useState("all");
  const [selected, setSelected] = useState(null);
  const [selectedVitalHistory, setSelectedVitalHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [liveVitals, setLiveVitals] = useState(null);
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [liveEcgData, setLiveEcgData] = useState(null);
  const [liveEcgHistory, setLiveEcgHistory] = useState([]);
  const [liveTrendHistory, setLiveTrendHistory] = useState([]);
  const lastVitalSaveRef = useRef(0);
  const [liveMonitorStatus, setLiveMonitorStatus] = useState("idle");
  const [liveMonitorError, setLiveMonitorError] = useState("");
  const liveMonitorRef = useRef(null);

  // Modal States (REMOVED: showEditClinical)
  const [showResolve, setShowResolve] = useState(false);
  const [showConvert, setShowConvert] = useState(false);
  const [showEditHistory, setShowEditHistory] = useState(false);

  // Form States (REMOVED: clinicalForm)
  const [convertForm, setConvertForm] = useState({
    systolic_bp: "",
    heart_rate: "",
    temperature: "",
    oxygen: "",
  });
  const [convertSymptoms, setConvertSymptoms] = useState({});
  const [historyForm, setHistoryForm] = useState({});

  const [actionLoading, setActionLoading] = useState(false);
  const navigate = useNavigate();

  // Auth check
  useEffect(() => {
    fetch(`${API}/api/user-role/`, { credentials: "include" })
      .then((res) => {
        if (!res.ok) navigate("/login");
        return res.json();
      })
      .then((d) => {
        if (d.role !== "doctor") navigate("/login");
        else setUserName(d.name);
      })
      .catch(() => navigate("/login"));
  }, [navigate]);

  // Load data
  const loadData = useCallback(() => {
    fetch(`${API}/api/doctor-dashboard/`, { credentials: "include" })
      .then((res) => res.json())
      .then((result) => {
        if (result.triage_requests) setTriageList(result.triage_requests);
        if (result.emergency_requests)
          setEmergencyList(result.emergency_requests);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stopLiveMonitorSimulator = useCallback(async (keepalive = false) => {
    try {
      await fetch(`${API}/api/simulators/patient-monitor/stop/`, {
        method: "POST",
        credentials: "include",
        keepalive,
      });
    } catch {
      // ignore cleanup errors
    }
  }, []);

  useEffect(() => {
    const patientId = selected?.data?.patient_id;
    if (!patientId) {
      setSelectedVitalHistory([]);
      setHistoryError("");
      setHistoryLoading(false);
      return;
    }

    setHistoryLoading(true);
    setHistoryError("");

    fetch(`${API}/api/vitals/${patientId}/history/`, { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("history_fetch_failed");
        return res.json();
      })
      .then((result) => {
        setSelectedVitalHistory(Array.isArray(result.readings) ? result.readings : []);
      })
      .catch(() => {
        setSelectedVitalHistory([]);
        setHistoryError("Unable to load saved vital history.");
      })
      .finally(() => setHistoryLoading(false));
  }, [selected]);

  useEffect(() => {
    const patientId = selected?.data?.patient_id;

    if (!patientId) {
      if (liveMonitorRef.current) {
        liveMonitorRef.current.close();
        liveMonitorRef.current = null;
      }
      setLiveVitals(null);
      setLiveEcgData(null); setLiveEcgHistory([]);
      setLiveTrendHistory([]);
      setLiveMonitorStatus("idle");
      setLiveMonitorError("");
      return;
    }

    let isActive = true;
    setLiveVitals(null);
    setLiveEcgData(null); setLiveEcgHistory([]);
    setLiveTrendHistory([]);
    setLiveMonitorStatus("connecting");
    setLiveMonitorError("");

    const startAndConnect = async () => {
      try {
        await fetch(`${API}/api/simulators/patient-monitor/start/`, {
          method: "POST",
          credentials: "include",
        });
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch {
        if (!isActive) return;
        setLiveMonitorStatus("error");
        setLiveMonitorError("Unable to launch the live monitor simulator.");
        return;
      }

      if (!isActive) return;

      const socket = new WebSocket(LIVE_MONITOR_WS);
      liveMonitorRef.current = socket;

      socket.onopen = () => {
        if (!isActive) return;
        setLiveMonitorStatus("connected");
        setLiveMonitorError("");
      };

      socket.onmessage = (event) => {
        if (!isActive) return;

        try {
          const packet = JSON.parse(event.data);
          if (packet.type !== "patient_monitor" || !packet.vitals) {
            return;
          }

          const timestamp = new Date(
            typeof packet.timestamp === "number" ? packet.timestamp * 1000 : Date.now(),
          ).toISOString();

          setLiveVitals(packet.vitals);
          setLiveTrendHistory((prev) => [
            ...prev.slice(-23),
            { timestamp, ...packet.vitals },
          ]);

          // Client-side vital alerts
          const newAlerts = checkVitalThresholds(packet.vitals).map((a) => ({
            ...a,
            id: `${a.vital}-${Date.now()}`,
            timestamp,
          }));
          if (newAlerts.length > 0) {
            setLiveAlerts((prev) => [...newAlerts, ...prev].slice(0, 20));
          }

          if (packet.ecg_data) {
            setLiveEcgData({
              ...packet.ecg_data,
              source: "live-device",
              timestamp,
            });

            // Accumulate datapoints for real-time Recharts plot
            const beatPoints = packet.ecg_data.datapoints
              || (Array.isArray(packet.ecg_data.samples)
                ? packet.ecg_data.samples.map((amp, i) => ({ t: Math.round(i * 5), amplitude: parseFloat(Number(amp).toFixed(4)) }))
                : []);
            if (beatPoints.length > 0) {
              setLiveEcgHistory((prev) => {
                const lastT = prev.length > 0 ? prev[prev.length - 1].t : 0;
                const gap = prev.length > 0 ? 5 : 0;
                const newPoints = beatPoints.map((pt) => ({
                  t: lastT + gap + pt.t,
                  amplitude: pt.amplitude,
                }));
                // Keep last ~15 beats worth of data (rolling window)
                const combined = [...prev, ...newPoints];
                const maxPoints = beatPoints.length * 15;
                return combined.length > maxPoints
                  ? combined.slice(combined.length - maxPoints)
                  : combined;
              });
            }
          }

          // Persist vitals to backend every 15 seconds
          const now = Date.now();
          if (now - lastVitalSaveRef.current >= 15000 && patientId) {
            lastVitalSaveRef.current = now;
            fetch(`${API}/api/vitals/record/`, {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCookie("csrftoken"),
              },
              body: JSON.stringify({
                patient_id: patientId,
                heart_rate: packet.vitals.heart_rate,
                oxygen: packet.vitals.oxygen,
                temperature: packet.vitals.temperature,
                systolic_bp: packet.vitals.systolic_bp,
                ...(packet.ecg_data ? { ecg_data: packet.ecg_data } : {}),
              }),
            }).catch(() => {});
          }
        } catch {
          setLiveMonitorError("Received an invalid live monitor packet.");
        }
      };

      socket.onerror = () => {
        if (!isActive) return;
        setLiveMonitorStatus("error");
        setLiveMonitorError("Unable to connect to the live monitor simulator.");
      };

      socket.onclose = () => {
        if (!isActive) return;
        setLiveMonitorStatus("disconnected");
      };
    };

    startAndConnect();

    return () => {
      isActive = false;
      if (liveMonitorRef.current) {
        liveMonitorRef.current.close();
        liveMonitorRef.current = null;
      }
      stopLiveMonitorSimulator(true);
    };
  }, [selected?.data?.patient_id, stopLiveMonitorSimulator]);

  const handleLogout = async () => {
    await fetch(`${API}/api/logout/`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRFToken": getCookie("csrftoken") },
    });
    navigate("/login");
  };

  const selectItem = (type, data) => {
    setSelected({ type, data });
    setShowResolve(false);
    setShowConvert(false);
    setShowEditHistory(false);
  };

  const goBack = () => {
    if (liveMonitorRef.current) {
      liveMonitorRef.current.close();
      liveMonitorRef.current = null;
    }
    stopLiveMonitorSimulator(true);
    setSelected(null);
    setSelectedVitalHistory([]);
    setHistoryError("");
    setHistoryLoading(false);
    setLiveVitals(null);
    setLiveEcgData(null); setLiveEcgHistory([]);
    setLiveTrendHistory([]);
    setLiveMonitorStatus("idle");
    setLiveMonitorError("");
    setShowResolve(false);
    setShowConvert(false);
    setShowEditHistory(false);
  };

  // ──────────────── Resolve ────────────────
  const handleResolve = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(
        `${API}/api/triage-request/${selected.data.id}/resolve/`,
        {
          method: "DELETE",
          credentials: "include",
          headers: { "X-CSRFToken": getCookie("csrftoken") },
        },
      );
      if (res.ok) {
        setTriageList((prev) => prev.filter((t) => t.id !== selected.data.id));
        goBack();
      }
    } finally {
      setActionLoading(false);
    }
  };

  // ──────────────── Convert ────────────────
  const openConvert = () => {
    setShowConvert(true);
    setConvertForm({
      systolic_bp: "",
      heart_rate: "",
      temperature: "",
      oxygen: "",
    });
    setConvertSymptoms({});
  };

  const handleConvert = async () => {
    setActionLoading(true);
    try {
      const body = {
        ...convertForm,
        ...convertSymptoms,
      };
      const res = await fetch(
        `${API}/api/emergency/${selected.data.id}/convert/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken"),
          },
          body: JSON.stringify(body),
        },
      );
      if (res.ok) {
        const newTriage = await res.json();
        setEmergencyList((prev) =>
          prev.filter((e) => e.id !== selected.data.id),
        );
        setTriageList((prev) => [newTriage, ...prev]);
        goBack();
      }
    } finally {
      setActionLoading(false);
    }
  };

  // ──────────────── Edit History ────────────────
  const openEditHistory = () => {
    const d = selected.data;
    const form = {};
    HISTORY_BOOLEANS.forEach((f) => {
      form[f] = d[`patient_${f}`] || false;
    });
    form.allergies = d.patient_allergies || "";
    form.past_surgeries = d.patient_past_surgeries || "";
    setHistoryForm(form);
    setShowEditHistory(true);
  };

  const handleSaveHistory = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(
        `${API}/api/patient/${selected.data.patient_id}/history/`, // Check this URL matches the one in urls.py
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken"),
          },
          body: JSON.stringify(historyForm),
        },
      );
      if (res.ok) {
        const updatePatientFields = (item) => {
          const updated = { ...item };
          HISTORY_BOOLEANS.forEach((f) => {
            updated[`patient_${f}`] = historyForm[f];
          });
          updated.patient_allergies = historyForm.allergies;
          updated.patient_past_surgeries = historyForm.past_surgeries;
          return updated;
        };
        const updateState = (list) =>
          list.map((item) =>
            item.id === selected.data.id ? updatePatientFields(item) : item,
          );

        if (selected.type === "triage")
          setTriageList((prev) => updateState(prev));
        else setEmergencyList((prev) => updateState(prev));

        setSelected((prev) => ({
          ...prev,
          data: updatePatientFields(prev.data),
        }));
        setShowEditHistory(false);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const filteredItems = () => {
    const items = [];
    if (tab === "all" || tab === "triage") {
      triageList.forEach((t) => items.push({ type: "triage", data: t }));
    }
    if (tab === "all" || tab === "emergency") {
      emergencyList.forEach((e) => items.push({ type: "emergency", data: e }));
    }
    return items;
  };

  useEffect(() => {
    const handlePageHide = () => {
      if (liveMonitorRef.current) {
        liveMonitorRef.current.close();
        liveMonitorRef.current = null;
      }
      stopLiveMonitorSimulator(true);
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [stopLiveMonitorSimulator]);

  useEffect(() => {
    return () => {
      if (liveMonitorRef.current) {
        liveMonitorRef.current.close();
        liveMonitorRef.current = null;
      }
      stopLiveMonitorSimulator(true);
    };
  }, [stopLiveMonitorSimulator]);

  if (loading)
    return <div className="doctor-loading">Loading dashboard...</div>;

  if (selected) {
    const item = selected.data;
    const isTriage = selected.type === "triage";
    const displayItem = liveVitals ? { ...item, ...liveVitals } : item;
    const conditionSuggestions = getConditionSuggestions(item);
    const topCondition = conditionSuggestions[0] || null;
    const savedChartHistory = selectedVitalHistory.length > 0
      ? [...selectedVitalHistory]
        .reverse()
        .map((reading) => ({
          timestamp: reading.timestamp,
          heart_rate: reading.heart_rate,
          oxygen: reading.oxygen,
          temperature: reading.temperature,
          systolic_bp: reading.systolic_bp,
        }))
      : [];
    const chartHistory = savedChartHistory.length > 0 || liveTrendHistory.length > 0
      ? [...savedChartHistory, ...liveTrendHistory]
      : [{
        timestamp: item.created_at || new Date().toISOString(),
        heart_rate: displayItem.heart_rate,
        oxygen: displayItem.oxygen,
        temperature: displayItem.temperature,
        systolic_bp: displayItem.systolic_bp,
      }];


    // ── GET ALL ACTIVE SYMPTOMS (For the comprehensive list) ──
    const activeSymptoms = getActiveSymptoms(item);

    return (
      <Layout role="doctor" userName={userName} onLogout={handleLogout}>
      <div className="doctor-page">

        <main className="doctor-main detail-view">
          <button className="back-btn" onClick={goBack}>
            Back to List
          </button>

          <div className="detail-layout">
            {isTriage && (
              <div className="detail-left">
                <HumanBodySVG item={item} />
              </div>
            )}

            <div className="detail-right">
              <div className="patient-info-card">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <div>
                    <h3>{item.patient_name}</h3>
                    <div className="patient-info-meta">
                      {item.patient_age}y, {item.patient_gender}
                      {item.patient_blood_group &&
                        ` | ${item.patient_blood_group}`}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {isTriage ? (
                      <span
                        className={`risk-badge ${riskClass(item.predicted_risk)}`}
                      >
                        {item.predicted_risk || "N/A"}
                      </span>
                    ) : (
                      <span className="emergency-badge">Emergency</span>
                    )}
                  </div>
                </div>

                {isTriage && conditionSuggestions.length > 0 && (
                  <div
                    style={{
                      marginBottom: "12px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "#fff7ed",
                      border: "1px solid #fed7aa",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#9a3412",
                        textTransform: "uppercase",
                        marginBottom: "6px",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Condition Suggestion
                    </div>
                    <div style={{ fontSize: "14px", color: "#7c2d12", fontWeight: 700 }}>
                      {topCondition.condition}
                      <span style={{ marginLeft: "8px", fontSize: "12px", color: "#c2410c" }}>
                        {topCondition.confidence}% confidence
                      </span>
                    </div>
                    {conditionSuggestions.length > 1 && (
                      <div style={{ marginTop: "8px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {conditionSuggestions.slice(1, 4).map((condition) => (
                          <span
                            key={condition.condition}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "999px",
                              background: "#fff",
                              border: "1px solid #fdba74",
                              color: "#9a3412",
                              fontSize: "11px",
                              fontWeight: 600,
                            }}
                          >
                            {condition.condition}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Vital Gauges (Radial) */}
                <VitalGauges item={displayItem} />
                <div
                  style={{
                    marginTop: "12px",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    fontSize: "12px",
                    color: "#475569",
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <span>
                    <strong>Live monitor:</strong>{" "}
                    {liveMonitorStatus === "connected"
                      ? "Connected"
                      : liveMonitorStatus === "connecting"
                        ? "Connecting..."
                        : liveMonitorStatus === "disconnected"
                          ? "Disconnected"
                          : liveMonitorStatus === "error"
                            ? "Unavailable"
                            : "Idle"}
                  </span>
                  <span>
                    Source: {liveVitals ? "WebSocket live feed" : "Saved case data"}
                  </span>
                </div>
                {liveMonitorError && (
                  <div
                    style={{
                      marginTop: "8px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "#fff7ed",
                      border: "1px solid #fed7aa",
                      color: "#c2410c",
                      fontSize: "12px",
                    }}
                  >
                    {liveMonitorError} Start `python patient_monitor_simulator.py` to enable live monitoring.
                  </div>
                )}
              </div>

              <div className="detail-actions">
                {isTriage && (
                  <button
                    className="action-resolve"
                    onClick={() => setShowResolve(true)}
                  >
                    Resolve / Discharge
                  </button>
                )}
                {!isTriage && (
                  <button className="action-convert" onClick={openConvert}>
                    Convert to Inpatient
                  </button>
                )}
                {/* REMOVED: "Update Clinical Data" Button */}
                <button
                  className="action-edit-history"
                  onClick={openEditHistory}
                >
                  Edit History
                </button>
              </div>

              {/* ──────────────────────────────────────────────
                  UPDATED: Full Active Symptoms List
                  (Shows ALL active symptoms, not just systemic)
                 ────────────────────────────────────────────── */}
              {activeSymptoms.length > 0 && (
                <div
                  style={{
                    marginTop: "24px",
                    paddingTop: "16px",
                    borderTop: "1px dashed #e2e8f0",
                  }}
                >
                  <h4
                    style={{
                      fontSize: "13px",
                      color: "#64748b",
                      textTransform: "uppercase",
                      marginBottom: "12px",
                    }}
                  >
                    Active Clinical Symptoms
                  </h4>
                  <div className="symptom-tags">
                    {activeSymptoms.map((s) => (
                      <span
                        key={s}
                        className={`symptom-tag ${symptomSeverity(s)}`}
                      >
                        {symptomLabel(s)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <AlertBanner
                patientId={item.patient_id}
                title="Patient Alerts"
                maxItems={4}
              />

              {/* Predicted Health Conditions (Recharts) */}
              {isTriage && conditionSuggestions.length > 0 && (
                <ConditionChart conditions={conditionSuggestions} />
              )}

              {/* Live Vital Alerts */}
              {liveAlerts.length > 0 && (
                <div style={{ marginTop: "16px", marginBottom: "16px" }}>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Live Vital Alerts
                    </span>
                    <span style={{
                      background: liveAlerts.some((a) => a.severity === "critical") ? "#ef4444" : "#f59e0b",
                      color: "#fff", fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "10px",
                    }}>
                      {liveAlerts.length}
                    </span>
                    <button
                      onClick={() => setLiveAlerts([])}
                      style={{
                        marginLeft: "auto", padding: "4px 10px", fontSize: "11px", fontWeight: 600,
                        background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px",
                        color: "#64748b", cursor: "pointer",
                      }}
                    >
                      Clear All
                    </button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {liveAlerts.slice(0, 8).map((alert) => {
                      const isCritical = alert.severity === "critical";
                      return (
                        <div
                          key={alert.id}
                          style={{
                            display: "flex", alignItems: "center", padding: "10px 14px", borderRadius: "10px",
                            background: isCritical ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.08)",
                            border: `1px solid ${isCritical ? "rgba(239,68,68,0.25)" : "rgba(245,158,11,0.25)"}`,
                            animation: isCritical ? "alertPulse 2s ease-in-out infinite" : "none",
                          }}
                        >
                          <div style={{
                            width: "28px", height: "28px", borderRadius: "50%",
                            background: isCritical ? "#ef4444" : "#f59e0b",
                            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginRight: "10px",
                          }}>
                            <span style={{ color: "#fff", fontWeight: 700, fontSize: "14px" }}>!</span>
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: "12px", fontWeight: 600, color: isCritical ? "#dc2626" : "#d97706", marginBottom: "2px" }}>
                              {isCritical ? "CRITICAL" : "WARNING"}
                            </div>
                            <div style={{ fontSize: "12px", color: "#475569" }}>{alert.message}</div>
                          </div>
                          <span style={{ fontSize: "10px", color: "#94a3b8", whiteSpace: "nowrap" }}>
                            {new Date(alert.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Vital Trends */}
              <div style={{ marginTop: "16px" }}>
                {historyError && (
                  <div className="error-banner" style={{ marginBottom: "12px" }}>
                    {historyError}
                  </div>
                )}
                {historyLoading && savedChartHistory.length === 0 && liveTrendHistory.length === 0 ? (
                  <div
                    style={{
                      padding: "20px",
                      textAlign: "center",
                      color: "#94a3b8",
                      fontSize: "13px",
                      background: "#fff",
                      borderRadius: "12px",
                      border: "1px solid #f1f5f9",
                    }}
                  >
                    Loading vital history...
                  </div>
                ) : (
                  <VitalTrendChart vitalHistory={chartHistory} />
                )}
              </div>

              {/* ECG Monitor — only shown when live WebSocket feed is active */}
              {liveEcgData && liveEcgHistory.length > 0 && (
                <div style={{ marginTop: "16px" }}>
                  <ECGStaticChart
                    ecgData={{
                      ...liveEcgData,
                      datapoints: liveEcgHistory,
                    }}
                    live
                  />
                  <div
                    style={{
                      marginTop: "8px",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                      color: "#475569",
                    }}
                  >
                    Showing live ECG from the WebSocket monitor feed.
                  </div>
                </div>
              )}

              {/* Prediction vs Report Comparison */}
              {isTriage && (
                <PredictionComparison triageItem={item} />
              )}

              {/* Modals */}
              {showResolve && (
                <div className="resolve-confirm">
                  <p>
                    Resolve triage for <strong>{item.patient_name}</strong>?
                  </p>
                  <div className="resolve-confirm-actions">
                    <button
                      className="resolve-yes"
                      onClick={handleResolve}
                      disabled={actionLoading}
                    >
                      Yes
                    </button>
                    <button
                      className="resolve-no"
                      onClick={() => setShowResolve(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {showConvert && (
                <div className="convert-form">
                  <h4>Convert to Inpatient</h4>
                  <div className="vitals-form">
                    <div className="form-field">
                      <label>BP</label>
                      <input
                        type="number"
                        value={convertForm.systolic_bp}
                        onChange={(e) =>
                          setConvertForm({
                            ...convertForm,
                            systolic_bp: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="form-field">
                      <label>HR</label>
                      <input
                        type="number"
                        value={convertForm.heart_rate}
                        onChange={(e) =>
                          setConvertForm({
                            ...convertForm,
                            heart_rate: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="form-field">
                      <label>Temp</label>
                      <input
                        type="number"
                        value={convertForm.temperature}
                        onChange={(e) =>
                          setConvertForm({
                            ...convertForm,
                            temperature: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="form-field">
                      <label>SpO2</label>
                      <input
                        type="number"
                        value={convertForm.oxygen}
                        onChange={(e) =>
                          setConvertForm({
                            ...convertForm,
                            oxygen: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <button className="convert-submit" onClick={handleConvert}>
                    Convert
                  </button>
                </div>
              )}

              {showEditHistory && (
                <div className="edit-history-form">
                  <h4>Edit History</h4>
                  <div className="checkbox-grid">
                    {HISTORY_BOOLEANS.map((f) => (
                      <label className="checkbox-label" key={f}>
                        <input
                          type="checkbox"
                          checked={!!historyForm[f]}
                          onChange={(e) =>
                            setHistoryForm((prev) => ({
                              ...prev,
                              [f]: e.target.checked,
                            }))
                          }
                        />
                        {symptomLabel(f)}
                      </label>
                    ))}
                  </div>
                  <div className="edit-history-text">
                    <label>Allergies</label>
                    <textarea
                      rows={2}
                      value={historyForm.allergies}
                      onChange={(e) =>
                        setHistoryForm({
                          ...historyForm,
                          allergies: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="edit-history-text">
                    <label>Past Surgeries</label>
                    <textarea
                      rows={2}
                      value={historyForm.past_surgeries}
                      onChange={(e) =>
                        setHistoryForm({
                          ...historyForm,
                          past_surgeries: e.target.value,
                        })
                      }
                    />
                  </div>
                  <button
                    className="history-save-btn"
                    onClick={handleSaveHistory}
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
      </Layout>
    );
  }

  // LIST VIEW
  const items = filteredItems();

  return (
    <Layout role="doctor" userName={userName} onLogout={handleLogout}>
    <div className="doctor-page">

      <main className="doctor-main">
        {/* Alert Banner */}
        <AlertBanner />

        {/* Risk Distribution Overview */}
        <div style={{ marginBottom: "20px" }}>
          <RiskDistributionChart triageList={triageList} />
        </div>

        <div className="tab-filter">
          <button
            className={`tab-btn ${tab === "all" ? "active" : ""}`}
            onClick={() => setTab("all")}
          >
            All{" "}
            <span className="tab-count">
              {triageList.length + emergencyList.length}
            </span>
          </button>
          <button
            className={`tab-btn ${tab === "triage" ? "active" : ""}`}
            onClick={() => setTab("triage")}
          >
            Triage <span className="tab-count">{triageList.length}</span>
          </button>
          <button
            className={`tab-btn ${tab === "emergency" ? "active" : ""}`}
            onClick={() => setTab("emergency")}
          >
            Emergency <span className="tab-count">{emergencyList.length}</span>
          </button>
        </div>

        <div className="triage-grid">
          {items.map(({ type, data }) => (
            <div
              key={`${type}-${data.id}`}
              className="triage-card clickable"
              onClick={() => selectItem(type, data)}
            >
              <div className="triage-card-header">
                <div>
                  <div className="patient-name">{data.patient_name}</div>
                  <div className="patient-meta">
                    {data.patient_age}y, {data.patient_gender}
                  </div>
                </div>
                <span
                  className={`risk-badge ${riskClass(data.predicted_risk)}`}
                >
                  {data.predicted_risk || "N/A"}
                </span>
              </div>
              <div className="triage-card-footer">
                <span className="department">
                  {data.recommended_department || data.department}
                </span>
              </div>
              {type === "triage" && getConditionSuggestions(data).length > 0 && (
                <div
                  style={{
                    marginTop: "10px",
                    paddingTop: "10px",
                    borderTop: "1px dashed #e2e8f0",
                    fontSize: "12px",
                    color: "#92400e",
                    fontWeight: 600,
                  }}
                >
                  Suggestion: {getConditionSuggestions(data)[0].condition}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
    </Layout>
  );
}

export default DoctorDashboard;
