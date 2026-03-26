from django.db import migrations, models
import django.db.models.deletion


def backfill_request_links(apps, schema_editor):
    Patient = apps.get_model("login", "Patient")
    TriageRequest = apps.get_model("login", "TriageRequest")
    EmergencyRequest = apps.get_model("login", "EmergencyRequest")
    VitalReading = apps.get_model("login", "VitalReading")

    for patient in Patient.objects.all().iterator():
        triage = TriageRequest.objects.filter(patient=patient).first()
        emergency = None if triage else EmergencyRequest.objects.filter(patient=patient).first()

        readings = VitalReading.objects.filter(
            patient=patient,
            triage_request__isnull=True,
            emergency_request__isnull=True,
        )

        if triage:
            readings.update(triage_request=triage)
        elif emergency:
            readings.update(emergency_request=emergency)


class Migration(migrations.Migration):

    dependencies = [
        ("login", "0005_vitalalert"),
    ]

    operations = [
        migrations.AddField(
            model_name="vitalreading",
            name="emergency_request",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="vital_readings",
                to="login.emergencyrequest",
            ),
        ),
        migrations.AddField(
            model_name="vitalreading",
            name="triage_request",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="vital_readings",
                to="login.triagerequest",
            ),
        ),
        migrations.RunPython(backfill_request_links, migrations.RunPython.noop),
    ]
