-- ============================================================================
-- Cuídame (ISW-411 — Semana 4)
-- Script de datos de prueba (mínimo 3 registros por cada tabla) + consultas de verificación
-- Ejecutar DESPUÉS de database/schema.sql en PostgreSQL / Supabase SQL Editor.
-- ============================================================================

-- 1. Usuarios (5 registros: 2 pacientes, 2 cuidadores, 1 farmacia)
INSERT INTO users (id, full_name, email, phone, password_hash, role, pharmacy_name, pairing_code, consent_accepted_at)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Doña Carmen Pérez', 'carmen@cuidame.do', '8095550101', '$2a$08$demoHashCuidame2026', 'patient', NULL, 'CARMEN', NOW()),
  ('11111111-1111-4111-8111-111111111112', 'Don Ramón Valdez', 'ramon@cuidame.do', '8095550104', '$2a$08$demoHashCuidame2026', 'patient', NULL, 'RAMON9', NOW()),
  ('22222222-2222-4222-8222-222222222222', 'Laura Pérez (Hija)', 'laura@cuidame.do', '8095550102', '$2a$08$demoHashCuidame2026', 'caregiver', NULL, NULL, NOW()),
  ('22222222-2222-4222-8222-222222222223', 'Carlos Valdez (Hijo)', 'carlos@cuidame.do', '8295550105', '$2a$08$demoHashCuidame2026', 'caregiver', NULL, NULL, NOW()),
  ('33333333-3333-4333-8333-333333333333', 'Pedro Martínez', 'farmacia@cuidame.do', '8095550103', '$2a$08$demoHashCuidame2026', 'pharmacy', 'Farmacia Don Pedro', NULL, NOW())
ON CONFLICT (id) DO NOTHING;

-- 2. Vínculos Paciente <-> Cuidador / Farmacia (4 registros)
INSERT INTO patient_links (id, patient_id, linked_user_id, relation_type, relationship_label, consent_granted)
VALUES
  ('aaaaaaaa-0001-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'caregiver', 'Hija', TRUE),
  ('aaaaaaaa-0001-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'pharmacy', 'Farmacia Don Pedro', TRUE),
  ('aaaaaaaa-0001-4000-8000-000000000003', '11111111-1111-4111-8111-111111111112', '22222222-2222-4222-8222-222222222223', 'caregiver', 'Hijo', TRUE),
  ('aaaaaaaa-0001-4000-8000-000000000004', '11111111-1111-4111-8111-111111111112', '33333333-3333-4333-8333-333333333333', 'pharmacy', 'Farmacia Don Pedro', TRUE)
ON CONFLICT (patient_id, linked_user_id, relation_type) DO NOTHING;

-- 3. Catálogo de medicamentos frecuentes (3 registros)
INSERT INTO medication_catalog (id, pharmacy_id, name, default_dosage, friendly_indication)
VALUES
  ('bbbbbbbb-0001-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'Losartán 50 mg', '1 tableta', 'Para la presión — tomar en la mañana'),
  ('bbbbbbbb-0001-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'Metformina 850 mg', '1 tableta', 'Para el azúcar — tomar después de comer'),
  ('bbbbbbbb-0001-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', 'Atorvastatina 20 mg', '1 tableta', 'Para el colesterol — tomar en la noche')
ON CONFLICT (id) DO NOTHING;

-- 4. Medicamentos activos de pacientes (3 registros)
INSERT INTO patient_medications (id, patient_id, registered_by, name, dosage_label, units_per_dose, doses_per_day, friendly_indication, active)
VALUES
  ('44444444-4444-4444-8444-444444444441', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Losartán 50 mg', '1 tableta', 1, 1, 'Para la presión — tomar en la mañana', TRUE),
  ('44444444-4444-4444-8444-444444444442', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', 'Metformina 850 mg', '1 tableta', 1, 2, 'Para el azúcar — tomar después de comer', TRUE),
  ('44444444-4444-4444-8444-444444444443', '11111111-1111-4111-8111-111111111112', '33333333-3333-4333-8333-333333333333', 'Atorvastatina 20 mg', '1 tableta', 1, 1, 'Para el colesterol — tomar antes de dormir', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 5. Horarios normalizados por medicamento - 1FN (4 registros)
INSERT INTO medication_schedules (id, medication_id, scheduled_time)
VALUES
  ('cccccccc-0001-4000-8000-000000000001', '44444444-4444-4444-8444-444444444441', '08:00:00'),
  ('cccccccc-0001-4000-8000-000000000002', '44444444-4444-4444-8444-444444444442', '08:30:00'),
  ('cccccccc-0001-4000-8000-000000000003', '44444444-4444-4444-8444-444444444442', '20:00:00'),
  ('cccccccc-0001-4000-8000-000000000004', '44444444-4444-4444-8444-444444444443', '21:00:00')
ON CONFLICT (medication_id, scheduled_time) DO NOTHING;

-- 6. Registro de tomas (3 registros)
INSERT INTO dose_logs (id, medication_id, patient_id, scheduled_at, status, confirmed_at)
VALUES
  ('dddddddd-0001-4000-8000-000000000001', '44444444-4444-4444-8444-444444444441', '11111111-1111-4111-8111-111111111111', DATE_TRUNC('day', NOW()) + INTERVAL '8 hours', 'taken', NOW()),
  ('dddddddd-0001-4000-8000-000000000002', '44444444-4444-4444-8444-444444444442', '11111111-1111-4111-8111-111111111111', DATE_TRUNC('day', NOW()) + INTERVAL '8 hours 30 minutes', 'taken', NOW()),
  ('dddddddd-0001-4000-8000-000000000003', '44444444-4444-4444-8444-444444444443', '11111111-1111-4111-8111-111111111112', DATE_TRUNC('day', NOW()) + INTERVAL '21 hours', 'pending', NULL)
ON CONFLICT (medication_id, scheduled_at) DO NOTHING;

-- 7. Surtidos registrados por la farmacia (3 registros)
INSERT INTO refills (id, patient_id, medication_id, pharmacy_id, quantity_dispensed, dispensed_at, estimated_days, estimated_refill_date, notes)
VALUES
  ('eeeeeeee-0001-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444441', '33333333-3333-4333-8333-333333333333', 30, CURRENT_DATE - 27, 30, CURRENT_DATE + 3, 'Surtido mensual'),
  ('eeeeeeee-0001-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444442', '33333333-3333-4333-8333-333333333333', 60, CURRENT_DATE - 20, 30, CURRENT_DATE + 10, 'Caja de 60 tabletas'),
  ('eeeeeeee-0001-4000-8000-000000000003', '11111111-1111-4111-8111-111111111112', '44444444-4444-4444-8444-444444444443', '33333333-3333-4333-8333-333333333333', 30, CURRENT_DATE - 25, 30, CURRENT_DATE + 5, 'Control mensual')
ON CONFLICT (id) DO NOTHING;

-- 8. Solicitudes de resurtido (3 registros)
INSERT INTO refill_requests (id, patient_id, medication_id, pharmacy_id, requested_by, status, notes)
VALUES
  ('ffffffff-0001-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444441', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'ready', 'Pasa su hija Laura en la tarde'),
  ('ffffffff-0001-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '44444444-4444-4444-8444-444444444442', '33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222', 'pending', 'Solicitado por cuidadora'),
  ('ffffffff-0001-4000-8000-000000000003', '11111111-1111-4111-8111-111111111112', '44444444-4444-4444-8444-444444444443', '33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222223', 'completed', 'Entregado en mostrador')
ON CONFLICT (id) DO NOTHING;

-- 9. Fichas médicas básicas (3 registros, incluyendo cuenta demo adicional o 2 pacientes + perfil)
INSERT INTO users (id, full_name, email, phone, password_hash, role, pairing_code, consent_accepted_at)
VALUES ('11111111-1111-4111-8111-111111111113', 'Doña María Altagracia', 'maria@cuidame.do', '8495550106', '$2a$08$demoHashCuidame2026', 'patient', 'MARIA7', NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO patient_health_profiles (patient_id, blood_type, allergies, conditions, emergency_contact_name, emergency_contact_phone, primary_doctor)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'O+', 'Penicilina', 'Hipertensión arterial, Diabetes tipo 2', 'Laura Pérez (Hija)', '8095550102', 'Dra. Gómez'),
  ('11111111-1111-4111-8111-111111111112', 'A+', 'Ninguna conocida', 'Dislipidemia', 'Carlos Valdez (Hijo)', '8295550105', 'Dr. Mejía'),
  ('11111111-1111-4111-8111-111111111113', 'O-', 'Sulfas', 'Hipertensión arterial', 'Pedro Martínez', '8095550103', 'Dra. Gómez')
ON CONFLICT (patient_id) DO NOTHING;

-- 10. Mediciones caseras de presión y glucosa (3 registros)
INSERT INTO health_vitals (id, patient_id, recorded_by, vital_type, systolic, diastolic, glucose_mg_dl, context_label, notes)
VALUES
  ('99999999-0001-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'blood_pressure', 128, 82, NULL, 'En reposo (mañana)', 'Sin mareos'),
  ('99999999-0001-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'glucose', NULL, NULL, 118, 'En ayunas', 'Antes del desayuno'),
  ('99999999-0001-4000-8000-000000000003', '11111111-1111-4111-8111-111111111112', '22222222-2222-4222-8222-222222222223', 'blood_pressure', 134, 86, NULL, 'En la tarde', 'Después de caminar')
ON CONFLICT (id) DO NOTHING;

-- 11. Citas médicas (3 registros)
INSERT INTO appointments (id, patient_id, created_by, title, doctor_name, location, appointment_at, notes)
VALUES
  ('77777777-0001-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'Control de Cardiología', 'Dra. Gómez', 'Centro Médico Popular, Piso 2', NOW() + INTERVAL '10 days', 'Llevar lista de medicamentos actuales'),
  ('77777777-0001-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'Laboratorio de Glucosa (A1C)', 'Lic. Rosario', 'Laboratorio Referencia', NOW() + INTERVAL '14 days', 'Ir en ayunas'),
  ('77777777-0001-4000-8000-000000000003', '11111111-1111-4111-8111-111111111112', '22222222-2222-4222-8222-222222222223', 'Revisión Medicina Interna', 'Dr. Mejía', 'Clínica Corominas', NOW() + INTERVAL '7 days', 'Llevar registro de presión')
ON CONFLICT (id) DO NOTHING;

-- Consultas de verificación
SELECT 'users' AS tabla, COUNT(*) AS total FROM users
UNION ALL SELECT 'patient_links', COUNT(*) FROM patient_links
UNION ALL SELECT 'medication_catalog', COUNT(*) FROM medication_catalog
UNION ALL SELECT 'patient_medications', COUNT(*) FROM patient_medications
UNION ALL SELECT 'medication_schedules', COUNT(*) FROM medication_schedules
UNION ALL SELECT 'dose_logs', COUNT(*) FROM dose_logs
UNION ALL SELECT 'refills', COUNT(*) FROM refills
UNION ALL SELECT 'refill_requests', COUNT(*) FROM refill_requests
UNION ALL SELECT 'patient_health_profiles', COUNT(*) FROM patient_health_profiles
UNION ALL SELECT 'health_vitals', COUNT(*) FROM health_vitals
UNION ALL SELECT 'appointments', COUNT(*) FROM appointments;
