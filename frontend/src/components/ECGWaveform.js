import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

function normalSinus(samplesPerBeat) {
  const data = [];
  for (let i = 0; i < samplesPerBeat; i += 1) {
    const t = i / samplesPerBeat;
    let v = 0;
    if (t >= 0.0 && t < 0.12) {
      const pt = (t - 0.06) / 0.04;
      v = 0.15 * Math.exp(-pt * pt);
    } else if (t >= 0.16 && t < 0.19) {
      v = -0.1 * ((t - 0.16) / 0.03);
    } else if (t >= 0.19 && t < 0.22) {
      v = -0.1 + 1.2 * ((t - 0.19) / 0.03);
    } else if (t >= 0.22 && t < 0.26) {
      v = 1.1 - 1.4 * ((t - 0.22) / 0.04);
    } else if (t >= 0.26 && t < 0.3) {
      v = -0.3 + 0.3 * ((t - 0.26) / 0.04);
    } else if (t >= 0.4 && t < 0.56) {
      const tt = (t - 0.48) / 0.05;
      v = 0.25 * Math.exp(-tt * tt);
    }
    data.push(v);
  }
  return data;
}

function atrialFibrillation(samplesPerBeat) {
  const data = normalSinus(samplesPerBeat);
  const pEnd = Math.floor(0.16 * samplesPerBeat);
  for (let i = 0; i < pEnd; i += 1) {
    data[i] = (Math.random() - 0.5) * 0.08;
  }
  return data;
}

function stElevation(samplesPerBeat) {
  const data = normalSinus(samplesPerBeat);
  const stStart = Math.floor(0.28 * samplesPerBeat);
  const stEnd = Math.floor(0.42 * samplesPerBeat);
  for (let i = stStart; i < stEnd; i += 1) {
    data[i] += 0.35;
  }
  const tStart = Math.floor(0.4 * samplesPerBeat);
  const tEnd = Math.floor(0.56 * samplesPerBeat);
  for (let i = tStart; i < tEnd; i += 1) {
    data[i] += 0.15;
  }
  return data;
}

function ventricularTachycardia(samplesPerBeat) {
  const data = [];
  for (let i = 0; i < samplesPerBeat; i += 1) {
    const t = i / samplesPerBeat;
    const cycle = Math.sin(t * Math.PI * 2);
    const sharp = Math.sin(t * Math.PI * 4);
    data.push(0.8 * cycle + 0.2 * sharp + (Math.random() - 0.5) * 0.05);
  }
  return data;
}

const ECG_PATTERNS = {
  "Normal Sinus": { generator: normalSinus, hr: 72, color: "#22c55e" },
  "Sinus Tachycardia": { generator: normalSinus, hr: 130, color: "#f59e0b" },
  "Sinus Bradycardia": { generator: normalSinus, hr: 48, color: "#f59e0b" },
  "Atrial Fibrillation": { generator: atrialFibrillation, hr: 110, color: "#ef4444" },
  "ST Elevation (MI)": { generator: stElevation, hr: 85, color: "#ef4444" },
  "Ventricular Tachycardia": { generator: ventricularTachycardia, hr: 180, color: "#ef4444" },
};

function buildPlaybackBuffer(samples, repeats = 6, variation = 0) {
  const buffer = [];
  for (let i = 0; i < repeats; i += 1) {
    samples.forEach((sample) => {
      const jitter = variation ? 1 + (Math.random() - 0.5) * variation : 1;
      buffer.push(sample * jitter);
    });
  }
  return buffer;
}

function ECGWaveform({
  pattern = "Normal Sinus",
  width = 600,
  height = 200,
  onEcgData,
  ecgData = null,
}) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const bufferRef = useRef([]);
  const offsetRef = useRef(0);
  const [currentHR, setCurrentHR] = useState(ecgData?.heart_rate || 72);

  const displayPattern = ecgData?.pattern || pattern;
  const config = ECG_PATTERNS[displayPattern] || ECG_PATTERNS["Normal Sinus"];
  const liveSamples = Array.isArray(ecgData?.samples) && ecgData.samples.length > 0
    ? ecgData.samples
    : null;

  const generateSyntheticBuffer = useCallback(() => {
    const samplesPerBeat = Math.floor(200 * (60 / config.hr));
    const beatData = config.generator(samplesPerBeat);
    const hrVariation = config.hr + Math.floor((Math.random() - 0.5) * 4);
    setCurrentHR(hrVariation);

    if (onEcgData) {
      const msPerSample = 1000 / 200; // 5ms per sample at 200Hz
      const datapoints = beatData.map((amplitude, i) => ({
        t: Math.round(i * msPerSample),
        amplitude: parseFloat(amplitude.toFixed(4)),
      }));
      onEcgData({
        pattern: displayPattern,
        heart_rate: hrVariation,
        samples: beatData,
        samples_per_beat: samplesPerBeat,
        datapoints,
      });
    }

    return buildPlaybackBuffer(beatData, 6, 0.03);
  }, [config, displayPattern, onEcgData]);

  useEffect(() => {
    if (liveSamples) {
      bufferRef.current = buildPlaybackBuffer(liveSamples, 8);
      offsetRef.current = 0;
      setCurrentHR(ecgData?.heart_rate || config.hr);
      return;
    }

    bufferRef.current = generateSyntheticBuffer();
    offsetRef.current = 0;
  }, [config.hr, ecgData?.heart_rate, generateSyntheticBuffer, liveSamples]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const pixelsPerFrame = 2;
    const totalSamples = width / pixelsPerFrame;

    const draw = () => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "#1e3a5f";
      ctx.lineWidth = 0.5;
      const gridSmall = 20;
      const gridLarge = 100;

      ctx.globalAlpha = 0.3;
      for (let x = 0; x < width; x += gridSmall) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSmall) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += gridLarge) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridLarge) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const buffer = bufferRef.current;
      if (buffer.length === 0) {
        animRef.current = requestAnimationFrame(draw);
        return;
      }

      const midY = height * 0.55;
      const scale = height * 0.35;

      ctx.beginPath();
      ctx.strokeStyle = config.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = config.color;
      ctx.shadowBlur = 6;

      for (let i = 0; i < totalSamples; i += 1) {
        const idx = (Math.floor(offsetRef.current) + i) % buffer.length;
        const x = i * pixelsPerFrame;
        const y = midY - buffer[idx] * scale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.stroke();
      ctx.shadowBlur = 0;

      const scanX = (offsetRef.current * pixelsPerFrame) % width;
      const grad = ctx.createLinearGradient(scanX - 30, 0, scanX, 0);
      grad.addColorStop(0, "rgba(15, 23, 42, 0)");
      grad.addColorStop(1, "rgba(15, 23, 42, 0.95)");
      ctx.fillStyle = grad;
      ctx.fillRect(scanX - 30, 0, 35, height);

      offsetRef.current += liveSamples ? 1.2 : 1.5;
      if (offsetRef.current >= buffer.length) {
        if (liveSamples) {
          offsetRef.current = 0;
        } else {
          bufferRef.current = generateSyntheticBuffer();
          offsetRef.current = 0;
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);

    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [config.color, generateSyntheticBuffer, height, liveSamples, width]);

  const sourceLabel = ecgData?.source === "live-device" ? "LIVE DEVICE" : "SIMULATION";
  const sourceColor = ecgData?.source === "live-device" ? "#38bdf8" : "#64748b";

  return (
    <div
      style={{
        background: "#0f172a",
        borderRadius: "12px",
        padding: "12px",
        border: "1px solid #1e293b",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "8px",
          padding: "0 4px",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ color: config.color, fontSize: "12px", fontWeight: 700, letterSpacing: "0.05em" }}>
            ECG MONITOR
          </span>
          <span
            style={{
              color: sourceColor,
              fontSize: "10px",
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: "999px",
              background: `${sourceColor}1A`,
              border: `1px solid ${sourceColor}33`,
            }}
          >
            {sourceLabel}
          </span>
        </div>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <span style={{ color: "#22c55e", fontSize: "20px", fontWeight: 700, fontFamily: "monospace" }}>
            {currentHR} <span style={{ fontSize: "11px", fontWeight: 400 }}>bpm</span>
          </span>
          <span
            style={{
              color: config.color,
              fontSize: "10px",
              fontWeight: 600,
              padding: "3px 8px",
              background: `${config.color}20`,
              borderRadius: "4px",
              border: `1px solid ${config.color}40`,
            }}
          >
            {displayPattern}
          </span>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: `${height}px`, borderRadius: "8px" }}
      />
      {ecgData?.device_id && (
        <div style={{ marginTop: "8px", color: "#64748b", fontSize: "11px" }}>
          Device: {ecgData.device_id}
        </div>
      )}
    </div>
  );
}

/**
 * Static Recharts-based ECG graph for displaying saved ECG data.
 * Plots actual stored datapoints (t vs amplitude) instead of looping an animation.
 */
function ECGStaticChart({ ecgData, height = 200, live = false }) {
  if (!ecgData) return null;

  // Support both new datapoints format and legacy samples format
  let chartData;
  if (Array.isArray(ecgData.datapoints) && ecgData.datapoints.length > 0) {
    chartData = ecgData.datapoints;
  } else if (Array.isArray(ecgData.samples) && ecgData.samples.length > 0) {
    const msPerSample = 1000 / 200;
    chartData = ecgData.samples.map((amp, i) => ({
      t: Math.round(i * msPerSample),
      amplitude: parseFloat(Number(amp).toFixed(4)),
    }));
  } else {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: "#94a3b8", fontSize: "13px" }}>
        No ECG datapoints available.
      </div>
    );
  }

  // For live data, use accumulated datapoints directly; for saved, repeat 3x
  let repeatedData;
  if (live) {
    repeatedData = chartData;
  } else {
    repeatedData = [];
    const beatDuration = chartData[chartData.length - 1].t + (chartData.length > 1 ? chartData[1].t - chartData[0].t : 5);
    for (let rep = 0; rep < 3; rep++) {
      chartData.forEach((pt) => {
        repeatedData.push({
          t: pt.t + rep * beatDuration,
          amplitude: pt.amplitude,
        });
      });
    }
  }

  const patternName = ecgData.pattern || "Unknown";
  const config = ECG_PATTERNS[patternName] || { color: "#22c55e" };
  const hr = ecgData.heart_rate || "—";

  return (
    <div
      style={{
        background: "#0f172a",
        borderRadius: "12px",
        padding: "12px",
        border: "1px solid #1e293b",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "8px",
          padding: "0 4px",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ color: config.color, fontSize: "12px", fontWeight: 700, letterSpacing: "0.05em" }}>
            ECG RECORDING
          </span>
          <span
            style={{
              color: live ? "#22c55e" : "#64748b",
              fontSize: "10px",
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: "999px",
              background: live ? "rgba(34,197,94,0.1)" : "rgba(100,116,139,0.1)",
              border: `1px solid ${live ? "rgba(34,197,94,0.3)" : "rgba(100,116,139,0.2)"}`,
            }}
          >
            {live ? "LIVE" : "SAVED"}
          </span>
        </div>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <span style={{ color: "#22c55e", fontSize: "20px", fontWeight: 700, fontFamily: "monospace" }}>
            {hr} <span style={{ fontSize: "11px", fontWeight: 400 }}>bpm</span>
          </span>
          <span
            style={{
              color: config.color,
              fontSize: "10px",
              fontWeight: 600,
              padding: "3px 8px",
              background: `${config.color}20`,
              borderRadius: "4px",
              border: `1px solid ${config.color}40`,
            }}
          >
            {patternName}
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={repeatedData} margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e3a5f" strokeOpacity={0.4} />
          <XAxis
            dataKey="t"
            type="number"
            domain={["dataMin", "dataMax"]}
            tick={live ? false : { fill: "#475569", fontSize: 10 }}
            tickFormatter={(v) => `${v}ms`}
            stroke="#334155"
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={{ fill: "#475569", fontSize: 10 }}
            stroke="#334155"
            tickFormatter={(v) => v.toFixed(1)}
          />
          <Tooltip
            contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: "8px", fontSize: "12px" }}
            labelFormatter={(v) => `${v} ms`}
            formatter={(v) => [v.toFixed(3), "mV"]}
          />
          <Line
            type="monotone"
            dataKey="amplitude"
            stroke={config.color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
      {ecgData.device_id && (
        <div style={{ marginTop: "8px", color: "#64748b", fontSize: "11px" }}>
          Device: {ecgData.device_id}
        </div>
      )}
    </div>
  );
}

function ECGWithSelector({ onEcgData, defaultPattern }) {
  const [selectedPattern, setSelectedPattern] = useState(defaultPattern || "Normal Sinus");

  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: "6px",
          flexWrap: "wrap",
          marginBottom: "10px",
        }}
      >
        {Object.keys(ECG_PATTERNS).map((patternName) => (
          <button
            key={patternName}
            onClick={() => setSelectedPattern(patternName)}
            style={{
              padding: "4px 10px",
              fontSize: "10px",
              fontWeight: selectedPattern === patternName ? 700 : 500,
              border: "1px solid",
              borderColor: selectedPattern === patternName ? ECG_PATTERNS[patternName].color : "#334155",
              background: selectedPattern === patternName ? `${ECG_PATTERNS[patternName].color}20` : "#1e293b",
              color: selectedPattern === patternName ? ECG_PATTERNS[patternName].color : "#94a3b8",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            {patternName}
          </button>
        ))}
      </div>
      <ECGWaveform pattern={selectedPattern} onEcgData={onEcgData} />
    </div>
  );
}

export default ECGWaveform;
export { ECGWithSelector, ECGStaticChart, ECG_PATTERNS };
