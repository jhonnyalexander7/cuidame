import crypto from 'node:crypto';

const PAIRING_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Genera un código corto legible (sin 0/O ni 1/I) para vincular al paciente sin contraseñas complejas.
 */
export function generatePairingCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    const idx = crypto.randomInt(0, PAIRING_ALPHABET.length);
    code += PAIRING_ALPHABET[idx];
  }
  return code;
}

/**
 * Construye la agenda de tomas de un día específico cruzando medicamentos activos y registros de toma.
 */
export function buildDailyDoseSchedule({ medications, doseLogs, dateIso, now = new Date() }) {
  const logsByKey = new Map();
  for (const log of doseLogs) {
    const scheduledKey = `${log.medication_id}|${new Date(log.scheduled_at).toISOString()}`;
    logsByKey.set(scheduledKey, log);
  }

  const items = [];
  for (const med of medications) {
    if (!med.active) continue;
    const times = Array.isArray(med.schedule_times) ? med.schedule_times : [];
    for (const timeStr of times) {
      const normalizedTime = timeStr.slice(0, 5);
      const scheduledAt = new Date(`${dateIso}T${normalizedTime}:00.000Z`);
      if (Number.isNaN(scheduledAt.getTime())) continue;

      const key = `${med.id}|${scheduledAt.toISOString()}`;
      const existing = logsByKey.get(key);

      let status = existing?.status || 'pending';
      const minutesLate = Math.floor((now.getTime() - scheduledAt.getTime()) / 60000);
      if (status === 'pending' && minutesLate >= 45) {
        status = 'missed';
      }

      items.push({
        medicationId: med.id,
        medicationName: med.name,
        dosageLabel: med.dosage_label,
        friendlyIndication: med.friendly_indication || '',
        scheduledTime: normalizedTime,
        scheduledAt: scheduledAt.toISOString(),
        status,
        confirmedAt: existing?.confirmed_at || null,
        snoozedUntil: existing?.snoozed_until || null,
        minutesLate: minutesLate > 0 ? minutesLate : 0,
      });
    }
  }

  return items.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
}
