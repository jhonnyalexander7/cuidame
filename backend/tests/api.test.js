import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createStore } from '../src/db/index.js';
import { createApp } from '../src/app.js';

async function startTestServer() {
  const store = createStore({ databaseUrl: '', dataFilePath: null });
  const app = createApp(store);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}/api`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('Flujo completo: pair-login paciente, confirmar toma y surtido en farmacia', async () => {
  const srv = await startTestServer();
  try {
    // 1. Paciente inicia sesión con código corto CARMEN
    const pairRes = await fetch(`${srv.baseUrl}/auth/pair-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pairingCode: 'CARMEN' }),
    });
    assert.equal(pairRes.status, 200);
    const pairData = await pairRes.json();
    assert.equal(pairData.user.role, 'patient');

    // 2. Consulta vista "Hoy"
    const todayRes = await fetch(`${srv.baseUrl}/patients/${pairData.user.id}/today`, {
      headers: { Authorization: `Bearer ${pairData.token}` },
    });
    assert.equal(todayRes.status, 200);
    const todayData = await todayRes.json();
    assert.ok(todayData.schedule.length >= 2);

    // 3. Confirma una toma
    const firstDose = todayData.schedule[0];
    const confirmRes = await fetch(`${srv.baseUrl}/patients/${pairData.user.id}/doses/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pairData.token}`,
      },
      body: JSON.stringify({
        medicationId: firstDose.medicationId,
        scheduledAt: firstDose.scheduledAt,
        action: 'taken',
      }),
    });
    assert.equal(confirmRes.status, 200);
    const confirmData = await confirmRes.json();
    assert.equal(confirmData.doseLog.status, 'taken');

    // 4. Farmacia inicia sesión, registra un surtido y verifica cálculo automático
    const pharmLogin = await fetch(`${srv.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contact: 'farmacia@cuidame.do', password: '123456' }),
    });
    assert.equal(pharmLogin.status, 200);
    const pharmData = await pharmLogin.json();

    const metformina = todayData.medications.find((m) => m.name.includes('Metformina'));
    const refillRes = await fetch(`${srv.baseUrl}/pharmacy/refills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pharmData.token}`,
      },
      body: JSON.stringify({
        patientId: pairData.user.id,
        medicationId: metformina.id,
        quantityDispensed: 20,
        dispensedAt: '2026-12-01',
      }),
    });
    assert.equal(refillRes.status, 201);
    const refillData = await refillRes.json();
    // Metformina es 2 veces al día -> 20 / 2 = 10 días -> 2026-12-11
    assert.equal(refillData.refill.estimated_days, 10);
    assert.equal(refillData.refill.estimated_refill_date, '2026-12-11');

    // 5. Farmacia consulta próximos resurtidos con enlace WhatsApp
    const upcomingRes = await fetch(`${srv.baseUrl}/pharmacy/refills/upcoming?days=30`, {
      headers: { Authorization: `Bearer ${pharmData.token}` },
    });
    assert.equal(upcomingRes.status, 200);
    const upcomingData = await upcomingRes.json();
    assert.ok(upcomingData.refills.some((r) => r.whatsappUrl?.includes('wa.me/18095550101')));

    // 6. Paciente solicita resurtido estilo MyChart y Farmacia lo marca Listo para recoger
    const reqRefillRes = await fetch(
      `${srv.baseUrl}/patients/${pairData.user.id}/refill-requests`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pairData.token}`,
        },
        body: JSON.stringify({ medicationId: metformina.id }),
      }
    );
    assert.equal(reqRefillRes.status, 201);
    const reqRefillData = await reqRefillRes.json();
    assert.equal(reqRefillData.refillRequest.status, 'pending');

    const pharmReqsRes = await fetch(`${srv.baseUrl}/pharmacy/refill-requests`, {
      headers: { Authorization: `Bearer ${pharmData.token}` },
    });
    assert.equal(pharmReqsRes.status, 200);
    const pharmReqsData = await pharmReqsRes.json();
    assert.equal(pharmReqsData.requests.length, 1);
    assert.ok(pharmReqsData.requests[0].whatsappReadyUrl?.includes('wa.me/18095550101'));

    const readyRes = await fetch(
      `${srv.baseUrl}/pharmacy/refill-requests/${reqRefillData.refillRequest.id}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pharmData.token}`,
        },
        body: JSON.stringify({ status: 'ready' }),
      }
    );
    assert.equal(readyRes.status, 200);
    const readyData = await readyRes.json();
    assert.equal(readyData.refillRequest.status, 'ready');

    // 7. Ficha médica y mediciones de presión/glucosa
    const profileRes = await fetch(
      `${srv.baseUrl}/patients/${pairData.user.id}/health-profile`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pairData.token}`,
        },
        body: JSON.stringify({
          bloodType: 'O+',
          allergies: 'Penicilina, Sulfas',
          conditions: 'Hipertensión',
          emergencyContactName: 'Laura Pérez',
          emergencyContactPhone: '8095550102',
          primaryDoctor: 'Dra. Gómez',
        }),
      }
    );
    assert.equal(profileRes.status, 200);

    const vitalRes = await fetch(`${srv.baseUrl}/patients/${pairData.user.id}/vitals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pairData.token}`,
      },
      body: JSON.stringify({
        vitalType: 'blood_pressure',
        systolic: 145,
        diastolic: 92,
        contextLabel: 'En la tarde',
      }),
    });
    assert.equal(vitalRes.status, 201);
    const vitalData = await vitalRes.json();
    assert.equal(vitalData.vital.evaluation.level, 'attention');
  } finally {
    await srv.close();
  }
});
