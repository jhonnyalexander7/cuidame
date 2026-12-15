import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { buildDailyDoseSchedule } from '../services/scheduleService.js';
import { getDaysUntil } from '../services/refillCalculator.js';
import { evaluateVitalStatus } from '../services/vitalsService.js';

async function verifyPatientAccess(store, req, res, patientId) {
  const allowed = await store.hasPatientAccess(req.user.id, patientId);
  if (!allowed) {
    res.status(403).json({ error: 'Sin autorización para consultar este paciente' });
    return false;
  }
  return true;
}

export function createPatientRoutes(store) {
  const router = Router();
  router.use(requireAuth);

  // Vista consolidada del día (permite cache offline-first en un solo request)
  router.get('/patients/:patientId/today', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;

      const dateIso = String(req.query.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
      const [
        patient,
        medications,
        doseLogs,
        refills,
        refillRequests,
        appointments,
        healthProfile,
        rawVitals,
      ] = await Promise.all([
        store.findUserById(patientId),
        store.getMedications(patientId),
        store.getDoseLogsForDate(patientId, dateIso),
        store.getPatientRefills(patientId),
        store.getPatientRefillRequests(patientId),
        store.getAppointments(patientId),
        store.getHealthProfile(patientId),
        store.getHealthVitals(patientId, 10),
      ]);

      const schedule = buildDailyDoseSchedule({ medications, doseLogs, dateIso });
      const enrichedRefills = refills.map((r) => ({
        ...r,
        daysRemaining: getDaysUntil(r.estimated_refill_date),
      }));
      const vitals = rawVitals.map((v) => ({
        ...v,
        evaluation: evaluateVitalStatus(v),
      }));

      return res.json({
        date: dateIso,
        patient: patient
          ? { id: patient.id, fullName: patient.full_name, pairingCode: patient.pairing_code }
          : null,
        schedule,
        medications,
        refills: enrichedRefills,
        refillRequests,
        appointments,
        healthProfile,
        vitals,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/patients/:patientId/medications', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;
      const medications = await store.getMedications(patientId);
      return res.json({ medications });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/patients/:patientId/medications', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;

      const { name, dosageLabel, unitsPerDose = 1, scheduleTimes, friendlyIndication } = req.body;
      if (!name || !dosageLabel || !Array.isArray(scheduleTimes) || scheduleTimes.length === 0) {
        return res.status(400).json({
          error: 'Nombre, dosis y al menos un horario son obligatorios',
        });
      }

      const medication = await store.createMedication({
        patientId,
        registeredBy: req.user.id,
        name: String(name).trim(),
        dosageLabel: String(dosageLabel).trim(),
        unitsPerDose: Number(unitsPerDose),
        dosesPerDay: scheduleTimes.length,
        scheduleTimes,
        friendlyIndication,
      });

      return res.status(201).json({ medication });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/patients/:patientId/doses/confirm', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;

      const { medicationId, scheduledAt, action = 'taken', snoozeMinutes = 15 } = req.body;
      if (!medicationId || !scheduledAt || !['taken', 'snoozed'].includes(action)) {
        return res.status(400).json({ error: 'Datos de confirmación de toma inválidos' });
      }

      const snoozedUntil =
        action === 'snoozed'
          ? new Date(Date.now() + Number(snoozeMinutes) * 60000).toISOString()
          : null;

      const log = await store.upsertDoseLog({
        medicationId,
        patientId,
        scheduledAt,
        status: action,
        snoozedUntil,
      });

      return res.json({ doseLog: log });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/patients/:patientId/appointments', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;
      const appointments = await store.getAppointments(patientId);
      return res.json({ appointments });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/patients/:patientId/appointments', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;

      const { title, doctorName, location, appointmentAt, notes } = req.body;
      if (!title || !appointmentAt) {
        return res.status(400).json({ error: 'Título y fecha de la cita son obligatorios' });
      }

      const appointment = await store.createAppointment({
        patientId,
        createdBy: req.user.id,
        title: String(title).trim(),
        doctorName,
        location,
        appointmentAt,
        notes,
      });

      return res.status(201).json({ appointment });
    } catch (err) {
      return next(err);
    }
  });

  // Solicitar resurtido desde Paciente o Cuidador hacia la farmacia aliada (estilo MyChart)
  router.post('/patients/:patientId/refill-requests', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;

      const { medicationId, notes } = req.body;
      if (!medicationId) {
        return res.status(400).json({ error: 'medicationId es obligatorio' });
      }

      const medication = await store.getMedicationById(medicationId);
      if (!medication || medication.patient_id !== patientId) {
        return res.status(404).json({ error: 'Medicamento no encontrado para este paciente' });
      }

      const pharmacyId = await store.getPatientLinkedPharmacyId(patientId);
      if (!pharmacyId) {
        return res.status(400).json({
          error: 'Este paciente aún no tiene una farmacia aliada vinculada',
        });
      }

      const existing = await store.findOpenRefillRequest(patientId, medicationId);
      if (existing) {
        return res.status(409).json({
          error: 'Ya existe una solicitud activa para este medicamento',
          refillRequest: existing,
        });
      }

      const refillRequest = await store.createRefillRequest({
        patientId,
        medicationId,
        pharmacyId,
        requestedBy: req.user.id,
        notes,
      });

      return res.status(201).json({ refillRequest });
    } catch (err) {
      return next(err);
    }
  });

  // Ficha médica básica (alergias, condiciones, contacto de emergencia)
  router.put('/patients/:patientId/health-profile', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;
      if (req.user.role === 'pharmacy') {
        return res.status(403).json({ error: 'Solo el paciente o cuidador pueden editar la ficha' });
      }

      const {
        bloodType,
        allergies,
        conditions,
        emergencyContactName,
        emergencyContactPhone,
        primaryDoctor,
      } = req.body;

      const healthProfile = await store.upsertHealthProfile(patientId, {
        bloodType,
        allergies,
        conditions,
        emergencyContactName,
        emergencyContactPhone,
        primaryDoctor,
      });

      return res.json({ healthProfile });
    } catch (err) {
      return next(err);
    }
  });

  // Registro de presión arterial y glucosa (Track My Health)
  router.post('/patients/:patientId/vitals', async (req, res, next) => {
    try {
      const { patientId } = req.params;
      if (!(await verifyPatientAccess(store, req, res, patientId))) return;

      const { vitalType, systolic, diastolic, glucoseMgDl, contextLabel, notes } = req.body;
      if (!['blood_pressure', 'glucose'].includes(vitalType)) {
        return res.status(400).json({ error: 'Tipo de medición inválido' });
      }

      if (vitalType === 'blood_pressure') {
        const sys = Number(systolic);
        const dia = Number(diastolic);
        if (!Number.isFinite(sys) || !Number.isFinite(dia) || sys < 40 || dia < 30) {
          return res.status(400).json({ error: 'Valores de presión sistólica y diastólica inválidos' });
        }
      } else {
        const glu = Number(glucoseMgDl);
        if (!Number.isFinite(glu) || glu <= 0) {
          return res.status(400).json({ error: 'Valor de glucosa inválido' });
        }
      }

      const vital = await store.createHealthVital({
        patientId,
        recordedBy: req.user.id,
        vitalType,
        systolic: vitalType === 'blood_pressure' ? Number(systolic) : null,
        diastolic: vitalType === 'blood_pressure' ? Number(diastolic) : null,
        glucoseMgDl: vitalType === 'glucose' ? Number(glucoseMgDl) : null,
        contextLabel,
        notes,
      });

      return res.status(201).json({
        vital: {
          ...vital,
          evaluation: evaluateVitalStatus(vital),
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
