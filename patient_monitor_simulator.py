"""
Live patient monitor simulator for the doctor dashboard.

Streams vitals and ECG packets together over WebSocket at ws://localhost:8766.

Usage:
    pip install websockets
    python patient_monitor_simulator.py
"""

import asyncio
import json
import math
import random
import time

import websockets


def normal_sinus(samples_per_beat):
    data = []
    for i in range(samples_per_beat):
        t = i / samples_per_beat
        v = 0.0
        if 0.0 <= t < 0.12:
            pt = (t - 0.06) / 0.04
            v = 0.15 * math.exp(-pt * pt)
        elif 0.16 <= t < 0.19:
            v = -0.1 * ((t - 0.16) / 0.03)
        elif 0.19 <= t < 0.22:
            v = -0.1 + 1.2 * ((t - 0.19) / 0.03)
        elif 0.22 <= t < 0.26:
            v = 1.1 - 1.4 * ((t - 0.22) / 0.04)
        elif 0.26 <= t < 0.30:
            v = -0.3 + 0.3 * ((t - 0.26) / 0.04)
        elif 0.40 <= t < 0.56:
            tt = (t - 0.48) / 0.05
            v = 0.25 * math.exp(-tt * tt)
        data.append(v)
    return data


def atrial_fibrillation(samples_per_beat):
    data = normal_sinus(samples_per_beat)
    p_end = int(0.16 * samples_per_beat)
    for i in range(p_end):
        data[i] = (random.random() - 0.5) * 0.08
    return data


def st_elevation(samples_per_beat):
    data = normal_sinus(samples_per_beat)
    st_start = int(0.28 * samples_per_beat)
    st_end = int(0.42 * samples_per_beat)
    for i in range(st_start, st_end):
        data[i] += 0.35
    t_start = int(0.40 * samples_per_beat)
    t_end = int(0.56 * samples_per_beat)
    for i in range(t_start, t_end):
        data[i] += 0.15
    return data


def ventricular_tachycardia(samples_per_beat):
    data = []
    for i in range(samples_per_beat):
        t = i / samples_per_beat
        cycle = math.sin(t * math.pi * 2)
        sharp = math.sin(t * math.pi * 4)
        data.append(0.8 * cycle + 0.2 * sharp + (random.random() - 0.5) * 0.05)
    return data


PATTERNS = {
    "Normal Sinus": {
        "generator": normal_sinus,
        "heart_rate": (68, 78),
        "oxygen": (97, 100),
        "temperature": (36.6, 37.2),
        "systolic_bp": (112, 124),
        "weight": 45,
    },
    "Sinus Tachycardia": {
        "generator": normal_sinus,
        "heart_rate": (118, 136),
        "oxygen": (95, 99),
        "temperature": (37.0, 37.8),
        "systolic_bp": (118, 134),
        "weight": 14,
    },
    "Sinus Bradycardia": {
        "generator": normal_sinus,
        "heart_rate": (45, 54),
        "oxygen": (97, 100),
        "temperature": (36.2, 36.9),
        "systolic_bp": (104, 118),
        "weight": 10,
    },
    "Atrial Fibrillation": {
        "generator": atrial_fibrillation,
        "heart_rate": (98, 126),
        "oxygen": (94, 98),
        "temperature": (36.7, 37.4),
        "systolic_bp": (108, 126),
        "weight": 12,
    },
    "ST Elevation (MI)": {
        "generator": st_elevation,
        "heart_rate": (78, 92),
        "oxygen": (91, 96),
        "temperature": (36.8, 37.5),
        "systolic_bp": (132, 154),
        "weight": 10,
    },
    "Ventricular Tachycardia": {
        "generator": ventricular_tachycardia,
        "heart_rate": (156, 182),
        "oxygen": (85, 93),
        "temperature": (37.1, 38.0),
        "systolic_bp": (84, 104),
        "weight": 9,
    },
}


def pick_random_pattern():
    names = list(PATTERNS.keys())
    weights = [PATTERNS[name]["weight"] for name in names]
    return random.choices(names, weights=weights, k=1)[0]


def vary_range(bounds):
    low, high = bounds
    if isinstance(low, int) and isinstance(high, int):
        return random.randint(low, high)
    return round(random.uniform(low, high), 1)


def generate_monitor_packet(pattern_name):
    config = PATTERNS[pattern_name]
    heart_rate = vary_range(config["heart_rate"])
    samples_per_beat = max(40, int(200 * (60 / heart_rate)))
    samples = config["generator"](samples_per_beat)
    samples = [round(s + (random.random() - 0.5) * 0.02, 4) for s in samples]

    timestamp = time.time()

    return {
        "type": "patient_monitor",
        "timestamp": timestamp,
        "monitor_id": "PATIENT-MON-001",
        "vitals": {
            "heart_rate": heart_rate,
            "oxygen": vary_range(config["oxygen"]),
            "temperature": vary_range(config["temperature"]),
            "systolic_bp": vary_range(config["systolic_bp"]),
        },
        "ecg_data": {
            "pattern": pattern_name,
            "heart_rate": heart_rate,
            "samples": samples,
            "samples_per_beat": samples_per_beat,
            "datapoints": [
                {"t": round(i * (1000 / 200)), "amplitude": v}
                for i, v in enumerate(samples)
            ],
            "device_id": "ECG-LIVE-001",
            "source": "live-device",
            "timestamp": timestamp,
        },
    }


async def monitor_handler(websocket):
    client_addr = websocket.remote_address
    print(f"[+] Client connected: {client_addr}")

    current_pattern = pick_random_pattern()
    beats_on_pattern = 0
    pattern_duration = random.randint(8, 20)

    try:
        while True:
            beats_on_pattern += 1
            if beats_on_pattern > pattern_duration:
                current_pattern = pick_random_pattern()
                beats_on_pattern = 0
                pattern_duration = random.randint(8, 20)
                print(f"    Pattern changed to: {current_pattern}")

            packet = generate_monitor_packet(current_pattern)
            await websocket.send(json.dumps(packet))
            await asyncio.sleep(1.0)
    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        print(f"[-] Client disconnected: {client_addr}")


async def main():
    port = 8766
    print(f"Patient monitor simulator starting on ws://localhost:{port}")
    print("Streaming live vitals + ECG packets")
    print(f"Patterns: {', '.join(PATTERNS.keys())}")
    print("Waiting for connections...\n")

    async with websockets.serve(monitor_handler, "localhost", port):
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
