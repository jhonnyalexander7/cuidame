/**
 * Clasifica visualmente una medición casera de presión arterial o glucosa.
 * Nota: Es solo una referencia informativa visual, no un diagnóstico médico.
 */
export function evaluateVitalStatus(vital) {
  if (vital.vital_type === 'blood_pressure') {
    const sys = Number(vital.systolic);
    const dia = Number(vital.diastolic);
    if (sys >= 140 || dia >= 90) {
      return { level: 'attention', label: 'Presión elevada (consultar médico)' };
    }
    if (sys <= 90 || dia <= 60) {
      return { level: 'attention', label: 'Presión baja (vigilar síntomas)' };
    }
    return { level: 'normal', label: 'En rango habitual' };
  }

  if (vital.vital_type === 'glucose') {
    const val = Number(vital.glucose_mg_dl);
    if (val >= 180) {
      return { level: 'attention', label: 'Glucosa alta (consultar médico)' };
    }
    if (val < 70) {
      return { level: 'attention', label: 'Glucosa baja (atención inmediata)' };
    }
    return { level: 'normal', label: 'En rango habitual' };
  }

  return { level: 'normal', label: 'Registrado' };
}
