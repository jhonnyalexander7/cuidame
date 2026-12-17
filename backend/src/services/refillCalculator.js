/**
 * Calcula los días de cobertura y la fecha estimada de resurtido de un medicamento.
 * @param {object} params
 * @param {number} params.quantityDispensed Cantidad total entregada (ej. 30 pastillas)
 * @param {number} params.unitsPerDose Unidades por toma (ej. 1)
 * @param {number} params.dosesPerDay Tomas al día (ej. 2)
 * @param {string} [params.dispensedAt] Fecha ISO YYYY-MM-DD del surtido (por defecto hoy)
 */
export function calculateEstimatedRefill({
  quantityDispensed,
  unitsPerDose = 1,
  dosesPerDay = 1,
  dispensedAt,
}) {
  const qty = Number(quantityDispensed);
  const perDose = Number(unitsPerDose);
  const perDay = Number(dosesPerDay);

  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('quantityDispensed debe ser mayor que 0');
  }
  if (!Number.isFinite(perDose) || perDose <= 0) {
    throw new Error('unitsPerDose debe ser mayor que 0');
  }
  if (!Number.isFinite(perDay) || perDay <= 0) {
    throw new Error('dosesPerDay debe ser mayor que 0');
  }

  const dailyConsumption = perDose * perDay;
  const estimatedDays = Math.max(1, Math.floor(qty / dailyConsumption));

  const baseDate = dispensedAt
    ? new Date(`${dispensedAt.slice(0, 10)}T00:00:00.000Z`)
    : new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');

  if (Number.isNaN(baseDate.getTime())) {
    throw new Error('dispensedAt inválida');
  }

  const refillDate = new Date(baseDate);
  refillDate.setUTCDate(refillDate.getUTCDate() + estimatedDays);

  return {
    estimatedDays,
    dispensedAt: baseDate.toISOString().slice(0, 10),
    estimatedRefillDate: refillDate.toISOString().slice(0, 10),
  };
}

/**
 * Calcula cuántos días faltan desde una fecha de referencia hasta la fecha de resurtido.
 */
export function getDaysUntil(targetDateIso, referenceDate = new Date()) {
  const refIso = referenceDate.toISOString().slice(0, 10);
  const start = new Date(`${refIso}T00:00:00.000Z`);
  const targetIso =
    targetDateIso instanceof Date ? targetDateIso.toISOString() : String(targetDateIso);
  const end = new Date(`${targetIso.slice(0, 10)}T00:00:00.000Z`);
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Normaliza un teléfono (incluyendo formato RD 809/829/849).
 */
export function normalizePhoneNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  return digits.length === 10 && /^(809|829|849)/.test(digits) ? `1${digits}` : digits;
}

/**
 * Construye un enlace wa.me para recordar un resurtido próximo.
 */
export function buildWhatsAppReminderUrl({
  phone,
  patientName,
  medicationName,
  estimatedRefillDate,
  pharmacyName = 'tu farmacia',
}) {
  const normalizedPhone = normalizePhoneNumber(phone);
  if (!normalizedPhone) return null;

  const message = `Hola ${patientName}, te recordamos desde ${pharmacyName} que tu medicamento ${medicationName} está próximo a terminarse (fecha estimada de resurtido: ${estimatedRefillDate}). ¿Deseas que lo tengamos listo?`;

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Construye un enlace wa.me para avisar al paciente que su solicitud de resurtido está lista.
 */
export function buildWhatsAppReadyUrl({
  phone,
  patientName,
  medicationName,
  pharmacyName = 'tu farmacia',
}) {
  const normalizedPhone = normalizePhoneNumber(phone);
  if (!normalizedPhone) return null;

  const message = `Hola ${patientName}, desde ${pharmacyName} te avisamos que tu resurtido de ${medicationName} ya está listo para recoger.`;

  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}
