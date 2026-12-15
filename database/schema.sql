-- Esquema PostgreSQL para Cuídame (Supabase / PostgreSQL 15+)
-- Incluye entidades para Paciente, Cuidador, Farmacia, Tratamientos, Tomas, Surtidos y Citas.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Roles permitidos en la plataforma
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('patient', 'caregiver', 'pharmacy');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE dose_status AS ENUM ('pending', 'taken', 'snoozed', 'missed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. Usuarios (Pacientes, Cuidadores, Farmacias)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) UNIQUE,
    phone VARCHAR(30) UNIQUE,
    password_hash TEXT NOT NULL,
    role user_role NOT NULL,
    pharmacy_name VARCHAR(160),
    fcm_token TEXT,
    pairing_code CHAR(6) UNIQUE,
    pairing_code_expires_at TIMESTAMPTZ,
    consent_accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_contact_check CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

-- 2. Vínculos Paciente <-> Cuidador / Farmacia (con consentimiento)
CREATE TABLE IF NOT EXISTS patient_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    linked_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    relation_type user_role NOT NULL CHECK (relation_type IN ('caregiver', 'pharmacy')),
    relationship_label VARCHAR(60), -- ej. "Hija", "Farmacia Don Pedro"
    consent_granted BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (patient_id, linked_user_id, relation_type)
);

-- 3. Catálogo rápido de medicamentos frecuentes (agiliza el panel de farmacia)
CREATE TABLE IF NOT EXISTS medication_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pharmacy_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(140) NOT NULL,
    default_dosage VARCHAR(80) NOT NULL,       -- ej. "1 tableta (50 mg)"
    friendly_indication VARCHAR(180) NOT NULL, -- ej. "Para la presión - tomar en la mañana"
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tratamientos / Medicamentos activos del paciente
CREATE TABLE IF NOT EXISTS patient_medications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    registered_by UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(140) NOT NULL,
    dosage_label VARCHAR(80) NOT NULL,         -- ej. "1 pastilla"
    units_per_dose NUMERIC(6,2) NOT NULL DEFAULT 1 CHECK (units_per_dose > 0),
    doses_per_day INTEGER NOT NULL DEFAULT 1 CHECK (doses_per_day BETWEEN 1 AND 12),
    friendly_indication VARCHAR(200),          -- ej. "Para el azúcar, tomar con comida"
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4b. Horarios individuales por medicamento (cumple 1FN: un único valor atómico por fila)
CREATE TABLE IF NOT EXISTS medication_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medication_id UUID NOT NULL REFERENCES patient_medications(id) ON DELETE CASCADE,
    scheduled_time TIME NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (medication_id, scheduled_time)
);

-- 5. Registro diario de tomas (para adherencia y escalamiento al cuidador)
CREATE TABLE IF NOT EXISTS dose_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    medication_id UUID NOT NULL REFERENCES patient_medications(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scheduled_at TIMESTAMPTZ NOT NULL,
    status dose_status NOT NULL DEFAULT 'pending',
    confirmed_at TIMESTAMPTZ,
    snoozed_until TIMESTAMPTZ,
    caregiver_alerted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (medication_id, scheduled_at)
);

-- 6. Surtidos registrados por la farmacia (cálculo automático de resurtido)
CREATE TABLE IF NOT EXISTS refills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    medication_id UUID NOT NULL REFERENCES patient_medications(id) ON DELETE CASCADE,
    pharmacy_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    quantity_dispensed NUMERIC(8,2) NOT NULL CHECK (quantity_dispensed > 0),
    dispensed_at DATE NOT NULL DEFAULT CURRENT_DATE,
    estimated_days INTEGER NOT NULL CHECK (estimated_days >= 1),
    estimated_refill_date DATE NOT NULL,
    reminder_5d_sent_at TIMESTAMPTZ,
    reminder_2d_sent_at TIMESTAMPTZ,
    notes VARCHAR(240),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Solicitudes de resurtido enviadas por paciente/cuidador a la farmacia (estilo MyChart)
DO $$ BEGIN
    CREATE TYPE refill_request_status AS ENUM ('pending', 'ready', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS refill_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    medication_id UUID NOT NULL REFERENCES patient_medications(id) ON DELETE CASCADE,
    pharmacy_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status refill_request_status NOT NULL DEFAULT 'pending',
    notes VARCHAR(240),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Ficha médica básica del paciente (alergias, condiciones, contacto de emergencia)
CREATE TABLE IF NOT EXISTS patient_health_profiles (
    patient_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    blood_type VARCHAR(10),
    allergies VARCHAR(250),
    conditions VARCHAR(250),
    emergency_contact_name VARCHAR(120),
    emergency_contact_phone VARCHAR(30),
    primary_doctor VARCHAR(120),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Registro casero de signos vitales (presión arterial y glucosa)
DO $$ BEGIN
    CREATE TYPE vital_type AS ENUM ('blood_pressure', 'glucose');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS health_vitals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recorded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    vital_type vital_type NOT NULL,
    systolic INTEGER,
    diastolic INTEGER,
    glucose_mg_dl NUMERIC(6,2),
    context_label VARCHAR(60),
    notes VARCHAR(200),
    measured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Citas médicas
CREATE TABLE IF NOT EXISTS appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(140) NOT NULL,               -- ej. "Control de cardiología"
    doctor_name VARCHAR(120),
    location VARCHAR(180),
    appointment_at TIMESTAMPTZ NOT NULL,
    notes VARCHAR(250),
    reminder_sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_patient_medications_patient ON patient_medications(patient_id, active);
CREATE INDEX IF NOT EXISTS idx_dose_logs_patient_scheduled ON dose_logs(patient_id, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_refills_estimated_date ON refills(estimated_refill_date);
CREATE INDEX IF NOT EXISTS idx_refill_requests_pharmacy ON refill_requests(pharmacy_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_health_vitals_patient ON health_vitals(patient_id, measured_at DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_date ON appointments(patient_id, appointment_at);

-- ============================================================================
-- Políticas Row Level Security (RLS) para Supabase
-- Si la app consulta directo desde Supabase Auth o se habilita RLS:
-- ============================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE medication_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE dose_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE refills ENABLE ROW LEVEL SECURITY;
ALTER TABLE refill_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_health_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_vitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Nota: El backend Express usa la conexión de servicio / PostgreSQL directa y
-- aplica validación estricta por rol + patient_links en cada endpoint.
-- Si además se expone PostgREST en Supabase, estas políticas restringen el acceso:
CREATE POLICY "users_self_access" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "medications_authorized_read" ON patient_medications
    FOR SELECT USING (
        auth.uid() = patient_id
        OR EXISTS (
            SELECT 1 FROM patient_links pl
            WHERE pl.patient_id = patient_medications.patient_id
              AND pl.linked_user_id = auth.uid()
              AND pl.consent_granted = TRUE
        )
    );
