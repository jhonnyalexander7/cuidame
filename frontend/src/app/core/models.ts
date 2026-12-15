export type UserRole = 'patient' | 'caregiver' | 'pharmacy';

export interface AuthUser {
  id: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  role: UserRole;
  pharmacyName?: string | null;
  pairingCode?: string | null;
}

export interface DoseItem {
  medicationId: string;
  medicationName: string;
  dosageLabel: string;
  friendlyIndication: string;
  scheduledTime: string;
  scheduledAt: string;
  status: 'pending' | 'taken' | 'snoozed' | 'missed';
  confirmedAt: string | null;
  snoozedUntil: string | null;
  minutesLate: number;
}

export interface PatientMedication {
  id: string;
  patient_id: string;
  name: string;
  dosage_label: string;
  units_per_dose: number;
  doses_per_day: number;
  schedule_times: string[];
  friendly_indication?: string;
}

export interface RefillRecord {
  id: string;
  patient_id: string;
  medication_id: string;
  medication_name: string;
  dosage_label?: string;
  patient_name?: string;
  patient_phone?: string;
  pharmacy_name?: string;
  quantity_dispensed: number;
  dispensed_at: string;
  estimated_days: number;
  estimated_refill_date: string;
  daysRemaining: number;
  whatsappUrl?: string | null;
}

export type RefillRequestStatus = 'pending' | 'ready' | 'completed' | 'cancelled';

export interface RefillRequestRecord {
  id: string;
  patient_id: string;
  medication_id: string;
  pharmacy_id: string;
  medication_name: string;
  dosage_label?: string;
  patient_name?: string;
  patient_phone?: string;
  pharmacy_name?: string;
  status: RefillRequestStatus;
  notes?: string | null;
  whatsappReadyUrl?: string | null;
  created_at: string;
}

export interface AppointmentRecord {
  id: string;
  patient_id: string;
  title: string;
  doctor_name?: string;
  location?: string;
  appointment_at: string;
  notes?: string;
}

export interface PatientTodayResponse {
  date: string;
  patient: { id: string; fullName: string; pairingCode?: string } | null;
  schedule: DoseItem[];
  medications: PatientMedication[];
  refills: RefillRecord[];
  refillRequests?: RefillRequestRecord[];
  appointments: AppointmentRecord[];
}

export interface LinkedPatient {
  id: string;
  full_name: string;
  phone?: string;
  email?: string;
  pairing_code?: string;
  relationship_label?: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  default_dosage: string;
  friendly_indication: string;
}
