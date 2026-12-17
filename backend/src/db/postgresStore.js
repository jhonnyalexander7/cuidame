import pg from 'pg';

const { Pool, types } = pg;

// Las columnas DATE (OID 1082) se devuelven como texto 'YYYY-MM-DD' y no como objeto Date
types.setTypeParser(1082, (value) => value);

export function createPostgresStore(connectionString) {
  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('localhost') ? false : { rejectUnauthorized: false },
  });

  return {
    mode: 'postgres',

    async findUserByContact(contact) {
      const { rows } = await pool.query(
        'SELECT * FROM users WHERE email = $1 OR phone = $1 LIMIT 1',
        [contact]
      );
      return rows[0] || null;
    },

    async findUserById(id) {
      const { rows } = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
      return rows[0] || null;
    },

    async findPatientByPairingCode(code) {
      const { rows } = await pool.query(
        `SELECT * FROM users
         WHERE pairing_code = $1
           AND role = 'patient'
           AND (pairing_code_expires_at IS NULL OR pairing_code_expires_at > NOW())
         LIMIT 1`,
        [code.toUpperCase()]
      );
      return rows[0] || null;
    },

    async createUser(user) {
      const { rows } = await pool.query(
        `INSERT INTO users (
          full_name, email, phone, password_hash, role, pharmacy_name,
          pairing_code, pairing_code_expires_at, consent_accepted_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        RETURNING *`,
        [
          user.fullName,
          user.email || null,
          user.phone || null,
          user.passwordHash,
          user.role,
          user.pharmacyName || null,
          user.pairingCode || null,
          user.pairingCodeExpiresAt || null,
        ]
      );
      return rows[0];
    },

    async updateUserFcmToken(userId, fcmToken) {
      await pool.query('UPDATE users SET fcm_token = $1, updated_at = NOW() WHERE id = $2', [
        fcmToken,
        userId,
      ]);
    },

    async updatePatientPairingCode(patientId, pairingCode, expiresAt) {
      const { rows } = await pool.query(
        `UPDATE users SET pairing_code = $1, pairing_code_expires_at = $2, updated_at = NOW()
         WHERE id = $3 RETURNING *`,
        [pairingCode, expiresAt, patientId]
      );
      return rows[0] || null;
    },

    async upsertPatientLink({ patientId, linkedUserId, relationType, relationshipLabel }) {
      const { rows } = await pool.query(
        `INSERT INTO patient_links (patient_id, linked_user_id, relation_type, relationship_label, consent_granted)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (patient_id, linked_user_id, relation_type)
         DO UPDATE SET relationship_label = COALESCE(EXCLUDED.relationship_label, patient_links.relationship_label),
                       consent_granted = TRUE
         RETURNING *`,
        [patientId, linkedUserId, relationType, relationshipLabel || null]
      );
      return rows[0];
    },

    async hasPatientAccess(userId, patientId) {
      if (userId === patientId) return true;
      const { rows } = await pool.query(
        `SELECT 1 FROM patient_links
         WHERE patient_id = $1 AND linked_user_id = $2 AND consent_granted = TRUE
         LIMIT 1`,
        [patientId, userId]
      );
      return rows.length > 0;
    },

    async getLinkedPatients(linkedUserId) {
      const { rows } = await pool.query(
        `SELECT u.id, u.full_name, u.phone, u.email, u.pairing_code, pl.relation_type, pl.relationship_label
         FROM patient_links pl
         JOIN users u ON u.id = pl.patient_id
         WHERE pl.linked_user_id = $1 AND pl.consent_granted = TRUE
         ORDER BY u.full_name ASC`,
        [linkedUserId]
      );
      return rows;
    },

    async getPatientCaregivers(patientId) {
      const { rows } = await pool.query(
        `SELECT u.id, u.full_name, u.phone, u.email, u.fcm_token, pl.relationship_label
         FROM patient_links pl
         JOIN users u ON u.id = pl.linked_user_id
         WHERE pl.patient_id = $1 AND pl.relation_type = 'caregiver' AND pl.consent_granted = TRUE`,
        [patientId]
      );
      return rows;
    },

    async getMedications(patientId) {
      const { rows } = await pool.query(
        `SELECT pm.*,
                COALESCE(
                  ARRAY_AGG(TO_CHAR(ms.scheduled_time, 'HH24:MI') ORDER BY ms.scheduled_time)
                  FILTER (WHERE ms.id IS NOT NULL),
                  ARRAY[]::TEXT[]
                ) AS schedule_times
         FROM patient_medications pm
         LEFT JOIN medication_schedules ms ON ms.medication_id = pm.id
         WHERE pm.patient_id = $1 AND pm.active = TRUE
         GROUP BY pm.id
         ORDER BY pm.created_at DESC`,
        [patientId]
      );
      return rows;
    },

    async getMedicationById(medicationId) {
      const { rows } = await pool.query(
        `SELECT pm.*,
                COALESCE(
                  ARRAY_AGG(TO_CHAR(ms.scheduled_time, 'HH24:MI') ORDER BY ms.scheduled_time)
                  FILTER (WHERE ms.id IS NOT NULL),
                  ARRAY[]::TEXT[]
                ) AS schedule_times
         FROM patient_medications pm
         LEFT JOIN medication_schedules ms ON ms.medication_id = pm.id
         WHERE pm.id = $1
         GROUP BY pm.id
         LIMIT 1`,
        [medicationId]
      );
      return rows[0] || null;
    },

    async createMedication(med) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query(
          `INSERT INTO patient_medications (
            patient_id, registered_by, name, dosage_label, units_per_dose,
            doses_per_day, friendly_indication
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *`,
          [
            med.patientId,
            med.registeredBy,
            med.name,
            med.dosageLabel,
            med.unitsPerDose,
            med.dosesPerDay,
            med.friendlyIndication || null,
          ]
        );
        const created = rows[0];
        for (const timeStr of med.scheduleTimes || []) {
          await client.query(
            `INSERT INTO medication_schedules (medication_id, scheduled_time)
             VALUES ($1, $2::time)
             ON CONFLICT (medication_id, scheduled_time) DO NOTHING`,
            [created.id, timeStr]
          );
        }
        await client.query('COMMIT');
        return { ...created, schedule_times: med.scheduleTimes || [] };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async getDoseLogsForDate(patientId, dateIso) {
      const { rows } = await pool.query(
        `SELECT * FROM dose_logs
         WHERE patient_id = $1
           AND scheduled_at >= $2::date
           AND scheduled_at < ($2::date + INTERVAL '1 day')`,
        [patientId, dateIso]
      );
      return rows;
    },

    async upsertDoseLog({ medicationId, patientId, scheduledAt, status, snoozedUntil }) {
      const confirmedAt = status === 'taken' ? new Date().toISOString() : null;
      const { rows } = await pool.query(
        `INSERT INTO dose_logs (medication_id, patient_id, scheduled_at, status, confirmed_at, snoozed_until)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (medication_id, scheduled_at)
         DO UPDATE SET status = EXCLUDED.status,
                       confirmed_at = COALESCE(EXCLUDED.confirmed_at, dose_logs.confirmed_at),
                       snoozed_until = EXCLUDED.snoozed_until
         RETURNING *`,
        [medicationId, patientId, scheduledAt, status, confirmedAt, snoozedUntil || null]
      );
      return rows[0];
    },

    async createRefill(refill) {
      const { rows } = await pool.query(
        `INSERT INTO refills (
          patient_id, medication_id, pharmacy_id, quantity_dispensed,
          dispensed_at, estimated_days, estimated_refill_date, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *`,
        [
          refill.patientId,
          refill.medicationId,
          refill.pharmacyId,
          refill.quantityDispensed,
          refill.dispensedAt,
          refill.estimatedDays,
          refill.estimatedRefillDate,
          refill.notes || null,
        ]
      );
      return rows[0];
    },

    async getPatientRefills(patientId) {
      const { rows } = await pool.query(
        `SELECT r.*, pm.name AS medication_name, pm.dosage_label,
                u.pharmacy_name, u.full_name AS pharmacy_contact_name
         FROM refills r
         JOIN patient_medications pm ON pm.id = r.medication_id
         JOIN users u ON u.id = r.pharmacy_id
         WHERE r.patient_id = $1
         ORDER BY r.estimated_refill_date ASC, r.created_at DESC`,
        [patientId]
      );
      return rows;
    },

    async getPharmacyUpcomingRefills(pharmacyId, maxDaysAhead = 14) {
      const { rows } = await pool.query(
        `SELECT r.*, pm.name AS medication_name, pm.dosage_label,
                p.full_name AS patient_name, p.phone AS patient_phone,
                ph.pharmacy_name
         FROM refills r
         JOIN patient_medications pm ON pm.id = r.medication_id
         JOIN users p ON p.id = r.patient_id
         JOIN users ph ON ph.id = r.pharmacy_id
         WHERE r.pharmacy_id = $1
           AND r.estimated_refill_date <= (CURRENT_DATE + ($2 || ' days')::INTERVAL)
         ORDER BY r.estimated_refill_date ASC`,
        [pharmacyId, String(maxDaysAhead)]
      );
      return rows;
    },

    async getPatientLinkedPharmacyId(patientId) {
      const { rows } = await pool.query(
        `SELECT linked_user_id FROM patient_links
         WHERE patient_id = $1 AND relation_type = 'pharmacy' AND consent_granted = TRUE
         ORDER BY created_at ASC LIMIT 1`,
        [patientId]
      );
      return rows[0]?.linked_user_id || null;
    },

    async findOpenRefillRequest(patientId, medicationId) {
      const { rows } = await pool.query(
        `SELECT * FROM refill_requests
         WHERE patient_id = $1 AND medication_id = $2 AND status IN ('pending', 'ready')
         LIMIT 1`,
        [patientId, medicationId]
      );
      return rows[0] || null;
    },

    async createRefillRequest({ patientId, medicationId, pharmacyId, requestedBy, notes }) {
      const { rows } = await pool.query(
        `INSERT INTO refill_requests (patient_id, medication_id, pharmacy_id, requested_by, notes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [patientId, medicationId, pharmacyId, requestedBy, notes || null]
      );
      return rows[0];
    },

    async getPatientRefillRequests(patientId) {
      const { rows } = await pool.query(
        `SELECT rr.*, pm.name AS medication_name, pm.dosage_label,
                u.pharmacy_name
         FROM refill_requests rr
         JOIN patient_medications pm ON pm.id = rr.medication_id
         JOIN users u ON u.id = rr.pharmacy_id
         WHERE rr.patient_id = $1
         ORDER BY rr.created_at DESC`,
        [patientId]
      );
      return rows;
    },

    async getPharmacyRefillRequests(pharmacyId) {
      const { rows } = await pool.query(
        `SELECT rr.*, pm.name AS medication_name, pm.dosage_label,
                p.full_name AS patient_name, p.phone AS patient_phone,
                ph.pharmacy_name
         FROM refill_requests rr
         JOIN patient_medications pm ON pm.id = rr.medication_id
         JOIN users p ON p.id = rr.patient_id
         JOIN users ph ON ph.id = rr.pharmacy_id
         WHERE rr.pharmacy_id = $1
         ORDER BY CASE rr.status WHEN 'pending' THEN 1 WHEN 'ready' THEN 2 ELSE 3 END,
                  rr.created_at DESC`,
        [pharmacyId]
      );
      return rows;
    },

    async updateRefillRequestStatus({ requestId, pharmacyId, status }) {
      const { rows } = await pool.query(
        `UPDATE refill_requests
         SET status = $1, updated_at = NOW()
         WHERE id = $2 AND pharmacy_id = $3
         RETURNING *`,
        [status, requestId, pharmacyId]
      );
      return rows[0] || null;
    },

    async getCatalog(pharmacyId) {
      const { rows } = await pool.query(
        `SELECT * FROM medication_catalog
         WHERE pharmacy_id = $1 OR pharmacy_id IS NULL
         ORDER BY name ASC`,
        [pharmacyId]
      );
      return rows;
    },

    async addCatalogItem({ pharmacyId, name, defaultDosage, friendlyIndication }) {
      const { rows } = await pool.query(
        `INSERT INTO medication_catalog (pharmacy_id, name, default_dosage, friendly_indication)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [pharmacyId, name, defaultDosage, friendlyIndication]
      );
      return rows[0];
    },

    async getAppointments(patientId) {
      const { rows } = await pool.query(
        `SELECT * FROM appointments
         WHERE patient_id = $1
         ORDER BY appointment_at ASC`,
        [patientId]
      );
      return rows;
    },

    async getHealthProfile(patientId) {
      const { rows } = await pool.query(
        'SELECT * FROM patient_health_profiles WHERE patient_id = $1 LIMIT 1',
        [patientId]
      );
      return rows[0] || null;
    },

    async upsertHealthProfile(patientId, profile) {
      const { rows } = await pool.query(
        `INSERT INTO patient_health_profiles (
          patient_id, blood_type, allergies, conditions,
          emergency_contact_name, emergency_contact_phone, primary_doctor, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        ON CONFLICT (patient_id)
        DO UPDATE SET
          blood_type = EXCLUDED.blood_type,
          allergies = EXCLUDED.allergies,
          conditions = EXCLUDED.conditions,
          emergency_contact_name = EXCLUDED.emergency_contact_name,
          emergency_contact_phone = EXCLUDED.emergency_contact_phone,
          primary_doctor = EXCLUDED.primary_doctor,
          updated_at = NOW()
        RETURNING *`,
        [
          patientId,
          profile.bloodType || null,
          profile.allergies || null,
          profile.conditions || null,
          profile.emergencyContactName || null,
          profile.emergencyContactPhone || null,
          profile.primaryDoctor || null,
        ]
      );
      return rows[0];
    },

    async getHealthVitals(patientId, limit = 15) {
      const { rows } = await pool.query(
        `SELECT * FROM health_vitals
         WHERE patient_id = $1
         ORDER BY measured_at DESC
         LIMIT $2`,
        [patientId, limit]
      );
      return rows;
    },

    async createHealthVital(vital) {
      const { rows } = await pool.query(
        `INSERT INTO health_vitals (
          patient_id, recorded_by, vital_type, systolic, diastolic,
          glucose_mg_dl, context_label, notes, measured_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          vital.patientId,
          vital.recordedBy,
          vital.vitalType,
          vital.systolic ?? null,
          vital.diastolic ?? null,
          vital.glucoseMgDl ?? null,
          vital.contextLabel || null,
          vital.notes || null,
          vital.measuredAt || new Date().toISOString(),
        ]
      );
      return rows[0];
    },

    async createAppointment(appt) {
      const { rows } = await pool.query(
        `INSERT INTO appointments (patient_id, created_by, title, doctor_name, location, appointment_at, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          appt.patientId,
          appt.createdBy,
          appt.title,
          appt.doctorName || null,
          appt.location || null,
          appt.appointmentAt,
          appt.notes || null,
        ]
      );
      return rows[0];
    },

    async getAllActivePatientsWithMeds() {
      const { rows } = await pool.query(`SELECT * FROM users WHERE role = 'patient'`);
      return rows;
    },

    async getPendingRefillAlerts(daysThreshold) {
      const { rows } = await pool.query(
        `SELECT r.*, pm.name AS medication_name, p.full_name AS patient_name, p.fcm_token
         FROM refills r
         JOIN patient_medications pm ON pm.id = r.medication_id
         JOIN users p ON p.id = r.patient_id
         WHERE r.estimated_refill_date <= (CURRENT_DATE + ($1 || ' days')::INTERVAL)
           AND r.estimated_refill_date >= CURRENT_DATE`,
        [String(daysThreshold)]
      );
      return rows;
    },

    async markRefillReminderSent(refillId, type) {
      const column = type === '2d' ? 'reminder_2d_sent_at' : 'reminder_5d_sent_at';
      await pool.query(`UPDATE refills SET ${column} = NOW() WHERE id = $1`, [refillId]);
    },

    async close() {
      await pool.end();
    },
  };
}
