from django.urls import path
from . import views

urlpatterns = [

    # 🔹 Session APIs
    path('api/login/', views.login_api),
    path('api/logout/', views.logout_api),
    path('api/user-role/', views.user_role),

    # 🔹 Dashboard APIs
    path('api/nurse-dashboard/', views.nurse_dashboard_api),
    path('api/doctor-dashboard/', views.doctor_dashboard_api),

    # 🔹 Patient APIs
    path('api/inpatient-analyze/', views.inpatient_analyze),
    path('api/patient/search/', views.patient_search),
    path('api/patient/create/', views.patient_create),

    # 🔹 Emergency APIs
    path('api/doctors/', views.doctors_by_department),
    path('api/emergency/confirm/', views.emergency_confirm),
    path('api/simulators/<str:simulator_name>/start/', views.simulator_start),
    path('api/simulators/<str:simulator_name>/stop/', views.simulator_stop),

    # 🔹 Triage ML API
    path('api/whisper/', views.whisper_transcribe),
    path('api/triage/', views.triage_api),

    # 🔹 Triage Request CRUD
    path('api/triage-request/preview/', views.triage_request_preview),
    path('api/triage-request/create/', views.triage_request_create),

    # 🔹 Doctor Action APIs
    path('api/triage-request/<int:triage_id>/resolve/', views.resolve_triage_request),
    path('api/emergency/<int:emergency_id>/convert/', views.convert_emergency_to_triage),
    path('api/patient/<int:patient_id>/history/', views.update_patient_history),

    # 🔹 Vital Reading APIs
    path('api/vitals/record/', views.record_vital),
    path('api/vitals/<int:patient_id>/history/', views.vital_history),
    path('api/vitals/<int:patient_id>/latest/', views.vital_latest),

    # 🔹 Prediction vs Report Comparison
    path('api/predictions/compare/', views.prediction_compare),

    # 🔹 Alert APIs
    path('api/alerts/active/', views.active_alerts),
    path('api/alerts/<int:alert_id>/acknowledge/', views.acknowledge_alert),

    # 🔹 CSV Vital Analysis
    path('api/vitals/csv-analyze/', views.csv_vital_analysis),
]
