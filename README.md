# Apex Health - Healthcare Triage Management System

A full-stack healthcare triage management system with ML-powered risk prediction, real-time vital monitoring, voice input, PDF analysis, ECG capture, and clinical decision support.

**Stack:** React 19 frontend + Django 6 REST API + SQLite + scikit-learn + OpenAI Whisper + SentenceTransformers

---

## Features at a Glance

### Authentication and Role-Based Access
- Session-based login via Employee ID + password
- Two roles: **Nurses** and **Doctors** (Django groups)
- Role-based routing so nurses and doctors see different dashboards
- CSRF protection on mutation endpoints

### Nurse Workflow

**Dashboard (`/nurse`)**
- View all triage and emergency requests created by the logged-in nurse
- Color-coded vital status indicators (Normal / Warning / Critical)
- Department load bar chart for hospital-wide patient distribution
- Risk badge per patient (High / Moderate / Low)

**Emergency Cases (`/nurse/emergency`)**
- Search existing patients or register new ones on the spot
- Voice-powered symptom input with Whisper transcription and translation
- AI-powered department suggestion using SentenceTransformer embeddings
- Critical keyword override for severe cases
- Auto-assign the least-loaded doctor in the suggested department
- Optional nurse override for department and doctor before confirmation

**Inpatient Triage (`/nurse/inpatients`)**
- **PDF Upload and Analysis** to extract patient name, symptoms, conditions, and vitals
- **Voice Auto-fill** to transcribe audio and tick matching symptom checkboxes
- **Manual Symptom Notes** to map free-text complaints to the symptom checklist
- **Triage Form** with 4 vitals, 29 symptoms, and patient medical history
- **ECG Input** with three modes:
  - Skip ECG
  - Pattern Preview
  - Live Device via local WebSocket simulator
- **Assignment Flow**:
  - Analyze vitals and symptoms
  - Generate risk, department, and predicted conditions
  - Auto-assign the least-loaded doctor in the predicted department
  - Allow nurse override to any doctor in the hospital before final create
- On create, the system persists ECG payloads with the vital record and assigns the final selected doctor

### Doctor Workflow

**Dashboard (`/doctor`)**
- **List View**
  - All assigned triage and emergency cases
  - Alert banner with unacknowledged vital alerts
  - Risk distribution donut chart
  - Filter tabs: All / Triage / Emergency
- **Detail View**
  - Patient demographics and medical history
  - **Vital Gauges** for HR, SpO2, Temp, and BP
  - **Human Body SVG** with symptom markers by region
  - **Active Symptoms** grouped by severity
  - **Predicted Conditions** confidence chart
  - **Vital Trend Chart** using live WebSocket vitals when the monitor simulator is running, with saved-history fallback
  - **ECG Monitor** using live WebSocket ECG when the monitor simulator is running, with saved-history fallback
  - **ECG History Summary** with recent ECG capture timestamps
  - **Prediction vs Report Comparison** for uploaded PDFs
- **Actions**
  - Resolve / discharge triage case
  - Convert emergency to inpatient triage
  - Edit patient medical history

### ML and AI Pipeline

| Model | Type | Input | Output |
|-------|------|-------|--------|
| **Risk Prediction** | Random Forest (`triage_model.pkl`) | Vitals + symptoms + history | High / Moderate / Low + confidence + top factors |
| **Department Classification** | Random Forest (`department_model.pkl`) | Vitals + symptoms + risk | 1 of 10 departments + confidence % |
| **Condition Prediction** | Rule-based (39 rules, 9 departments) | Vitals + symptoms + risk + department + ECG features | Top conditions with confidence scores |
| **Symptom Transcription** | OpenAI Whisper (`medium` model) | Audio file | English text |
| **Department Suggestion** | SentenceTransformer embeddings | Free-text symptoms | Department + similarity score |
| **PDF Analysis** | Regex + keyword matching | PDF file | Patient name, symptoms, conditions, vitals |

**Condition Coverage (39 rules across 9 departments):**
- Cardiology: Hypertensive Crisis, Acute Coronary Syndrome, Heart Failure, Arrhythmia
- Neurology: Stroke/TIA, Seizure Disorder, Migraine, Meningitis
- Pulmonology: Asthma/COPD Exacerbation, Pneumonia, Pulmonary Embolism
- Emergency: Acute Trauma, Hemorrhagic Shock, Anaphylaxis
- Gastroenterology: Gastroenteritis, Appendicitis, GI Bleeding, Hepatitis
- Endocrinology: DKA, Hypoglycemia, Thyroid Storm
- Nephrology: AKI, CKD Exacerbation
- Orthopedics: Musculoskeletal Injury, Spinal Injury
- General Medicine: Dengue, Typhoid, Viral URI, Dehydration, Anxiety
- Pediatrics: Respiratory Infection, Gastroenteritis (age < 18)

### ECG Support

- **6 Simulated ECG Patterns:** Normal Sinus Rhythm, Sinus Tachycardia, Sinus Bradycardia, Atrial Fibrillation, ST Elevation, Ventricular Tachycardia
- **Canvas-based animated waveform** with ECG grid styling
- **Live Device Mode** through `ws://localhost:8765`
- **Local simulator** from `ecg_device_simulator.py` that streams random ECG packets
- **Doctor live monitor mode** through `ws://localhost:8766`
- **Combined simulator** from `patient_monitor_simulator.py` that streams live vitals and ECG together
- **Feature extraction** for heart rate, QRS duration, PR interval, QT interval, ST deviation, and rhythm classification
- **Anomaly detection** for wide QRS, prolonged PR, prolonged QT, and ST elevation
- **Persistence** of submitted ECG payloads in `VitalReading.ecg_data`
- **Doctor playback** from saved ECG history when available

### Alert System

- Threshold-based alerts triggered on vital recording
- `VitalAlert` model stores each violation with severity and message
- Alert banner on Doctor Dashboard
- Auto-refresh every 30 seconds
- Acknowledge action for active alerts

### Data Visualization

| Chart | Location | Description |
|-------|----------|-------------|
| Vital Gauges | Doctor detail view | 4 semicircular gauges with status colors |
| Vital Trend Chart | Doctor detail view | Historical line chart with reference bands |
| Risk Distribution | Doctor list view | Donut chart for High / Moderate / Low |
| Department Load | Nurse dashboard | Horizontal stacked bars for triage and emergency |
| Condition Confidence | Doctor detail view | Horizontal confidence bars |
| ECG Waveform | Doctor detail + Nurse triage form | Animated waveform with labels and source context |

### Prediction vs Report Comparison

- Upload a patient's medical report PDF from the doctor detail view
- Extract report conditions and vitals
- Compare ML predictions with report findings
- Show condition overlap, ML-only conditions, report-only conditions, agreement score, and vital deviation

---

## API Endpoints (23 total)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/login/` | Session login by employee ID |
| POST | `/api/logout/` | Logout |
| GET | `/api/user-role/` | Get current user's role + name |
| GET | `/api/nurse-dashboard/` | Nurse triage + emergency requests |
| GET | `/api/doctor-dashboard/` | Doctor assigned cases |
| GET | `/api/patient/search/?q=` | Search patients by name |
| POST | `/api/patient/create/` | Register new patient |
| PATCH | `/api/patient/<id>/history/` | Update patient medical history |
| GET | `/api/doctors/?department=` | List doctors, optionally filtered by department |
| POST | `/api/emergency/confirm/` | Create emergency case |
| POST | `/api/whisper/` | Audio transcription + translation |
| POST | `/api/triage/` | Text symptom to department suggestion |
| POST | `/api/triage-request/preview/` | Analyze inpatient vitals/symptoms and return risk, department, conditions, and suggested doctor |
| POST | `/api/triage-request/create/` | Create or update triage request |
| DELETE | `/api/triage-request/<id>/resolve/` | Resolve/discharge triage |
| POST | `/api/emergency/<id>/convert/` | Convert emergency to triage |
| POST | `/api/inpatient-analyze/` | PDF extraction + symptom/vital matching |
| POST | `/api/vitals/record/` | Record vital reading |
| GET | `/api/vitals/<id>/history/` | Vital history for patient |
| GET | `/api/vitals/<id>/latest/` | Latest vital with analysis |
| POST | `/api/predictions/compare/` | ML vs report comparison |
| GET | `/api/alerts/active/` | Unacknowledged alerts |
| POST | `/api/alerts/<id>/acknowledge/` | Acknowledge alert |

---

## Data Models (6)

| Model | Key Fields |
|-------|-----------|
| **StaffProfile** | employee_id, department, language |
| **Patient** | demographics, 10 medical history booleans, allergies, past_surgeries |
| **TriageRequest** | patient, vitals, 29 symptom booleans, predicted_risk, recommended_department, predicted_conditions, assigned_doctor |
| **EmergencyRequest** | patient, nurse, doctor, department |
| **VitalReading** | patient, heart_rate, oxygen, temperature, systolic_bp, ecg_data, timestamp |
| **VitalAlert** | patient, vital_name, value, severity, message, acknowledged |

---

## Quick Start

### Backend
```bash
cd Triage
pip install django djangorestframework django-cors-headers python-dotenv anthropic whisper sentence-transformers scikit-learn pdfplumber
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver  # port 8000
```

### Frontend
```bash
cd frontend
npm install
npm start  # port 3000
```

### Optional ECG Simulator
```bash
python ecg_device_simulator.py  # WebSocket ECG simulator on ws://localhost:8765
```

### Optional Doctor Live Monitor Simulator
```bash
python patient_monitor_simulator.py  # Live vitals + ECG on ws://localhost:8766
```

### Environment
Create `.env` in the project root:
```env
ANTHROPIC_API_KEY=your_key_here
```

---

## Architecture

```text
frontend/ (React 19 SPA, port 3000)
  src/
    pages/        Login, NurseDashboard, EmergencyCases, Inpatients, DoctorDashboard
    components/   VitalGauge, VitalTrendChart, RiskDistributionChart, DepartmentChart,
                  ConditionChart, PredictionComparison, ECGWaveform, ECGDeviceConnect,
                  AlertBanner, DnaAnimation, NurseBottomNav

Triage/ (Django 6, port 8000)
  login/
    models.py          6 models
    views.py           23 API endpoints
    urls.py            URL routing
    vital_analysis.py  Vital range analysis
    alert_config.py    Alert thresholds
    ecg_analysis.py    ECG feature extraction
    D/                 ML models (risk, department, condition)

ecg_device_simulator.py
  Local WebSocket ECG simulator

patient_monitor_simulator.py
  Local live monitor simulator for doctor detail view
```

**Data Flow:** React -> fetch with credentials -> Django REST Framework -> SQLite

**Auth:** Django sessions, group-based roles (Nurses/Doctors), CSRF tokens from cookies

**Departments:** Emergency, General Medicine, Cardiology, Neurology, Pulmonology, Gastroenterology, Orthopedics, Pediatrics, Nephrology, Endocrinology
