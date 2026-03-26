"""
ECG Device Simulator — WebSocket server that mimics a real ECG monitor.

Streams ECG waveform data over WebSocket at ws://localhost:8765.
Randomly switches between ECG patterns to simulate a real patient.

Usage:
    pip install websockets
    python ecg_device_simulator.py
"""

import asyncio
import json
import math
import random
import time

import websockets

# ── ECG Pattern Generators ──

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
    "Normal Sinus": {"generator": normal_sinus, "hr": 72, "weight": 50},
    "Sinus Tachycardia": {"generator": normal_sinus, "hr": 130, "weight": 15},
    "Sinus Bradycardia": {"generator": normal_sinus, "hr": 48, "weight": 10},
    "Atrial Fibrillation": {"generator": atrial_fibrillation, "hr": 110, "weight": 10},
    "ST Elevation (MI)": {"generator": st_elevation, "hr": 85, "weight": 10},
    "Ventricular Tachycardia": {"generator": ventricular_tachycardia, "hr": 180, "weight": 5},
}


def pick_random_pattern():
    names = list(PATTERNS.keys())
    weights = [PATTERNS[n]["weight"] for n in names]
    return random.choices(names, weights=weights, k=1)[0]


def generate_ecg_packet(pattern_name):
    config = PATTERNS[pattern_name]
    hr = config["hr"] + random.randint(-3, 3)
    samples_per_beat = int(200 * (60 / hr))
    samples = config["generator"](samples_per_beat)

    # Add slight noise
    samples = [s + (random.random() - 0.5) * 0.02 for s in samples]

    ms_per_sample = 1000 / 200  # 5ms at 200Hz
    rounded_samples = [round(s, 4) for s in samples]
    datapoints = [
        {"t": round(i * ms_per_sample), "amplitude": v}
        for i, v in enumerate(rounded_samples)
    ]

    return {
        "type": "ecg_reading",
        "timestamp": time.time(),
        "pattern": pattern_name,
        "heart_rate": hr,
        "samples": rounded_samples,
        "samples_per_beat": samples_per_beat,
        "datapoints": datapoints,
        "device_id": "ECG-SIM-001",
    }


CONNECTED_CLIENTS = set()


async def ecg_handler(websocket):
    """Handle a single WebSocket client connection."""
    CONNECTED_CLIENTS.add(websocket)
    client_addr = websocket.remote_address
    print(f"[+] Client connected: {client_addr} (total: {len(CONNECTED_CLIENTS)})")

    current_pattern = pick_random_pattern()
    beats_on_pattern = 0
    pattern_duration = random.randint(15, 40)  # beats before possible switch

    try:
        while True:
            # Occasionally switch patterns (simulates changing patient state)
            beats_on_pattern += 1
            if beats_on_pattern > pattern_duration:
                current_pattern = pick_random_pattern()
                beats_on_pattern = 0
                pattern_duration = random.randint(15, 40)
                print(f"    Pattern changed to: {current_pattern}")

            packet = generate_ecg_packet(current_pattern)
            await websocket.send(json.dumps(packet))

            # Send at roughly the rate matching the heart rate
            interval = 60.0 / packet["heart_rate"]
            await asyncio.sleep(interval)

    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        CONNECTED_CLIENTS.discard(websocket)
        print(f"[-] Client disconnected: {client_addr} (total: {len(CONNECTED_CLIENTS)})")


async def main():
    port = 8765
    print(f"ECG Device Simulator starting on ws://localhost:{port}")
    print(f"Patterns: {', '.join(PATTERNS.keys())}")
    print("Waiting for connections...\n")

    async with websockets.serve(ecg_handler, "localhost", port):
        await asyncio.Future()  # run forever


if __name__ == "__main__":
    asyncio.run(main())
