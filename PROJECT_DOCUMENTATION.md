# APEX HEALTH — Comprehensive Project Report & Development Roadmap

## Track 5: AI-Based Vital Analysis & Health Prediction System

---

# TABLE OF CONTENTS

1. [Problem Statement](#1-problem-statement)
2. [Current Project State — What We Have](#2-current-project-state--what-we-have)
3. [Gap Analysis — What's Missing](#3-gap-analysis--whats-missing)
4. [Phase-by-Phase Development Plan](#4-phase-by-phase-development-plan)
5. [Real-World Applicability in Indian Hospitals](#5-real-world-applicability-in-indian-hospitals)
6. [Technical Architecture Summary](#6-technical-architecture-summary)

---

# 1. Problem Statement

> **Track 5: VIT Internship Special Track — AI-Based Vital Analysis & Health Prediction System**
>
> Design and develop an intelligent application that collects and analyzes human vital parameters such as heart rate, SpO2, ECG, and temperature using machine learning.
>
> **Requirements:**
> - Accept real-time or sample dataset inputs of vitals
> - Apply ML models to analyze and predict potential health conditions
> - Compare predictions with provided medical reports
> - Display results through an interactive dashboard
> - Include data visualization (graphs, alerts, trends)
>
> **Expected Outcome:** A functional application capable of predicting health conditions with a visually rich interface and reasonable accuracy.

---

# 2. Current Project State — What We Have

## 2.1 Architecture Overview

| Layer | Technology | Details |
|-------|-----------|---------|
| Frontend | React 19 SPA | 5 routes, Create React App, port 3000 |
| Backend | Django 6 + DRF | Single `login` app, 16 API endpoints, port 8000 |
| Database | SQLite | 4 models (StaffProfile, Patient, TriageRequest, EmergencyRequest) |
| ML Pipeline | scikit-learn Random Forest | 2 models (risk prediction + department classification) |
| NLP | SentenceTransformer + Whisper | Multilingual symptom analysis + voice transcription |
| Auth | Django Sessions | Role-based (Nurses group, Doctors group), employee_id login |

## 2.2 Frontend Pages (5 Total)

### 2.2.1 Login Page (`/`)
- Employee ID + password authentication
- DNA helix animation background
- Auto-redirect based on role (nurse → `/nurse`, doctor → `/doctor`)
- CSRF token management via cookies
- Error banner for failed login

### 2.2.2 Nurse Dashboard (`/nurse`)
- Displays all triage + emergency requests created by the logged-in nurse
- Card grid layout showing:
  - Patient name, age, gender
  - Risk badge (High = red, Moderate = orange, Low = green, Emergency = red)
  - Vital signs grid: BP, Heart Rate, Temperature, O2
  - Department assignment + creation timestamp
- Navigation buttons to Emergency Cases and Inpatients pages
- Logout functionality

### 2.2.3 Emergency Cases (`/nurse/emergency`)
- Multi-step workflow for creating emergency cases:
  1. **Patient Selection** — Toggle between existing (search by name, debounced 300ms) or new patient registration (demographics + 10 medical history checkboxes)
  2. **Symptom Input** — Manual textarea OR voice recording via MediaRecorder API → Whisper transcription/translation
  3. **Department Assignment** — SentenceTransformer embedding similarity → department + confidence score; optional manual override from 10 department buttons
  4. **Doctor Selection** — Fetches doctors by department sorted by patient count (least-loaded first), auto-selects optimal doctor
  5. **Confirmation** — Creates emergency request, displays assigned doctor + department
- Error handling via inline dismissable banner (no `alert()`)

### 2.2.4 Inpatients (`/nurse/inpatients`)
- 6-step state machine workflow:
  1. **Ask PDF** — Yes/No toggle for medical report availability
  2. **PDF Upload** — Upload PDF → backend extracts text via pdfplumber, matches symptoms via keyword patterns, extracts patient name via regex
  3. **PDF Patient Confirm** — Shows extracted symptoms + suggested patient name, auto-searches for matching patients
  4. **Patient Select** — Search existing or register new patient
  5. **Triage Form** — 4 vital inputs (all required) + 29 symptom checkboxes grouped by severity (Critical/Moderate/Mild) + voice-to-symptom auto-fill
  6. **Done** — Success message with triage ID, assigned doctor, predicted department, risk level
- Voice feature: records audio → Whisper transcribes → keyword matching auto-ticks symptom checkboxes
- SYMPTOM_KEYWORDS mapping: 29 symptoms × multiple keyword variants each

### 2.2.5 Doctor Dashboard (`/doctor`)
- **List View:** Tab filter (All/Triage/Emergency) with clickable case cards
- **Detail View** (selected case):
  - **Human Body SVG Visualization** — 8 anatomical regions (head, throat, chest, abdomen, L/R arms, L/R legs), color-coded by symptom severity:
    - Red (#ef4444): Critical symptoms
    - Orange (#f59e0b): Moderate symptoms
    - Green (#4ade80): Mild symptoms
    - Pulse animation on affected areas + floating tooltip on hover
  - **Patient Info Card** — Name, age, gender, blood group, risk badge, vital signs display
  - **Active Clinical Symptoms** — Tag list with severity colors
  - **Actions:**
    - Resolve/Discharge (DELETE triage, confirmation modal)
    - Convert Emergency to Inpatient (modal form: re-enter vitals + select symptoms → runs ML pipeline → creates triage, deletes emergency)
    - Edit Patient History (modal: 10 medical history checkboxes + allergies/surgeries textareas → PATCH)

## 2.3 Backend API Endpoints (16 Total)

### Authentication (3 endpoints)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/login/` | POST | Session login via employee_id + password |
| `/api/logout/` | POST | Session logout |
| `/api/user-role/` | GET | Returns `{role, name}` for role-based routing |

### Dashboard (2 endpoints)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/nurse-dashboard/` | GET | All triage + emergency requests for logged-in nurse |
| `/api/doctor-dashboard/` | GET | `{triage_requests, emergency_requests}` with full patient data |

### Patient Management (3 endpoints)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/patient/search/?q=` | GET | Case-insensitive name search, top 10 results |
| `/api/patient/create/` | POST | Register new patient with demographics + history |
| `/api/patient/<id>/history/` | PATCH | Doctor updates medical history booleans + text fields |

### Triage (2 endpoints)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/triage-request/create/` | POST | Create triage with vitals + symptoms → ML risk + department prediction → auto-assign doctor |
| `/api/triage-request/<id>/resolve/` | DELETE | Doctor resolves/discharges (ownership verified) |

### Emergency (3 endpoints)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/doctors/?department=` | GET | List doctors by department with patient counts |
| `/api/emergency/confirm/` | POST | Create emergency case with doctor assignment |
| `/api/emergency/<id>/convert/` | POST | Convert emergency → triage (runs ML pipeline) |

### AI/ML (3 endpoints)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/triage/` | POST | Text symptom analysis → SentenceTransformer embeddings → department + confidence |
| `/api/whisper/` | POST | Audio file → Whisper transcription + translation to English |
| `/api/inpatient-analyze/` | POST | PDF → pdfplumber text extraction → regex patient name + keyword symptom matching |

## 2.4 ML Models (2 Trained Models)

### Model 1: Risk Prediction (`triage_model.pkl`)
- **Algorithm:** Random Forest (scikit-learn)
- **Input Features (~42 after encoding):**
  - Demographics: Age, Gender (one-hot encoded)
  - Vitals: Systolic_BP, Heart_Rate, Temperature, Oxygen
  - Symptoms: 29 boolean fields
  - Medical History: 10 boolean fields
- **Output:** `{Risk: "High"/"Moderate"/"Low", Confidence: float%, Top_Contributing_Factors: dict}`
- **Feature Importance:** Computed as `feature_value × feature_importance_`, top 8 factors above threshold 10

### Model 2: Department Classification (`department_model.pkl`)
- **Algorithm:** Random Forest
- **Input Features (~44 after encoding):** All risk model features + Risk level (one-hot encoded)
- **Output:** `{Department: string, Confidence: float%}`
- **Chaining:** Called after risk prediction; risk result is added as input feature

### Embedding Model (SentenceTransformer)
- **Model:** `paraphrase-multilingual-MiniLM-L12-v2`
- **Usage:** Encodes free-text symptom descriptions → cosine similarity against 10 pre-encoded department descriptions → returns best match
- **Critical keyword override:** "unconscious", "not breathing", "cardiac arrest", "massive bleeding" → auto-returns Emergency with confidence 1.0
- **Confidence threshold:** < 0.45 defaults to General_Medicine

### Whisper Model
- **Model:** OpenAI Whisper (medium)
- **Task:** Always translates to English
- **Language support:** 17 languages from StaffProfile preference
- **Loaded at module level** (not per-request)

## 2.5 Data Model — Vital Parameters Currently Tracked

| Parameter | Field Name | Type | Unit | Where Collected |
|-----------|-----------|------|------|----------------|
| Blood Pressure (Systolic) | `systolic_bp` | Integer | mmHg | Inpatients form, Convert form |
| Heart Rate | `heart_rate` | Integer | bpm | Inpatients form, Convert form |
| Temperature | `temperature` | Float | °C | Inpatients form, Convert form |
| Oxygen Saturation | `oxygen` | Integer | % | Inpatients form, Convert form |

**Key limitation:** Vitals are stored as a **single snapshot** per TriageRequest. No time-series history. When a case is resolved (DELETE), all vital data is permanently destroyed.

## 2.6 Data Visualization Currently Present

| Element | Location | Type |
|---------|----------|------|
| Risk badges | NurseDashboard, DoctorDashboard | Color-coded text labels |
| Vital signs grid | NurseDashboard, DoctorDashboard, Inpatients | 4-cell grid with plain text numbers |
| Human body SVG | DoctorDashboard (detail view) | Interactive anatomical map with colored regions |
| Symptom severity tags | DoctorDashboard | Colored tag list |

**What's NOT present:** No line charts, no bar charts, no gauges, no pie charts, no trend lines, no sparklines, no real-time monitors, no ECG waveforms, no threshold alerts.

---

# 3. Gap Analysis — What's Missing

## 3.1 Gap Matrix Against Problem Statement

| # | Problem Statement Requirement | Current Status | Severity |
|---|------------------------------|---------------|----------|
| G1 | **ECG parameter** — "heart rate, SpO2, **ECG**, and temperature" | Not implemented at all — no field, no input, no visualization | CRITICAL |
| G2 | **Health condition prediction** — "predict potential health conditions" | Only predicts risk level (High/Moderate/Low) and department — NOT actual diseases/conditions | CRITICAL |
| G3 | **Data visualization (graphs, alerts, trends)** — explicitly required | Zero charts/graphs exist — only text displays and a body SVG | CRITICAL |
| G4 | **Compare predictions with medical reports** — explicitly required | PDF extracts symptoms but never compares against ML predictions | CRITICAL |
| G5 | **Real-time or sample dataset inputs** — explicitly required | Only manual one-time form entry; no streaming, no CSV/dataset upload | HIGH |
| G6 | **Alert system** — "alerts" is explicitly listed | No threshold-based alerts, no notifications, no warning system | HIGH |
| G7 | **Vital trend tracking** — needed for "trends" requirement | Single snapshot per patient; no time-series data; data destroyed on resolve | HIGH |
| G8 | **Individual vital analysis** — "analyzes human vital parameters" | Vitals are raw ML inputs with no individual range classification | MEDIUM |
| G9 | **Visually rich interface** — expected outcome | Functional but text-heavy; no charts, gauges, or dynamic visuals beyond body SVG | MEDIUM |

## 3.2 Detailed Gap Descriptions

### G1 — ECG Data (CRITICAL)

The problem statement explicitly names ECG as a required vital parameter. The entire project has zero ECG support:
- No `ecg_data` field in any model
- No ECG input mechanism (file upload, waveform drawing, simulated data)
- No ECG visualization (waveform chart)
- No ECG-based analysis in the ML pipeline

**Impact:** This is a named requirement — judges will look for it specifically.

### G2 — Health Condition Prediction (CRITICAL)

The problem statement says "predict potential health conditions." Our ML pipeline predicts:
- **Risk level** (High/Moderate/Low) — this is triage severity, not a health condition
- **Department** (Cardiology, Neurology, etc.) — this is routing, not a diagnosis

Neither of these answers "what disease/condition might this patient have?" which is the core ask.

**What it should predict:** "Suspected Hypertensive Crisis (87% confidence), Possible Acute Coronary Syndrome (34% confidence), Anxiety Disorder (12% confidence)"

### G3 — Data Visualization (CRITICAL)

The problem statement explicitly says "include data visualization (graphs, alerts, trends)." Currently:
- Risk levels are shown as colored text badges
- Vitals are displayed as plain numbers in a grid
- The body SVG is the only visual element, and it shows symptom locations — not vital data

**Missing entirely:**
- Line/area charts for vital trends over time
- Gauge/radial charts for current vital readings with normal/danger zones
- Bar charts for department load or risk distribution
- ECG waveform display
- Sparklines or mini-charts on dashboard cards
- Any form of time-series visualization

### G4 — Prediction vs. Report Comparison (CRITICAL)

The problem statement says "compare predictions with provided medical reports." Currently:
- PDFs are uploaded and symptoms are extracted via keyword matching
- ML models predict risk and department
- But there is **zero comparison UI** — the extracted report data and ML predictions are never shown side-by-side
- No agreement/disagreement analysis
- No accuracy metrics

### G5 — Real-Time / Sample Dataset Input (HIGH)

Currently vitals are typed once into a form. No support for:
- Uploading a CSV/JSON dataset of vitals
- Simulated real-time vital feeds
- IoT device integration
- Auto-populating dashboards from sample data
- Continuous vital monitoring simulation

### G6 — Alert System (HIGH)

No clinical alerts exist. The error banners in the UI are for form validation errors, not clinical warnings. Missing:
- Threshold-based alerts (HR > 120, SpO2 < 92%, Temp > 39°C, BP > 180)
- Visual alert banners on dashboards
- Color-coded vital values based on normal/abnormal ranges
- Alert history or log

### G7 — Vital Trend Tracking (HIGH)

The database stores a single vital snapshot per TriageRequest (OneToOne with Patient). When resolved (DELETE), all data is destroyed. This makes trend analysis impossible. Missing:
- A `VitalReading` model with timestamps for time-series storage
- API endpoints to record periodic readings
- API endpoints to fetch vital history
- Data retention after case resolution

### G8 — Individual Vital Analysis (MEDIUM)

Vitals are passed as raw numbers to the ML model without individual interpretation. Missing:
- Range classification per vital:
  - HR: Bradycardia (<60), Normal (60-100), Tachycardia (>100)
  - SpO2: Normal (>95%), Mild hypoxia (90-95%), Severe (<90%)
  - Temp: Hypothermia (<35°C), Normal (36.1-37.2°C), Fever (>37.5°C), High (>39°C)
  - BP: Hypotension (<90), Normal (90-120), Elevated (120-140), Hypertension Stage 1 (140-160), Hypertension Stage 2 (>160), Crisis (>180)
- Color-coded display based on range
- Per-vital status indicators

---

# 4. Phase-by-Phase Development Plan

## Overview

| Phase | Focus | Priority |
|-------|-------|----------|
| Phase 1 | Vital Analysis Foundation | CRITICAL |
| Phase 2 | Health Condition Prediction ML | CRITICAL |
| Phase 3 | Data Visualization Dashboard | CRITICAL |
| Phase 4 | Prediction vs. Report Comparison | CRITICAL |
| Phase 5 | ECG Support | CRITICAL |
| Phase 6 | Alert System | HIGH |
| Phase 7 | Sample Dataset & Simulation | HIGH |
| Phase 8 | Polish & Demo Readiness | MEDIUM |

---

## Phase 1: Vital Analysis Foundation

**Goal:** Enable individual vital analysis, historical vital tracking, and vital range classification — the foundation everything else builds on.

### Step 1.1 — New `VitalReading` Model

**File:** `Triage/login/models.py`

Add a new model to store time-series vital readings:

```python
class VitalReading(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="vital_readings")
    recorded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)

    heart_rate = models.IntegerField()              # bpm
    oxygen = models.IntegerField()                  # SpO2 %
    temperature = models.FloatField()               # Celsius
    systolic_bp = models.IntegerField()             # mmHg
    diastolic_bp = models.IntegerField(null=True, blank=True)  # NEW: mmHg
    ecg_data = models.JSONField(null=True, blank=True)         # NEW: ECG readings (for Phase 5)

    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']
```

**Why `diastolic_bp`:** Currently only systolic is tracked. Real clinical vitals always record both systolic and diastolic (e.g., 120/80). Adding diastolic makes the system clinically realistic.

**Why `ecg_data` as JSONField:** Allows storing ECG feature arrays (QRS duration, PR interval, QT interval, ST deviation) or raw waveform sample points. JSONField keeps the schema flexible for Phase 5.

### Step 1.2 — Vital Analysis Utility

**File:** Create `Triage/login/vital_analysis.py`

```python
def analyze_vital(vital_name, value):
    """
    Returns: {status: 'normal'/'warning'/'critical', label: str, range: str, color: str}
    """
```

Define clinical ranges for each vital:

| Vital | Critical Low | Warning Low | Normal | Warning High | Critical High |
|-------|-------------|-------------|--------|-------------|--------------|
| Heart Rate | < 40 | 40-59 | 60-100 | 101-130 | > 130 |
| SpO2 | < 85% | 85-89% | 90-100%* | — | — |
| Temperature | < 35°C | 35-36°C | 36.1-37.2°C | 37.3-39°C | > 39°C |
| Systolic BP | < 80 | 80-89 | 90-120 | 121-140 | > 140 |
| Diastolic BP | < 50 | 50-59 | 60-80 | 81-90 | > 90 |

*Note: SpO2 normal is clinically ≥95%, but 90-94% is "acceptable" in certain conditions. For alerting, < 92% is the standard warning threshold in Indian hospital protocols (as per NMC guidelines).

### Step 1.3 — New API Endpoints

**File:** `Triage/login/views.py` + `Triage/login/urls.py`

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/vitals/record/` | POST | Record a new vital reading for a patient |
| `/api/vitals/<patient_id>/history/` | GET | Get vital reading history for a patient (with optional `?hours=24` filter) |
| `/api/vitals/<patient_id>/latest/` | GET | Get latest reading with individual vital analysis (status/range/color per vital) |

**POST `/api/vitals/record/` request body:**
```json
{
    "patient_id": 5,
    "heart_rate": 88,
    "oxygen": 97,
    "temperature": 37.1,
    "systolic_bp": 125,
    "diastolic_bp": 82
}
```

**GET `/api/vitals/<patient_id>/latest/` response:**
```json
{
    "heart_rate": {"value": 88, "unit": "bpm", "status": "normal", "label": "Normal", "color": "#22c55e"},
    "oxygen": {"value": 97, "unit": "%", "status": "normal", "label": "Normal", "color": "#22c55e"},
    "temperature": {"value": 37.1, "unit": "°C", "status": "normal", "label": "Normal", "color": "#22c55e"},
    "systolic_bp": {"value": 125, "unit": "mmHg", "status": "warning", "label": "Elevated", "color": "#f59e0b"},
    "diastolic_bp": {"value": 82, "unit": "mmHg", "status": "warning", "label": "Elevated", "color": "#f59e0b"},
    "timestamp": "2026-03-23T10:30:00Z"
}
```

### Step 1.4 — Also Save Vitals to VitalReading on Triage Creation

**File:** `Triage/login/views.py` — modify `triage_request_create` and `convert_emergency_to_triage`

After creating the TriageRequest, also create a VitalReading record:

```python
VitalReading.objects.create(
    patient=patient,
    recorded_by=request.user,
    heart_rate=int(heart_rate),
    oxygen=int(oxygen),
    temperature=float(temperature),
    systolic_bp=int(systolic_bp),
)
```

This ensures historical data starts accumulating from day one without changing the existing triage flow.

### Step 1.5 — Frontend: Vital Status Indicators

**File:** All dashboard pages

Replace plain-text vital displays with color-coded indicators:
- Green background + text for normal range
- Orange/yellow for warning
- Red for critical
- Add range label below value (e.g., "Tachycardia" under HR 115)

**Example UI change in NurseDashboard card:**
```
Before:  HR: 115
After:   HR: 115 bpm  [orange badge: "Tachycardia"]
```

---

## Phase 2: Health Condition Prediction (ML Model)

**Goal:** Add a third ML model that predicts actual health conditions (not just risk level/department).

> **Note:** This is the ML friend's deliverable. Below is the integration spec.

### Step 2.1 — ML Model Development (Friend's Task)

### Step 2.2 — Backend Integration

**File:** `Triage/login/views.py`

In `triage_request_create` and `convert_emergency_to_triage`, after the existing ML calls:

```python
# Existing:
risk_result = predict_risk(model_input)
prediction = predict_department(model_input2)

# NEW — Step 3:
from .D.condition_model import predict_conditions
model_input3 = {**model_input, "Risk": predicted_risk, "Department": predicted_department}
conditions_result = predict_conditions(model_input3)
```

### Step 2.3 — Store Predictions

**File:** `Triage/login/models.py`

Add to TriageRequest model:
```python
predicted_conditions = models.JSONField(null=True, blank=True)
# Stores: [{"condition": "...", "confidence": float}, ...]
```

Run migration after adding.

### Step 2.4 — Update API Responses

Modify `triage_request_create` response and `doctor_dashboard_api` serialization to include `predicted_conditions`.

### Step 2.5 — Frontend: Condition Display

**File:** `frontend/src/pages/DoctorDashboard.js`

In the detail view, add a "Predicted Conditions" section:
- List of conditions with confidence bars (horizontal progress bars)
- Primary condition highlighted with larger text
- Color coding: >70% = red/high confidence, 40-70% = orange, <40% = gray/low

**Example UI:**
```
Predicted Health Conditions
━━━━━━━━━━━━━━━━━━━━━━━━━
[████████████████████░░] 87.5%  Hypertensive Crisis
[████████░░░░░░░░░░░░░░] 34.2%  Acute Coronary Syndrome
[███░░░░░░░░░░░░░░░░░░░] 12.1%  Anxiety Disorder
```

---

## Phase 3: Data Visualization Dashboard

**Goal:** Add charts, graphs, gauges, and trend visualizations. This is the "visually rich interface" the problem statement demands.

### Step 3.0 — Install Chart Library

```bash
cd frontend
npm install recharts
```

**Why Recharts:** Lightweight, React-native, composable, great docs, supports all chart types needed. Alternatives: chart.js (react-chartjs-2) or victory — but recharts has the best React integration.

### Step 3.1 — Vital Gauges Component

**File:** Create `frontend/src/components/VitalGauge.js`

Radial/semicircular gauge for each vital parameter showing:
- Current value at center
- Color arc (green → orange → red based on range)
- Min/max labels
- Status text below (e.g., "Normal", "Tachycardia")

**Used in:** DoctorDashboard detail view (replace the plain text vitals grid)

**Implementation:** Use recharts `RadialBarChart` or build custom SVG gauges.

Four gauges in a row:
```
[HR Gauge: 88bpm]  [SpO2 Gauge: 97%]  [Temp Gauge: 37.1°C]  [BP Gauge: 125/82]
     Normal              Normal              Normal              Elevated
```

### Step 3.2 — Vital Trend Line Charts

**File:** Create `frontend/src/components/VitalTrendChart.js`

Line chart showing vital history over time:
- X-axis: timestamps
- Y-axis: vital value
- Colored reference bands for normal/warning/critical ranges
- Tooltip on hover showing exact value + time
- Toggle between vitals (HR / SpO2 / Temp / BP)

**Data source:** GET `/api/vitals/<patient_id>/history/`

**Used in:** DoctorDashboard detail view — new "Vital Trends" tab/section

**Implementation with Recharts:**
```jsx
<LineChart data={vitalHistory}>
  <ReferenceArea y1={60} y2={100} fill="#22c55e" fillOpacity={0.1} />  {/* normal */}
  <ReferenceArea y1={100} y2={130} fill="#f59e0b" fillOpacity={0.1} /> {/* warning */}
  <ReferenceArea y1={130} y2={200} fill="#ef4444" fillOpacity={0.1} /> {/* critical */}
  <Line dataKey="heart_rate" stroke="#ef4444" />
  <Tooltip />
  <XAxis dataKey="timestamp" />
  <YAxis />
</LineChart>
```

### Step 3.3 — Risk Distribution Chart

**File:** Create `frontend/src/components/RiskDistributionChart.js`

Donut/pie chart on the DoctorDashboard showing:
- Distribution of High / Moderate / Low risk patients assigned to this doctor
- Center text: total patient count
- Segment colors: red / orange / green

**Used in:** DoctorDashboard list view (sidebar or header area)

### Step 3.4 — Department Load Bar Chart

**File:** Create `frontend/src/components/DepartmentChart.js`

Horizontal bar chart showing patient count per department:
- One bar per department
- Color intensity based on load
- Shows both triage and emergency counts

**Data source:** New endpoint or computed from existing doctor-dashboard data

**Used in:** NurseDashboard (helps nurses see hospital-wide load)

### Step 3.5 — Condition Confidence Chart

**File:** Create `frontend/src/components/ConditionChart.js`

Horizontal bar chart for predicted conditions:
- Each bar = one predicted condition
- Bar length = confidence %
- Color: gradient from green (<40%) to orange (40-70%) to red (>70%)
- Replaces the plain list from Phase 2.5

**Used in:** DoctorDashboard detail view, Prediction Comparison view (Phase 4)

### Step 3.6 — Dashboard Overview Cards with Sparklines

**File:** Modify `frontend/src/pages/NurseDashboard.js`

Add mini sparkline charts to each triage card:
- Tiny line showing last 5-10 vital readings as a trend
- Arrow indicator: ↑ (improving) / ↓ (declining) / → (stable)
- Only for patients with >1 vital reading

**Implementation:** Use recharts `Sparkline` component or tiny `LineChart` with no axes.

---

## Phase 4: Prediction vs. Report Comparison

**Goal:** Fulfill the "compare predictions with provided medical reports" requirement.

### Step 4.1 — Enhanced PDF Analysis Response

**File:** `Triage/login/views.py` — modify `inpatient_analyze`

Currently returns: `{patient_name, matched_symptoms, raw_text}`

Enhance to also extract:
- **Mentioned conditions/diagnoses** from the report text (regex + keyword matching for condition names)
- **Mentioned vitals** from the report text (regex for "BP: 140/90", "HR: 110", etc.)

```python
# New response format:
{
    "patient_name": "John Doe",
    "matched_symptoms": {"chest_pain": true, "persistent_fever": true},
    "extracted_conditions": ["Hypertension", "Type 2 Diabetes"],
    "extracted_vitals": {"heart_rate": 110, "systolic_bp": 145},
    "raw_text": "..."
}
```

### Step 4.2 — Comparison API Endpoint

**File:** `Triage/login/views.py` + `urls.py`

New endpoint: **POST `/api/predictions/compare/`**

**Request body:**
```json
{
    "triage_request_id": 5,
    "report_conditions": ["Hypertension", "Type 2 Diabetes"],
    "report_vitals": {"heart_rate": 110, "systolic_bp": 145}
}
```

**Response:**
```json
{
    "ml_predictions": {
        "risk": "High",
        "department": "Cardiology",
        "conditions": [
            {"condition": "Hypertensive Crisis", "confidence": 87.5},
            {"condition": "Acute Coronary Syndrome", "confidence": 34.2}
        ]
    },
    "report_findings": {
        "conditions": ["Hypertension", "Type 2 Diabetes"],
        "vitals": {"heart_rate": 110, "systolic_bp": 145}
    },
    "comparison": {
        "matching_conditions": ["Hypertension"],
        "ml_only": ["Acute Coronary Syndrome"],
        "report_only": ["Type 2 Diabetes"],
        "agreement_score": 50.0,
        "vital_deviation": {
            "heart_rate": {"report": 110, "current": 88, "change": -22, "direction": "improved"},
            "systolic_bp": {"report": 145, "current": 125, "change": -20, "direction": "improved"}
        }
    }
}
```

### Step 4.3 — Comparison UI Component

**File:** Create `frontend/src/components/PredictionComparison.js`

Side-by-side comparison layout:

```
┌──────────────────────────┬──────────────────────────┐
│    ML PREDICTIONS        │    MEDICAL REPORT        │
├──────────────────────────┼──────────────────────────┤
│ ● Hypertensive Crisis    │ ● Hypertension           │
│   87.5% confidence       │   (from report)          │
│                          │                          │
│ ● Acute Coronary Syn.    │ ● Type 2 Diabetes        │
│   34.2% confidence       │   (from report)          │
├──────────────────────────┴──────────────────────────┤
│  AGREEMENT: 50%  ████████░░░░░░░░░░░░               │
│  ✓ Match: Hypertension                              │
│  ! ML only: Acute Coronary Syndrome                 │
│  ! Report only: Type 2 Diabetes                     │
├─────────────────────────────────────────────────────┤
│  VITAL CHANGES                                      │
│  HR:  110 → 88 bpm  (improved)                      │
│  BP:  145 → 125 mmHg (improved)                     │
└─────────────────────────────────────────────────────┘
```

**Used in:** DoctorDashboard detail view — new "Report Comparison" tab (only shown if PDF was uploaded for this patient)

### Step 4.4 — Store PDF Report Data

**File:** `Triage/login/models.py`

Add to TriageRequest:
```python
report_conditions = models.JSONField(null=True, blank=True)   # From PDF extraction
report_vitals = models.JSONField(null=True, blank=True)       # From PDF extraction
report_raw_text = models.TextField(blank=True, null=True)     # Original PDF text
```

This allows the comparison to be viewed later even if the PDF is not re-uploaded.

---

## Phase 5: ECG Support

**Goal:** Add ECG as a vital parameter — input, storage, visualization, and analysis.

### Step 5.1 — ECG Data Input (Simulated)

Since this is a hackathon demo (not connected to real ECG hardware), implement simulated ECG:

**Option A — Sample ECG Dataset Upload:**
- User uploads a CSV with ECG sample data (time, voltage columns)
- Parse and store as JSON array in `VitalReading.ecg_data`

**Option B — Simulated ECG Generator (Recommended for Demo):**
- Generate a realistic ECG waveform (P-QRS-T pattern) using mathematical functions
- Display as animated waveform on dashboard
- Allow selection of normal/abnormal patterns:
  - Normal Sinus Rhythm
  - Sinus Tachycardia
  - Sinus Bradycardia
  - Atrial Fibrillation (AF)
  - ST Elevation (MI indicator)
  - Ventricular Tachycardia

### Step 5.2 — ECG Waveform Visualization

**File:** Create `frontend/src/components/ECGWaveform.js`

Real-time animated ECG line chart:
- Green line on dark background (classic monitor look)
- Scrolling from right to left
- Grid lines (like real ECG paper — small squares 1mm, large squares 5mm)
- Heart rate derived from R-R interval displayed
- Anomaly markers (highlight ST segment if elevated)

**Implementation:** Use `recharts` LineChart with custom animation, or HTML5 Canvas for smoother animation.

```
┌─────────────────────────────────────────────────────┐
│  ECG Monitor          HR: 72 bpm    [Normal Sinus]  │
│─────────────────────────────────────────────────────│
│  /\                    /\                    /\     │
│ /  \   /\            /  \   /\            /  \     │
│/    \_/  \__________/    \_/  \__________/    \    │
│                                                     │
│  P   QRS  T          P   QRS  T                     │
└─────────────────────────────────────────────────────┘
```

### Step 5.3 — ECG Feature Extraction for ML

**File:** Create `Triage/login/ecg_analysis.py`

Extract clinically relevant features from ECG data:
```python
def extract_ecg_features(ecg_data):
    return {
        "heart_rate_ecg": 72,          # R-R interval derived
        "qrs_duration_ms": 90,         # Normal: 80-120ms
        "pr_interval_ms": 160,         # Normal: 120-200ms
        "qt_interval_ms": 380,         # Normal: 350-440ms
        "st_deviation_mv": 0.1,        # Normal: <0.1mV
        "rhythm": "Normal Sinus",      # Classification
        "anomalies": []                 # List of detected anomalies
    }
```

These features can be added to the ML model input (Phase 2 model update).

### Step 5.4 — ECG Input UI

**File:** Modify `frontend/src/pages/Inpatients.js`

Add ECG section to the triage form:
- "ECG Data" section after vitals
- Dropdown: Select ECG pattern (for simulation)
- OR: File upload for CSV ECG data
- Preview waveform before submission

---

## Phase 6: Alert System

**Goal:** Add real-time threshold-based vital alerts.

### Step 6.1 — Alert Configuration

**File:** Create `Triage/login/alert_config.py`

Define default alert thresholds (based on Indian clinical standards — NMC/MCI guidelines):

```python
ALERT_THRESHOLDS = {
    "heart_rate": {
        "critical_low": 40, "warning_low": 50,
        "warning_high": 120, "critical_high": 150
    },
    "oxygen": {
        "critical_low": 85, "warning_low": 92
    },
    "temperature": {
        "warning_high": 38.5, "critical_high": 40.0,
        "warning_low": 35.5, "critical_low": 35.0
    },
    "systolic_bp": {
        "critical_low": 80, "warning_low": 90,
        "warning_high": 140, "critical_high": 180
    }
}
```

### Step 6.2 — Alert Generation

**File:** `Triage/login/views.py`

When a vital reading is recorded (POST `/api/vitals/record/`):
1. Check each vital against thresholds
2. Generate alert objects for any violations
3. Return alerts in the response

**Alert model:**
```python
class VitalAlert(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="alerts")
    vital_name = models.CharField(max_length=20)    # heart_rate, oxygen, etc.
    value = models.FloatField()
    severity = models.CharField(max_length=10)       # warning, critical
    message = models.CharField(max_length=200)       # "Heart Rate 150 bpm - Critical Tachycardia"
    acknowledged = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
```

### Step 6.3 — Alert API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/alerts/active/` | GET | Get all unacknowledged alerts for doctor's patients |
| `/api/alerts/<id>/acknowledge/` | POST | Mark alert as acknowledged |

### Step 6.4 — Frontend Alert UI

**File:** All dashboard pages

**Alert Banner (top of dashboard):**
```
┌─────────────────────────────────────────────────────┐
│ ! CRITICAL: Patient Rajesh Kumar — SpO2 dropped     │
│   to 84% (Critical Hypoxia) — 2 minutes ago    [x] │
├─────────────────────────────────────────────────────┤
│ ! WARNING: Patient Priya Sharma — Heart Rate 125    │
│   bpm (Tachycardia) — 5 minutes ago             [x] │
└─────────────────────────────────────────────────────┘
```

- Red banner for critical alerts, orange for warnings
- Acknowledge button ([x]) to dismiss
- Auto-refresh every 30 seconds (polling) or WebSocket for real-time
- Sound notification option for critical alerts (browser Audio API)
- Alert count badge on dashboard header

---

## Phase 7: Sample Dataset & Real-Time Simulation

**Goal:** Enable sample data upload and simulated real-time vital monitoring.

### Step 7.1 — CSV/JSON Dataset Upload

**File:** New endpoint + Inpatients page modification

**Endpoint:** POST `/api/vitals/upload-dataset/`

**Request:** Multipart form with CSV file
```csv
timestamp,heart_rate,oxygen,temperature,systolic_bp,diastolic_bp
2026-03-23T10:00:00,72,98,36.8,118,78
2026-03-23T10:15:00,75,97,36.9,120,80
2026-03-23T10:30:00,88,95,37.2,132,85
```

**Backend:** Parse CSV, validate columns, bulk create VitalReading objects.

**Frontend:** File upload button on Inpatients page or DoctorDashboard:
- "Upload Vital History (CSV)" button
- Preview first 5 rows before confirming
- Progress indicator during upload
- Success: "45 readings uploaded for Patient X"

### Step 7.2 — Real-Time Vital Simulation

**File:** Create `frontend/src/components/VitalMonitor.js`

Simulated real-time vital monitor (for demo purposes):

- Uses `setInterval` (every 2-3 seconds) to generate slightly varying vital values
- Displays as a live-updating dashboard with:
  - Animated ECG waveform (from Phase 5)
  - Live number counters for HR, SpO2, Temp, BP
  - Scrolling trend chart (last 60 seconds)
- Optional: POST each simulated reading to `/api/vitals/record/` to build history

**Visual style:** Dark background with green/cyan text — classic patient monitor aesthetic:
```
┌─────────────────────────────────────────────────────┐
│  ECG ─────────/\────────────/\──────────            │
│              /  \          /  \                      │
│  ────────────    \────────     \──────────           │
│                                                      │
│  HR        SpO2       TEMP        BP                 │
│  72        98%        36.8°C      120/80             │
│  bpm       SpO2       Celsius     mmHg               │
│  [Normal]  [Normal]   [Normal]    [Normal]           │
└─────────────────────────────────────────────────────┘
```

### Step 7.3 — Preloaded Demo Dataset

**File:** Create `Triage/login/fixtures/demo_vitals.json`

A Django fixture with realistic sample data for 3-5 demo patients:
- 24 hours of vital readings (every 15 minutes = 96 readings per patient)
- Include normal, gradually declining, and recovery patterns
- Load with `python manage.py loaddata demo_vitals`

This ensures the demo has rich trend data even without manual entry.

---

## Phase 8: Polish & Demo Readiness

**Goal:** Final UI polish, demo flow preparation, and edge case handling.

### Step 8.1 — Unified Analytics Dashboard Page

**File:** Create new route `/doctor/analytics` with `AnalyticsDashboard.js`

A dedicated analytics page combining:
- Risk distribution pie chart (from Phase 3.3)
- Department load bar chart (from Phase 3.4)
- Hospital-wide vital summary (average HR, SpO2 across all patients)
- Alert history timeline
- Patient count trend over last 7 days

### Step 8.2 — Responsive Design Audit

Ensure all new components (charts, gauges, ECG, comparison view) are mobile-responsive. Recharts components support `ResponsiveContainer` — wrap all charts.

### Step 8.3 — Demo Flow Script

Prepare a scripted demo flow:
1. Nurse logs in → goes to Inpatients
2. Uploads a PDF medical report → system extracts patient + symptoms
3. Enters vitals → system shows color-coded vital analysis
4. Submits → ML predicts risk, department, AND health conditions
5. Doctor logs in → sees dashboard with charts + risk distribution
6. Opens patient → sees:
   - Vital gauges with ranges
   - ECG waveform
   - Vital trend charts
   - Predicted conditions with confidence bars
   - Report comparison (ML predictions vs. PDF report)
   - Active alerts for abnormal vitals
7. Doctor acknowledges alerts, resolves case

### Step 8.4 — Error Handling & Loading States

- Add skeleton loaders for charts while data loads
- Add empty states for charts with no data ("No vital history yet — record first reading")
- Ensure all new API endpoints have proper error responses

---

# 5. Real-World Applicability in Indian Hospitals

## 5.1 Indian Healthcare Context

India's healthcare system faces unique challenges that this system can address:

| Challenge | How Apex Health Addresses It |
|-----------|------------------------------|
| **Doctor-patient ratio** — India has 1 doctor per 834 people (WHO recommends 1:1000, but distribution is uneven) | ML-based triage reduces doctor workload by auto-routing patients to the right department |
| **Nurse shortages** — Nurses handle high patient volumes in government hospitals | Voice input + PDF extraction speeds up data entry significantly |
| **Language diversity** — 22 official languages, patients speak different languages than staff | Whisper multilingual support (17 languages) enables cross-language communication |
| **Overcrowded emergency departments** — Govt hospital EDs see 200-500 patients/day | Risk-based triage prioritization ensures critical patients are seen first |
| **Rural-urban gap** — Primary health centers (PHCs) lack specialist doctors | ML department recommendation helps non-specialist staff make routing decisions |

## 5.2 Alignment with Indian Healthcare Standards

### National Medical Commission (NMC) Guidelines
- **Triage protocol:** The system's 3-tier risk classification (High/Moderate/Low) aligns with the Indian Triage Category system used in AIIMS and large government hospitals
- **Vital parameters:** HR, SpO2, Temperature, BP are the standard "4 vital signs" monitored in Indian hospitals per MCI (now NMC) guidelines
- **Emergency classification:** The Emergency/Non-Emergency separation mirrors the MoHFW Emergency Care guidelines

### Ayushman Bharat Digital Mission (ABDM)
- The system could be extended to generate ABDM-compatible health records
- Patient ID system could integrate with ABHA (Ayushman Bharat Health Account) IDs
- Department classification maps to ABDM's specialty coding system

### Indian Hospital Workflow Reality

**What the system gets right for Indian hospitals:**
1. **Role-based access (Nurse/Doctor)** — Matches the actual hierarchy in Indian hospitals where nurses do initial assessment and doctors review
2. **Employee ID login** — Indian hospitals use employee codes, not personal emails
3. **Department-based routing** — All Indian hospitals above district level have departmental organization matching our 10 departments
4. **Paper-to-digital (PDF upload)** — Many Indian hospitals still maintain paper records; the PDF extraction feature bridges this gap
5. **Multilingual voice input** — A nurse in a Tamil Nadu government hospital can speak in Tamil and the system translates to English for the doctor who might be from another state

**Where the system needs adaptation for real deployment:**

| Area | Current State | Real-World Need |
|------|--------------|-----------------|
| **OPD number** | Not tracked | Indian hospitals assign OPD/IPD numbers — needs an OPD registration number field |
| **Bed management** | Not implemented | Indian hospitals track bed occupancy per ward — useful but not required for hackathon |
| **Referral chain** | Single doctor assignment | Government hospitals often have referral chains (PHC → CHC → District Hospital → Medical College) |
| **Insurance/Ayushman** | Not implemented | Real deployment would need Ayushman Bharat scheme integration for billing |
| **Prescription** | Not implemented | Doctors need to generate prescriptions after diagnosis — could be a future module |

## 5.3 Department Relevance to Indian Hospitals

All 10 departments in the system exist in every Indian Medical College Hospital and most district hospitals:

| Department | Indian Hospital Equivalent | Common Cases in India |
|-----------|---------------------------|----------------------|
| Emergency | Casualty / Emergency Ward | Trauma (RTA), poisoning, acute MI |
| General_Medicine | General Medicine OPD/Ward | Fever, infections, diabetes management |
| Cardiology | Cardiology OPD/ICCU | Hypertension, MI, heart failure |
| Neurology | Neurology OPD | Stroke, epilepsy, headaches |
| Pulmonology | Chest Medicine / Pulmonology | TB, asthma, COPD (very high in India) |
| Gastroenterology | Gastro OPD | Hepatitis, liver disease, GI bleeding |
| Orthopedics | Orthopedics OPD | Road traffic accidents (India has highest globally), fractures |
| Pediatrics | Pediatrics OPD/NICU | Respiratory infections, diarrheal diseases |
| Nephrology | Nephrology / Dialysis Unit | CKD (high prevalence in South India) |
| Endocrinology | Endocrinology OPD | Diabetes (India is the "diabetes capital" — 101M diabetics) |

## 5.4 Disease Prediction Relevance to Indian Burden of Disease

The conditions we're predicting (Phase 2) are specifically chosen to reflect India's disease burden:

**Top causes of death in India (ICMR 2023):**
1. Ischemic heart disease → Our system predicts: Acute Coronary Syndrome, MI, Heart Failure
2. COPD → Our system predicts: COPD Exacerbation, Asthma Attack
3. Stroke → Our system predicts: Stroke/TIA
4. Diabetes complications → Our system predicts: DKA, Hypoglycemia
5. Lower respiratory infections → Our system predicts: Pneumonia
6. Tuberculosis → Could be added to Pulmonology predictions
7. Diarrheal diseases → Our system predicts: Gastroenteritis, Dehydration
8. Road injuries → Our system predicts: Acute Trauma, Fracture

**India-specific conditions worth adding:**
- **Dengue Fever** — Endemic in most of India, major monsoon-season burden
- **Malaria** — Still prevalent in tribal/rural areas
- **Typhoid** — Common in areas with poor sanitation
- **Leptospirosis** — Post-flood outbreaks (Kerala, Mumbai)
- **Snakebite** — India has 58,000 snakebite deaths/year (highest globally)

## 5.5 Practical Deployment Considerations

### Government Hospital Deployment (PHC/CHC/District)
- **Hardware:** System runs on any computer with a browser — no specialized hardware needed
- **Internet:** Could work on local network (LAN) without internet once models are loaded
- **Training:** Nurse interface is simple enough for minimal training (voice input helps)
- **Language:** Whisper's multilingual support covers all major Indian languages

### Private Hospital Deployment
- **Integration:** Would need HL7/FHIR integration for existing HMS (Hospital Management Systems)
- **Compliance:** Needs DPDP Act 2023 (India's data protection law) compliance for patient data
- **Scalability:** SQLite would need to be replaced with PostgreSQL for multi-user production use

### Telemedicine Integration (eSanjeevani)
- The system's architecture (React + Django API) could be embedded in telemedicine platforms
- The vital analysis + ML prediction could assist remote doctors in making triage decisions
- Aligns with GoI's push for telemedicine in rural areas post-COVID

## 5.6 Verdict: Real-World Viability

**Can this system be used in a real Indian hospital?**

| Aspect | Assessment |
|--------|-----------|
| **Core workflow** | YES — the nurse→triage→doctor pipeline matches real hospital workflows |
| **Vital parameters** | YES — HR, SpO2, Temp, BP are standard. ECG addition (Phase 5) strengthens this |
| **ML predictions** | PARTIALLY — risk triage is useful; condition prediction needs clinical validation before real use |
| **Language support** | EXCELLENT — 17 languages covers virtually all Indian patients |
| **Voice input** | HIGHLY PRACTICAL — reduces data entry burden on overworked nurses |
| **PDF extraction** | PRACTICAL — bridges paper-to-digital gap common in Indian hospitals |
| **Data visualization** | AFTER PHASE 3 — vital trend charts and gauges are standard in ICU/HDU settings |
| **Alert system** | AFTER PHASE 6 — threshold alerts mirror existing bedside monitor alert systems |
| **Regulatory readiness** | NO — needs DPDP Act compliance, ABDM integration, audit logging |
| **Production readiness** | NO — needs PostgreSQL, HTTPS, proper auth tokens, load testing, data backup |

**Bottom line:** The system is an excellent **prototype** that demonstrates a clinically relevant workflow for Indian hospitals. With Phases 1-6 implemented, it would be a strong hackathon submission that judges can see working in a real hospital context. For actual deployment, it would need security hardening, regulatory compliance, and clinical validation — but the core architecture and workflow are sound and relevant.

---

# 6. Technical Architecture Summary

## 6.1 Current Architecture

```
┌──────────────┐     fetch + cookies      ┌──────────────────┐
│  React SPA   │ <──────────────────────> │  Django REST API  │
│  (port 3000) │     JSON + FormData      │  (port 8000)      │
│              │                          │                    │
│  5 pages     │                          │  16 endpoints      │
│  No charts   │                          │  2 ML models       │
│  Body SVG    │                          │  Whisper + SBERT   │
│              │                          │  SQLite DB         │
└──────────────┘                          └──────────────────┘
```

## 6.2 Target Architecture (After All Phases)

```
┌───────────────────────┐    fetch + cookies    ┌──────────────────────────┐
│  React SPA            │ <───────────────────> │  Django REST API          │
│  (port 3000)          │    JSON + FormData    │  (port 8000)              │
│                       │                       │                           │
│  7 pages              │                       │  24+ endpoints            │
│  + Analytics Dashboard│                       │  3 ML models              │
│                       │                       │    - Risk prediction      │
│  Components:          │                       │    - Department class.    │
│  - VitalGauge         │                       │    - Condition prediction │
│  - VitalTrendChart    │                       │  + Whisper + SBERT        │
│  - ECGWaveform        │                       │  + ECG analysis           │
│  - RiskDistribution   │                       │  + Vital analysis         │
│  - ConditionChart     │                       │  + Alert engine           │
│  - PredictionCompare  │                       │                           │
│  - VitalMonitor       │                       │  Models:                  │
│  - AlertBanner        │                       │  - StaffProfile           │
│                       │                       │  - Patient                │
│  Libraries:           │                       │  - TriageRequest          │
│  - recharts           │                       │  - EmergencyRequest       │
│                       │                       │  - VitalReading (NEW)     │
│                       │                       │  - VitalAlert (NEW)       │
│                       │                       │                           │
│                       │                       │  SQLite DB                │
└───────────────────────┘                       └──────────────────────────┘
```

## 6.3 New Files to Create (All Phases)

### Backend
| File | Phase | Purpose |
|------|-------|---------|
| `Triage/login/vital_analysis.py` | 1 | Vital range classification utility |
| `Triage/login/D/condition_model.py` | 2 | Health condition prediction (ML friend) |
| `Triage/login/D/condition_model.pkl` | 2 | Trained condition model (ML friend) |
| `Triage/login/D/condition_features.pkl` | 2 | Feature list for condition model (ML friend) |
| `Triage/login/ecg_analysis.py` | 5 | ECG feature extraction |
| `Triage/login/alert_config.py` | 6 | Alert threshold definitions |
| `Triage/login/fixtures/demo_vitals.json` | 7 | Demo sample data |

### Frontend
| File | Phase | Purpose |
|------|-------|---------|
| `frontend/src/components/VitalGauge.js` | 3 | Radial gauge for each vital |
| `frontend/src/components/VitalTrendChart.js` | 3 | Line chart for vital history |
| `frontend/src/components/RiskDistributionChart.js` | 3 | Donut chart for risk levels |
| `frontend/src/components/DepartmentChart.js` | 3 | Bar chart for department load |
| `frontend/src/components/ConditionChart.js` | 3 | Confidence bar chart for conditions |
| `frontend/src/components/PredictionComparison.js` | 4 | Side-by-side ML vs report view |
| `frontend/src/components/ECGWaveform.js` | 5 | Animated ECG display |
| `frontend/src/components/AlertBanner.js` | 6 | Dashboard alert notifications |
| `frontend/src/components/VitalMonitor.js` | 7 | Real-time vital simulation |
| `frontend/src/pages/AnalyticsDashboard.js` | 8 | Unified analytics page |

### Model Changes (Migrations Required)
| Model | Field | Phase |
|-------|-------|-------|
| NEW: `VitalReading` | patient, recorded_by, heart_rate, oxygen, temperature, systolic_bp, diastolic_bp, ecg_data, timestamp | 1 |
| `TriageRequest` | `predicted_conditions` (JSONField) | 2 |
| `TriageRequest` | `report_conditions`, `report_vitals`, `report_raw_text` | 4 |
| NEW: `VitalAlert` | patient, vital_name, value, severity, message, acknowledged, created_at | 6 |

## 6.4 NPM Dependencies to Add

```bash
npm install recharts
# That's it — recharts covers all charting needs
```

---

*Document generated: 2026-03-23*
*Project: Apex Health — AI-Based Vital Analysis & Health Prediction System*
*Track: VIT Internship Special Track (Track 5)*
