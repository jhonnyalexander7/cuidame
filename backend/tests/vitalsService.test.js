import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateVitalStatus } from '../src/services/vitalsService.js';

test('evaluateVitalStatus clasifica presión arterial normal y elevada', () => {
  const normal = evaluateVitalStatus({
    vital_type: 'blood_pressure',
    systolic: 120,
    diastolic: 80,
  });
  assert.equal(normal.level, 'normal');

  const high = evaluateVitalStatus({
    vital_type: 'blood_pressure',
    systolic: 150,
    diastolic: 95,
  });
  assert.equal(high.level, 'attention');
});

test('evaluateVitalStatus clasifica glucosa baja, normal y alta', () => {
  assert.equal(
    evaluateVitalStatus({ vital_type: 'glucose', glucose_mg_dl: 62 }).level,
    'attention'
  );
  assert.equal(
    evaluateVitalStatus({ vital_type: 'glucose', glucose_mg_dl: 110 }).level,
    'normal'
  );
  assert.equal(
    evaluateVitalStatus({ vital_type: 'glucose', glucose_mg_dl: 210 }).level,
    'attention'
  );
});
