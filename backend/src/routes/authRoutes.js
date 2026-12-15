import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { requireAuth, signAuthToken } from '../middleware/auth.js';
import { generatePairingCode } from '../services/scheduleService.js';

function serializeUser(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    pharmacyName: user.pharmacy_name,
    pairingCode: user.pairing_code || null,
  };
}

export function createAuthRoutes(store) {
  const router = Router();

  router.post('/auth/register', async (req, res, next) => {
    try {
      const { fullName, email, phone, password, role, pharmacyName } = req.body;
      if (!fullName || !password || !['patient', 'caregiver', 'pharmacy'].includes(role)) {
        return res.status(400).json({ error: 'Datos de registro inválidos' });
      }
      if (!email && !phone) {
        return res.status(400).json({ error: 'Debes indicar correo o teléfono' });
      }

      const contact = email || phone;
      const existing = await store.findUserByContact(contact);
      if (existing) {
        return res.status(409).json({ error: 'Ya existe una cuenta con ese correo o teléfono' });
      }

      const passwordHash = await bcrypt.hash(password, 8);
      const pairingCode = role === 'patient' ? generatePairingCode() : null;

      const user = await store.createUser({
        fullName,
        email,
        phone,
        passwordHash,
        role,
        pharmacyName,
        pairingCode,
      });

      return res.status(201).json({
        token: signAuthToken(user),
        user: serializeUser(user),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/auth/login', async (req, res, next) => {
    try {
      const { contact, password } = req.body;
      if (!contact || !password) {
        return res.status(400).json({ error: 'Correo/teléfono y contraseña requeridos' });
      }

      const user = await store.findUserByContact(String(contact).trim());
      if (!user) {
        return res.status(401).json({ error: 'Credenciales incorrectas' });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Credenciales incorrectas' });
      }

      return res.json({
        token: signAuthToken(user),
        user: serializeUser(user),
      });
    } catch (err) {
      return next(err);
    }
  });

  // Acceso rápido para adultos mayores mediante código de vinculación de 6 caracteres
  router.post('/auth/pair-login', async (req, res, next) => {
    try {
      const { pairingCode } = req.body;
      if (!pairingCode) {
        return res.status(400).json({ error: 'Código de vinculación requerido' });
      }

      const patient = await store.findPatientByPairingCode(String(pairingCode).trim());
      if (!patient) {
        return res.status(404).json({ error: 'Código de vinculación inválido o expirado' });
      }

      return res.json({
        token: signAuthToken(patient),
        user: serializeUser(patient),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/auth/fcm-token', requireAuth, async (req, res, next) => {
    try {
      const { fcmToken } = req.body;
      if (!fcmToken) {
        return res.status(400).json({ error: 'fcmToken requerido' });
      }
      await store.updateUserFcmToken(req.user.id, fcmToken);
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/links', requireAuth, async (req, res, next) => {
    try {
      if (!['caregiver', 'pharmacy'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Solo cuidadores o farmacias pueden vincular pacientes' });
      }
      const { pairingCode, relationshipLabel } = req.body;
      if (!pairingCode) {
        return res.status(400).json({ error: 'Código del paciente requerido' });
      }

      const patient = await store.findPatientByPairingCode(String(pairingCode).trim());
      if (!patient) {
        return res.status(404).json({ error: 'No se encontró un paciente con ese código' });
      }

      const link = await store.upsertPatientLink({
        patientId: patient.id,
        linkedUserId: req.user.id,
        relationType: req.user.role,
        relationshipLabel,
      });

      return res.status(201).json({
        link,
        patient: serializeUser(patient),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/links/patients', requireAuth, async (req, res, next) => {
    try {
      if (req.user.role === 'patient') {
        const self = await store.findUserById(req.user.id);
        return res.json({ patients: self ? [serializeUser(self)] : [] });
      }
      const patients = await store.getLinkedPatients(req.user.id);
      return res.json({ patients });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
