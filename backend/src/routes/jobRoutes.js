import { Router } from 'express';
import { config } from '../config.js';
import { getDaysUntil } from '../services/refillCalculator.js';
import { buildDailyDoseSchedule } from '../services/scheduleService.js';

async function sendFcmNotification({ token, title, body, data }) {
  if (!config.fcmServerKey || !token) {
    return { dispatched: false, reason: 'fcm_not_configured' };
  }
  const response = await fetch('https://fcm.googleapis.com/fcm/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `key=${config.fcmServerKey}`,
    },
    body: JSON.stringify({
      to: token,
      notification: { title, body },
      data,
    }),
  });
  return { dispatched: response.ok, status: response.status };
}

export function createJobRoutes(store) {
  const router = Router();

  // Endpoint diseñado para ser invocado por GitHub Actions / cron externo (evita sleeping de Render)
  router.post('/jobs/daily-checks', async (req, res, next) => {
    try {
      const secret = req.headers['x-cron-secret'];
      if (secret !== config.cronSecret) {
        return res.status(401).json({ error: 'Cron secret inválido' });
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const pendingRefills = await store.getPendingRefillAlerts(5);
      const refillAlerts = [];

      for (const refill of pendingRefills) {
        const daysLeft = getDaysUntil(refill.estimated_refill_date);
        const isTwoDayWindow = daysLeft <= 2 && !refill.reminder_2d_sent_at;
        const isFiveDayWindow = daysLeft <= 5 && daysLeft > 2 && !refill.reminder_5d_sent_at;

        if (!isTwoDayWindow && !isFiveDayWindow) continue;

        const alertType = isTwoDayWindow ? '2d' : '5d';
        const title = `Resurtido próximo: ${refill.medication_name}`;
        const body =
          daysLeft === 0
            ? `Hoy toca resurtir ${refill.medication_name}.`
            : `Faltan ${daysLeft} días para resurtir ${refill.medication_name}.`;

        await sendFcmNotification({
          token: refill.fcm_token,
          title,
          body,
          data: { type: 'refill', refillId: refill.id },
        });

        await store.markRefillReminderSent(refill.id, alertType);
        refillAlerts.push({ refillId: refill.id, patient: refill.patient_name, daysLeft, alertType });
      }

      // Revisión de tomas atrasadas (>= 45 min) para avisar al cuidador
      const patients = await store.getAllActivePatientsWithMeds();
      const missedDoseAlerts = [];

      for (const patient of patients) {
        const [meds, logs, caregivers] = await Promise.all([
          store.getMedications(patient.id),
          store.getDoseLogsForDate(patient.id, todayIso),
          store.getPatientCaregivers(patient.id),
        ]);
        const schedule = buildDailyDoseSchedule({ medications: meds, doseLogs: logs, dateIso: todayIso });
        const missed = schedule.filter((item) => item.status === 'missed');

        if (missed.length > 0 && caregivers.length > 0) {
          for (const cg of caregivers) {
            await sendFcmNotification({
              token: cg.fcm_token,
              title: `Toma pendiente de ${patient.full_name}`,
              body: `${missed[0].medicationName} (${missed[0].scheduledTime}) lleva ${missed[0].minutesLate} min sin confirmarse.`,
              data: { type: 'missed_dose', patientId: patient.id },
            });
          }
          missedDoseAlerts.push({ patientId: patient.id, missedCount: missed.length });
        }
      }

      return res.json({
        ok: true,
        date: todayIso,
        refillAlerts,
        missedDoseAlerts,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
