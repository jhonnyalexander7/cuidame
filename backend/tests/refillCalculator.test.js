import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppReminderUrl,
  calculateEstimatedRefill,
  getDaysUntil,
} from '../src/services/refillCalculator.js';
import { buildDailyDoseSchedule } from '../src/services/scheduleService.js';

test('calculateEstimatedRefill calcula días y fecha exacta según consumo diario', () => {
  const result = calculateEstimatedRefill({
    quantityDispensed: 30,
    unitsPerDose: 1,
    dosesPerDay: 2,
    dispensedAt: '2026-11-18',
  });

  assert.equal(result.estimatedDays, 15);
  assert.equal(result.estimatedRefillDate, '2026-12-03');
});

test('calculateEstimatedRefill garantiza mínimo 1 día si la dosis diaria supera la cantidad', () => {
  const result = calculateEstimatedRefill({
    quantityDispensed: 1,
    unitsPerDose: 2,
    dosesPerDay: 1,
    dispensedAt: '2026-11-18',
  });

  assert.equal(result.estimatedDays, 1);
  assert.equal(result.estimatedRefillDate, '2026-11-19');
});

test('buildWhatsAppReminderUrl agrega prefijo +1 para teléfonos dominicanos de 10 dígitos', () => {
  const url = buildWhatsAppReminderUrl({
    phone: '(809) 555-0101',
    patientName: 'Doña Carmen',
    medicationName: 'Losartán 50 mg',
    estimatedRefillDate: '2026-12-03',
    pharmacyName: 'Farmacia Don Pedro',
  });

  assert.ok(url.startsWith('https://wa.me/18095550101?text='));
  assert.ok(url.includes(encodeURIComponent('Losartán 50 mg')));
});

test('getDaysUntil calcula días restantes correctamente', () => {
  const ref = new Date('2026-12-01T12:00:00.000Z');
  assert.equal(getDaysUntil('2026-12-04', ref), 3);
});

test('buildDailyDoseSchedule marca tomas atrasadas >= 45 min como missed', () => {
  const medications = [
    {
      id: 'm1',
      name: 'Losartán',
      dosage_label: '1 tableta',
      schedule_times: ['08:00', '20:00'],
      active: true,
    },
  ];
  const now = new Date('2026-12-04T09:00:00.000Z');
  const schedule = buildDailyDoseSchedule({
    medications,
    doseLogs: [],
    dateIso: '2026-12-04',
    now,
  });

  assert.equal(schedule.length, 2);
  assert.equal(schedule[0].status, 'missed');
  assert.equal(schedule[1].status, 'pending');
});
