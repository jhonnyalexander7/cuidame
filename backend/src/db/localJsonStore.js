import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

function createSeedData() {
  const passwordHash = bcrypt.hashSync('123456', 8);
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const inThreeDays = new Date(now.getTime() + 3 * 86400000).toISOString().slice(0, 10);
  const inTenDays = new Date(now.getTime() + 10 * 86400000).toISOString();

  const patientId = '11111111-1111-4111-8111-111111111111';
  const caregiverId = '22222222-2222-4222-8222-222222222222';
  const pharmacyId = '33333333-3333-4333-8333-333333333333';
  const med1Id = '44444444-4444-4444-8444-444444444441';
  const med2Id = '44444444-4444-4444-8444-444444444442';

  return {
    users: [
      {
        id: patientId,
        full_name: 'Doña Carmen Pérez',
        email: 'carmen@cuidame.do',
        phone: '8095550101',
        password_hash: passwordHash,
        role: 'patient',
        pharmacy_name: null,
        fcm_token: null,
        pairing_code: 'CARMEN',
        pairing_code_expires_at: null,
        created_at: now.toISOString(),
      },
      {
        id: caregiverId,
        full_name: 'Laura Pérez (Hija)',
        email: 'laura@cuidame.do',
        phone: '8095550102',
        password_hash: passwordHash,
        role: 'caregiver',
        pharmacy_name: null,
        fcm_token: null,
        pairing_code: null,
        pairing_code_expires_at: null,
        created_at: now.toISOString(),
      },
      {
        id: pharmacyId,
        full_name: 'Pedro Martínez',
        email: 'farmacia@cuidame.do',
        phone: '8095550103',
        password_hash: passwordHash,
        role: 'pharmacy',
        pharmacy_name: 'Farmacia Don Pedro',
        fcm_token: null,
        pairing_code: null,
        pairing_code_expires_at: null,
        created_at: now.toISOString(),
      },
    ],
    patient_links: [
      {
        id: crypto.randomUUID(),
        patient_id: patientId,
        linked_user_id: caregiverId,
        relation_type: 'caregiver',
        relationship_label: 'Hija',
        consent_granted: true,
        created_at: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        patient_id: patientId,
        linked_user_id: pharmacyId,
        relation_type: 'pharmacy',
        relationship_label: 'Farmacia Don Pedro',
        consent_granted: true,
        created_at: now.toISOString(),
      },
    ],
    medication_catalog: [
      {
        id: crypto.randomUUID(),
        pharmacy_id: pharmacyId,
        name: 'Losartán 50 mg',
        default_dosage: '1 tableta',
        friendly_indication: 'Para la presión — tomar en la mañana',
      },
      {
        id: crypto.randomUUID(),
        pharmacy_id: pharmacyId,
        name: 'Metformina 850 mg',
        default_dosage: '1 tableta',
        friendly_indication: 'Para el azúcar — tomar después de comer',
      },
      {
        id: crypto.randomUUID(),
        pharmacy_id: pharmacyId,
        name: 'Atorvastatina 20 mg',
        default_dosage: '1 tableta',
        friendly_indication: 'Para el colesterol — tomar en la noche',
      },
    ],
    patient_medications: [
      {
        id: med1Id,
        patient_id: patientId,
        registered_by: pharmacyId,
        name: 'Losartán 50 mg',
        dosage_label: '1 tableta',
        units_per_dose: 1,
        doses_per_day: 1,
        schedule_times: ['08:00'],
        friendly_indication: 'Para la presión — tomar en la mañana',
        active: true,
        created_at: now.toISOString(),
      },
      {
        id: med2Id,
        patient_id: patientId,
        registered_by: pharmacyId,
        name: 'Metformina 850 mg',
        dosage_label: '1 tableta',
        units_per_dose: 1,
        doses_per_day: 2,
        schedule_times: ['08:30', '20:00'],
        friendly_indication: 'Para el azúcar — tomar después de comer',
        active: true,
        created_at: now.toISOString(),
      },
    ],
    dose_logs: [],
    refills: [
      {
        id: crypto.randomUUID(),
        patient_id: patientId,
        medication_id: med1Id,
        pharmacy_id: pharmacyId,
        quantity_dispensed: 30,
        dispensed_at: todayIso,
        estimated_days: 30,
        estimated_refill_date: inThreeDays,
        reminder_5d_sent_at: null,
        reminder_2d_sent_at: null,
        notes: 'Surtido inicial de demostración',
        created_at: now.toISOString(),
      },
    ],
    refill_requests: [],
    health_profiles: [
      {
        patient_id: patientId,
        blood_type: 'O+',
        allergies: 'Penicilina',
        conditions: 'Hipertensión arterial, Diabetes tipo 2',
        emergency_contact_name: 'Laura Pérez (Hija)',
        emergency_contact_phone: '8095550102',
        primary_doctor: 'Dra. Gómez (Cardiología)',
        updated_at: now.toISOString(),
      },
    ],
    health_vitals: [
      {
        id: crypto.randomUUID(),
        patient_id: patientId,
        recorded_by: patientId,
        vital_type: 'blood_pressure',
        systolic: 128,
        diastolic: 82,
        glucose_mg_dl: null,
        context_label: 'En reposo (mañana)',
        notes: null,
        measured_at: new Date(now.getTime() - 3600000 * 5).toISOString(),
      },
      {
        id: crypto.randomUUID(),
        patient_id: patientId,
        recorded_by: patientId,
        vital_type: 'glucose',
        systolic: null,
        diastolic: null,
        glucose_mg_dl: 118,
        context_label: 'En ayunas',
        notes: null,
        measured_at: new Date(now.getTime() - 3600000 * 6).toISOString(),
      },
    ],
    appointments: [
      {
        id: crypto.randomUUID(),
        patient_id: patientId,
        created_by: caregiverId,
        title: 'Control de Cardiología',
        doctor_name: 'Dra. Gómez',
        location: 'Centro Médico Popular, Piso 2',
        appointment_at: inTenDays,
        notes: 'Llevar lista de medicamentos actuales',
        created_at: now.toISOString(),
      },
    ],
  };
}

export function createLocalJsonStore(filePath) {
  let state;

  function load() {
    if (filePath && fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      state = JSON.parse(raw);
      state.refill_requests = state.refill_requests || [];
      state.health_profiles = state.health_profiles || [];
      state.health_vitals = state.health_vitals || [];
      return;
    }
    state = createSeedData();
    save();
  }

  function save() {
    if (!filePath) return;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf8');
  }

  load();

  return {
    mode: filePath ? 'local-json' : 'memory',

    async findUserByContact(contact) {
      return state.users.find((u) => u.email === contact || u.phone === contact) || null;
    },

    async findUserById(id) {
      return state.users.find((u) => u.id === id) || null;
    },

    async findPatientByPairingCode(code) {
      const normalized = code.toUpperCase();
      return (
        state.users.find(
          (u) =>
            u.role === 'patient' &&
            u.pairing_code === normalized &&
            (!u.pairing_code_expires_at || new Date(u.pairing_code_expires_at) > new Date())
        ) || null
      );
    },

    async createUser(user) {
      const record = {
        id: crypto.randomUUID(),
        full_name: user.fullName,
        email: user.email || null,
        phone: user.phone || null,
        password_hash: user.passwordHash,
        role: user.role,
        pharmacy_name: user.pharmacyName || null,
        fcm_token: null,
        pairing_code: user.pairingCode || null,
        pairing_code_expires_at: user.pairingCodeExpiresAt || null,
        consent_accepted_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      state.users.push(record);
      save();
      return record;
    },

    async updateUserFcmToken(userId, fcmToken) {
      const user = state.users.find((u) => u.id === userId);
      if (user) {
        user.fcm_token = fcmToken;
        save();
      }
    },

    async updatePatientPairingCode(patientId, pairingCode, expiresAt) {
      const user = state.users.find((u) => u.id === patientId);
      if (!user) return null;
      user.pairing_code = pairingCode;
      user.pairing_code_expires_at = expiresAt;
      save();
      return user;
    },

    async upsertPatientLink({ patientId, linkedUserId, relationType, relationshipLabel }) {
      let link = state.patient_links.find(
        (l) =>
          l.patient_id === patientId &&
          l.linked_user_id === linkedUserId &&
          l.relation_type === relationType
      );
      if (link) {
        link.relationship_label = relationshipLabel || link.relationship_label;
        link.consent_granted = true;
      } else {
        link = {
          id: crypto.randomUUID(),
          patient_id: patientId,
          linked_user_id: linkedUserId,
          relation_type: relationType,
          relationship_label: relationshipLabel || null,
          consent_granted: true,
          created_at: new Date().toISOString(),
        };
        state.patient_links.push(link);
      }
      save();
      return link;
    },

    async hasPatientAccess(userId, patientId) {
      if (userId === patientId) return true;
      return state.patient_links.some(
        (l) => l.patient_id === patientId && l.linked_user_id === userId && l.consent_granted
      );
    },

    async getLinkedPatients(linkedUserId) {
      return state.patient_links
        .filter((l) => l.linked_user_id === linkedUserId && l.consent_granted)
        .map((l) => {
          const patient = state.users.find((u) => u.id === l.patient_id);
          if (!patient) return null;
          return {
            id: patient.id,
            full_name: patient.full_name,
            phone: patient.phone,
            email: patient.email,
            pairing_code: patient.pairing_code,
            relation_type: l.relation_type,
            relationship_label: l.relationship_label,
          };
        })
        .filter(Boolean);
    },

    async getPatientCaregivers(patientId) {
      return state.patient_links
        .filter((l) => l.patient_id === patientId && l.relation_type === 'caregiver' && l.consent_granted)
        .map((l) => {
          const cg = state.users.find((u) => u.id === l.linked_user_id);
          if (!cg) return null;
          return {
            id: cg.id,
            full_name: cg.full_name,
            phone: cg.phone,
            email: cg.email,
            fcm_token: cg.fcm_token,
            relationship_label: l.relationship_label,
          };
        })
        .filter(Boolean);
    },

    async getMedications(patientId) {
      return state.patient_medications.filter((m) => m.patient_id === patientId && m.active);
    },

    async getMedicationById(medicationId) {
      return state.patient_medications.find((m) => m.id === medicationId) || null;
    },

    async createMedication(med) {
      const record = {
        id: crypto.randomUUID(),
        patient_id: med.patientId,
        registered_by: med.registeredBy,
        name: med.name,
        dosage_label: med.dosageLabel,
        units_per_dose: Number(med.unitsPerDose),
        doses_per_day: Number(med.dosesPerDay),
        schedule_times: med.scheduleTimes,
        friendly_indication: med.friendlyIndication || null,
        active: true,
        created_at: new Date().toISOString(),
      };
      state.patient_medications.push(record);
      save();
      return record;
    },

    async getDoseLogsForDate(patientId, dateIso) {
      return state.dose_logs.filter(
        (d) => d.patient_id === patientId && String(d.scheduled_at).slice(0, 10) === dateIso
      );
    },

    async upsertDoseLog({ medicationId, patientId, scheduledAt, status, snoozedUntil }) {
      const targetIso = new Date(scheduledAt).toISOString();
      let existing = state.dose_logs.find(
        (d) =>
          d.medication_id === medicationId &&
          new Date(d.scheduled_at).toISOString() === targetIso
      );
      if (existing) {
        existing.status = status;
        if (status === 'taken') existing.confirmed_at = new Date().toISOString();
        existing.snoozed_until = snoozedUntil || null;
      } else {
        existing = {
          id: crypto.randomUUID(),
          medication_id: medicationId,
          patient_id: patientId,
          scheduled_at: targetIso,
          status,
          confirmed_at: status === 'taken' ? new Date().toISOString() : null,
          snoozed_until: snoozedUntil || null,
          caregiver_alerted_at: null,
          created_at: new Date().toISOString(),
        };
        state.dose_logs.push(existing);
      }
      save();
      return existing;
    },

    async createRefill(refill) {
      const record = {
        id: crypto.randomUUID(),
        patient_id: refill.patientId,
        medication_id: refill.medicationId,
        pharmacy_id: refill.pharmacyId,
        quantity_dispensed: Number(refill.quantityDispensed),
        dispensed_at: refill.dispensedAt,
        estimated_days: refill.estimatedDays,
        estimated_refill_date: refill.estimatedRefillDate,
        reminder_5d_sent_at: null,
        reminder_2d_sent_at: null,
        notes: refill.notes || null,
        created_at: new Date().toISOString(),
      };
      state.refills.push(record);
      save();
      return record;
    },

    async getPatientRefills(patientId) {
      return state.refills
        .filter((r) => r.patient_id === patientId)
        .map((r) => {
          const med = state.patient_medications.find((m) => m.id === r.medication_id);
          const pharmacy = state.users.find((u) => u.id === r.pharmacy_id);
          return {
            ...r,
            medication_name: med?.name || 'Medicamento',
            dosage_label: med?.dosage_label || '',
            pharmacy_name: pharmacy?.pharmacy_name || 'Farmacia aliada',
          };
        })
        .sort((a, b) => a.estimated_refill_date.localeCompare(b.estimated_refill_date));
    },

    async getPharmacyUpcomingRefills(pharmacyId, maxDaysAhead = 14) {
      const limit = new Date();
      limit.setUTCDate(limit.getUTCDate() + maxDaysAhead);
      const limitIso = limit.toISOString().slice(0, 10);

      return state.refills
        .filter((r) => r.pharmacy_id === pharmacyId && r.estimated_refill_date <= limitIso)
        .map((r) => {
          const med = state.patient_medications.find((m) => m.id === r.medication_id);
          const patient = state.users.find((u) => u.id === r.patient_id);
          const pharmacy = state.users.find((u) => u.id === r.pharmacy_id);
          return {
            ...r,
            medication_name: med?.name || 'Medicamento',
            dosage_label: med?.dosage_label || '',
            patient_name: patient?.full_name || 'Paciente',
            patient_phone: patient?.phone || '',
            pharmacy_name: pharmacy?.pharmacy_name || 'Farmacia',
          };
        })
        .sort((a, b) => a.estimated_refill_date.localeCompare(b.estimated_refill_date));
    },

    async getPatientLinkedPharmacyId(patientId) {
      const link = state.patient_links.find(
        (l) => l.patient_id === patientId && l.relation_type === 'pharmacy' && l.consent_granted
      );
      return link?.linked_user_id || null;
    },

    async findOpenRefillRequest(patientId, medicationId) {
      return (
        state.refill_requests.find(
          (rr) =>
            rr.patient_id === patientId &&
            rr.medication_id === medicationId &&
            ['pending', 'ready'].includes(rr.status)
        ) || null
      );
    },

    async createRefillRequest({ patientId, medicationId, pharmacyId, requestedBy, notes }) {
      const nowIso = new Date().toISOString();
      const record = {
        id: crypto.randomUUID(),
        patient_id: patientId,
        medication_id: medicationId,
        pharmacy_id: pharmacyId,
        requested_by: requestedBy,
        status: 'pending',
        notes: notes || null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      state.refill_requests.push(record);
      save();
      return record;
    },

    async getPatientRefillRequests(patientId) {
      return state.refill_requests
        .filter((rr) => rr.patient_id === patientId)
        .map((rr) => {
          const med = state.patient_medications.find((m) => m.id === rr.medication_id);
          const pharmacy = state.users.find((u) => u.id === rr.pharmacy_id);
          return {
            ...rr,
            medication_name: med?.name || 'Medicamento',
            dosage_label: med?.dosage_label || '',
            pharmacy_name: pharmacy?.pharmacy_name || 'Farmacia aliada',
          };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async getPharmacyRefillRequests(pharmacyId) {
      const rank = { pending: 1, ready: 2, completed: 3, cancelled: 4 };
      return state.refill_requests
        .filter((rr) => rr.pharmacy_id === pharmacyId)
        .map((rr) => {
          const med = state.patient_medications.find((m) => m.id === rr.medication_id);
          const patient = state.users.find((u) => u.id === rr.patient_id);
          const pharmacy = state.users.find((u) => u.id === rr.pharmacy_id);
          return {
            ...rr,
            medication_name: med?.name || 'Medicamento',
            dosage_label: med?.dosage_label || '',
            patient_name: patient?.full_name || 'Paciente',
            patient_phone: patient?.phone || '',
            pharmacy_name: pharmacy?.pharmacy_name || 'Farmacia',
          };
        })
        .sort(
          (a, b) =>
            (rank[a.status] || 9) - (rank[b.status] || 9) ||
            b.created_at.localeCompare(a.created_at)
        );
    },

    async updateRefillRequestStatus({ requestId, pharmacyId, status }) {
      const reqItem = state.refill_requests.find(
        (rr) => rr.id === requestId && rr.pharmacy_id === pharmacyId
      );
      if (!reqItem) return null;
      reqItem.status = status;
      reqItem.updated_at = new Date().toISOString();
      save();
      return reqItem;
    },

    async getCatalog(pharmacyId) {
      return state.medication_catalog.filter(
        (c) => c.pharmacy_id === pharmacyId || c.pharmacy_id === null
      );
    },

    async addCatalogItem({ pharmacyId, name, defaultDosage, friendlyIndication }) {
      const item = {
        id: crypto.randomUUID(),
        pharmacy_id: pharmacyId,
        name,
        default_dosage: defaultDosage,
        friendly_indication: friendlyIndication,
      };
      state.medication_catalog.push(item);
      save();
      return item;
    },

    async getAppointments(patientId) {
      return state.appointments
        .filter((a) => a.patient_id === patientId)
        .sort((a, b) => a.appointment_at.localeCompare(b.appointment_at));
    },

    async getHealthProfile(patientId) {
      return state.health_profiles.find((hp) => hp.patient_id === patientId) || null;
    },

    async upsertHealthProfile(patientId, profile) {
      let existing = state.health_profiles.find((hp) => hp.patient_id === patientId);
      const updatedAt = new Date().toISOString();
      if (existing) {
        existing.blood_type = profile.bloodType || null;
        existing.allergies = profile.allergies || null;
        existing.conditions = profile.conditions || null;
        existing.emergency_contact_name = profile.emergencyContactName || null;
        existing.emergency_contact_phone = profile.emergencyContactPhone || null;
        existing.primary_doctor = profile.primaryDoctor || null;
        existing.updated_at = updatedAt;
      } else {
        existing = {
          patient_id: patientId,
          blood_type: profile.bloodType || null,
          allergies: profile.allergies || null,
          conditions: profile.conditions || null,
          emergency_contact_name: profile.emergencyContactName || null,
          emergency_contact_phone: profile.emergencyContactPhone || null,
          primary_doctor: profile.primaryDoctor || null,
          updated_at: updatedAt,
        };
        state.health_profiles.push(existing);
      }
      save();
      return existing;
    },

    async getHealthVitals(patientId, limit = 15) {
      return state.health_vitals
        .filter((v) => v.patient_id === patientId)
        .sort((a, b) => b.measured_at.localeCompare(a.measured_at))
        .slice(0, limit);
    },

    async createHealthVital(vital) {
      const record = {
        id: crypto.randomUUID(),
        patient_id: vital.patientId,
        recorded_by: vital.recordedBy,
        vital_type: vital.vitalType,
        systolic: vital.systolic ?? null,
        diastolic: vital.diastolic ?? null,
        glucose_mg_dl: vital.glucoseMgDl ?? null,
        context_label: vital.contextLabel || null,
        notes: vital.notes || null,
        measured_at: vital.measuredAt || new Date().toISOString(),
      };
      state.health_vitals.push(record);
      save();
      return record;
    },

    async createAppointment(appt) {
      const record = {
        id: crypto.randomUUID(),
        patient_id: appt.patientId,
        created_by: appt.createdBy,
        title: appt.title,
        doctor_name: appt.doctorName || null,
        location: appt.location || null,
        appointment_at: appt.appointmentAt,
        notes: appt.notes || null,
        created_at: new Date().toISOString(),
      };
      state.appointments.push(record);
      save();
      return record;
    },

    async getAllActivePatientsWithMeds() {
      return state.users.filter((u) => u.role === 'patient');
    },

    async getPendingRefillAlerts(daysThreshold) {
      const todayIso = new Date().toISOString().slice(0, 10);
      const limit = new Date();
      limit.setUTCDate(limit.getUTCDate() + daysThreshold);
      const limitIso = limit.toISOString().slice(0, 10);

      return state.refills
        .filter(
          (r) => r.estimated_refill_date >= todayIso && r.estimated_refill_date <= limitIso
        )
        .map((r) => {
          const med = state.patient_medications.find((m) => m.id === r.medication_id);
          const patient = state.users.find((u) => u.id === r.patient_id);
          return {
            ...r,
            medication_name: med?.name || 'Medicamento',
            patient_name: patient?.full_name || 'Paciente',
            fcm_token: patient?.fcm_token || null,
          };
        });
    },

    async markRefillReminderSent(refillId, type) {
      const refill = state.refills.find((r) => r.id === refillId);
      if (!refill) return;
      if (type === '2d') refill.reminder_2d_sent_at = new Date().toISOString();
      else refill.reminder_5d_sent_at = new Date().toISOString();
      save();
    },

    async close() {},
  };
}
