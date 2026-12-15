import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  buildWhatsAppReadyUrl,
  buildWhatsAppReminderUrl,
  calculateEstimatedRefill,
  getDaysUntil,
} from '../services/refillCalculator.js';

export function createPharmacyRoutes(store) {
  const router = Router();
  router.use(requireAuth, requireRole('pharmacy'));

  router.get('/pharmacy/catalog', async (req, res, next) => {
    try {
      const catalog = await store.getCatalog(req.user.id);
      return res.json({ catalog });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/pharmacy/catalog', async (req, res, next) => {
    try {
      const { name, defaultDosage, friendlyIndication } = req.body;
      if (!name || !defaultDosage || !friendlyIndication) {
        return res.status(400).json({ error: 'Todos los campos del catálogo son obligatorios' });
      }
      const item = await store.addCatalogItem({
        pharmacyId: req.user.id,
        name: String(name).trim(),
        defaultDosage: String(defaultDosage).trim(),
        friendlyIndication: String(friendlyIndication).trim(),
      });
      return res.status(201).json({ item });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/pharmacy/refills', async (req, res, next) => {
    try {
      const { patientId, medicationId, quantityDispensed, dispensedAt, notes } = req.body;
      if (!patientId || !medicationId || !quantityDispensed) {
        return res.status(400).json({ error: 'Paciente, medicamento y cantidad son obligatorios' });
      }

      const hasAccess = await store.hasPatientAccess(req.user.id, patientId);
      if (!hasAccess) {
        return res.status(403).json({ error: 'El paciente no está vinculado con esta farmacia' });
      }

      const medication = await store.getMedicationById(medicationId);
      if (!medication || medication.patient_id !== patientId) {
        return res.status(404).json({ error: 'Medicamento no encontrado para este paciente' });
      }

      const calc = calculateEstimatedRefill({
        quantityDispensed: Number(quantityDispensed),
        unitsPerDose: Number(medication.units_per_dose || 1),
        dosesPerDay: Number(medication.doses_per_day || 1),
        dispensedAt,
      });

      const refill = await store.createRefill({
        patientId,
        medicationId,
        pharmacyId: req.user.id,
        quantityDispensed: Number(quantityDispensed),
        dispensedAt: calc.dispensedAt,
        estimatedDays: calc.estimatedDays,
        estimatedRefillDate: calc.estimatedRefillDate,
        notes,
      });

      return res.status(201).json({ refill });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/pharmacy/refills/upcoming', async (req, res, next) => {
    try {
      const days = Number(req.query.days || 14);
      const upcoming = await store.getPharmacyUpcomingRefills(req.user.id, days);

      const enriched = upcoming.map((item) => ({
        ...item,
        daysRemaining: getDaysUntil(item.estimated_refill_date),
        whatsappUrl: buildWhatsAppReminderUrl({
          phone: item.patient_phone,
          patientName: item.patient_name,
          medicationName: item.medication_name,
          estimatedRefillDate: item.estimated_refill_date,
          pharmacyName: item.pharmacy_name,
        }),
      }));

      return res.json({ refills: enriched });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/pharmacy/refill-requests', async (req, res, next) => {
    try {
      const requests = await store.getPharmacyRefillRequests(req.user.id);
      const enriched = requests.map((item) => ({
        ...item,
        whatsappReadyUrl: buildWhatsAppReadyUrl({
          phone: item.patient_phone,
          patientName: item.patient_name,
          medicationName: item.medication_name,
          pharmacyName: item.pharmacy_name,
        }),
      }));
      return res.json({ requests: enriched });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/pharmacy/refill-requests/:requestId', async (req, res, next) => {
    try {
      const { requestId } = req.params;
      const { status } = req.body;
      if (!['ready', 'completed', 'cancelled'].includes(status)) {
        return res.status(400).json({ error: 'Estado de solicitud inválido' });
      }
      const updated = await store.updateRefillRequestStatus({
        requestId,
        pharmacyId: req.user.id,
        status,
      });
      if (!updated) {
        return res.status(404).json({ error: 'Solicitud no encontrada' });
      }
      return res.json({ refillRequest: updated });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
