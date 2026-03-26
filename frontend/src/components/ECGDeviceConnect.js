import React, { useState, useRef, useEffect, useCallback } from "react";
import ECGWaveform from "./ECGWaveform";
import { ECGStaticChart } from "./ECGWaveform";

const WS_URL = "ws://localhost:8765";
const API = "http://localhost:8000";

function ECGDeviceConnect({ onEcgData }) {
  const [status, setStatus] = useState("disconnected"); // disconnected | connecting | connected | error
  const [lastReading, setLastReading] = useState(null);
  const wsRef = useRef(null);
  const shouldStopSimulatorRef = useRef(false);

  const stopSimulator = useCallback(async (keepalive = false) => {
    if (!shouldStopSimulatorRef.current) return;

    shouldStopSimulatorRef.current = false;
    try {
      await fetch(`${API}/api/simulators/ecg/stop/`, {
        method: "POST",
        credentials: "include",
        keepalive,
      });
    } catch {
      // ignore cleanup errors
    }
  }, []);

  const connect = useCallback(async () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;

    setStatus("connecting");
    try {
      await fetch(`${API}/api/simulators/ecg/start/`, {
        method: "POST",
        credentials: "include",
      });
      shouldStopSimulatorRef.current = true;
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch {
      setStatus("error");
      return;
    }

    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      setStatus("connected");
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "ecg_reading") {
          setLastReading(data);
          if (onEcgData) {
            const msPerSample = 1000 / 200;
            const datapoints = Array.isArray(data.samples)
              ? data.samples.map((amp, i) => ({
                  t: Math.round(i * msPerSample),
                  amplitude: parseFloat(Number(amp).toFixed(4)),
                }))
              : [];
            onEcgData({
              ...data,
              source: "live-device",
              pattern: data.pattern,
              heart_rate: data.heart_rate,
              samples: data.samples,
              samples_per_beat: data.samples_per_beat,
              datapoints,
            });
          }
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onclose = () => {
      setStatus("disconnected");
      wsRef.current = null;
    };

    ws.onerror = () => {
      setStatus("error");
      ws.close();
      stopSimulator();
    };

    wsRef.current = ws;
  }, [onEcgData, stopSimulator]);

  const disconnect = useCallback(async () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus("disconnected");
    await stopSimulator();
  }, [stopSimulator]);

  // Cleanup on unmount
  useEffect(() => {
    const handlePageHide = () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      stopSimulator(true);
    };

    window.addEventListener("pagehide", handlePageHide);

    return () => {
      if (wsRef.current) wsRef.current.close();
      window.removeEventListener("pagehide", handlePageHide);
      stopSimulator(true);
    };
  }, [stopSimulator]);

  const statusColors = {
    disconnected: "#94a3b8",
    connecting: "#f59e0b",
    connected: "#22c55e",
    error: "#ef4444",
  };

  const statusLabels = {
    disconnected: "Disconnected",
    connecting: "Connecting...",
    connected: "Receiving",
    error: "Device not found",
  };

  return (
    <div>
      {/* Connection controls */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginBottom: "10px",
      }}>
        {status !== "connected" ? (
          <button
            onClick={connect}
            disabled={status === "connecting"}
            style={{
              padding: "8px 16px",
              background: "#0f172a",
              color: "#22c55e",
              border: "1px solid #22c55e40",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: status === "connecting" ? "wait" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span style={{
              width: 8, height: 8, borderRadius: "50%",
              background: statusColors[status],
              display: "inline-block",
              animation: status === "connecting" ? "pulse 1s infinite" : "none",
            }} />
            {status === "error" ? "Retry Connection" : "Connect ECG Device"}
          </button>
        ) : (
          <button
            onClick={disconnect}
            style={{
              padding: "8px 16px",
              background: "#1e293b",
              color: "#ef4444",
              border: "1px solid #ef444440",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Disconnect
          </button>
        )}

        {/* Status indicator */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          fontSize: "11px",
          color: statusColors[status],
          fontWeight: 600,
        }}>
          <span style={{
            width: 8, height: 8, borderRadius: "50%",
            background: statusColors[status],
            display: "inline-block",
            animation: status === "connected" ? "pulse 2s infinite" : "none",
          }} />
          {statusLabels[status]}
          {lastReading && status === "connected" && (
            <span style={{ color: "#64748b", fontWeight: 400, marginLeft: 4 }}>
              | Device: {lastReading.device_id}
            </span>
          )}
        </div>
      </div>

      {status === "error" && (
        <div style={{
          padding: "8px 12px",
          background: "rgba(239,68,68,0.08)",
          border: "1px solid rgba(239,68,68,0.2)",
          borderRadius: "8px",
          fontSize: "11px",
          color: "#ef4444",
          marginBottom: "10px",
        }}>
          Could not connect to ECG device at {WS_URL}. Make sure the simulator is running:
          <code style={{ display: "block", marginTop: 4, color: "#94a3b8" }}>
            Click "Connect ECG Device" to launch the simulator automatically.
          </code>
        </div>
      )}

      {/* Live ECG waveform when connected */}
      {status === "connected" && (
        <ECGWaveform ecgData={lastReading ? { ...lastReading, source: "live-device" } : null} />
      )}

      {/* Show captured ECG as a static Recharts graph when disconnected */}
      {status !== "connected" && lastReading && (
        <ECGStaticChart ecgData={lastReading} />
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}

export default ECGDeviceConnect;
