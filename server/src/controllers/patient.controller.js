import bcrypt from 'bcryptjs';
import prisma from '../prisma.js';

// Fase 3 – nunca exponer password en respuestas
const safeUser = (user) => {
  const { password, ...rest } = user;
  return rest;
};

const isValidBirthDate = (dateStr) => {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  const now = new Date();
  if (Number.isNaN(date.getTime()) || date > now) return false;
  const ageDiff = now.getFullYear() - date.getFullYear();
  const monthDiff = now.getMonth() - date.getMonth();
  const dayDiff = now.getDate() - date.getDate();
  const age = monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? ageDiff - 1 : ageDiff;
  return age >= 13;
};

export const getPatients = async (req, res) => {
  try {
    const patients = await prisma.user.findMany({
      where: { role: 'PATIENT' },
      include: { clinicalData: true }
    });
    return res.json({ success: true, data: patients.map(safeUser) });
  } catch (error) {
    console.error('getPatients error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch patients' });
  }
};

export const getPatientById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (req.user.role !== 'ADMIN' && req.user.id !== id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const patient = await prisma.user.findUnique({
      where: { id },
      include: {
        clinicalData: true,
        routines: { include: { exercises: true } },
        measurements: true
      }
    });

    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
    return res.json({ success: true, data: safeUser(patient) });
  } catch (error) {
    console.error('getPatientById error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch patient' });
  }
};

const generateTempPassword = () => Math.random().toString(36).slice(-10);

export const createPatient = async (req, res) => {
  try {
    const { email, password, name, clinicalData, birthDate } = req.body;
    if (!email || !name || !birthDate) {
      return res.status(400).json({ success: false, message: 'Email, name and birthDate are required' });
    }

    if (!isValidBirthDate(birthDate)) {
      return res.status(400).json({ success: false, message: 'Birth date is invalid (must be 13+ years and not in the future)' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User already exists' });
    }

    const plainPassword = password || generateTempPassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 12);
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        birthDate: new Date(birthDate),
        role: 'PATIENT',
        clinicalData: clinicalData
          ? {
              create: {
                weight: clinicalData.weight || 0,
                height: clinicalData.height || 0,
                injuries: clinicalData.injuries || null,
                goals: clinicalData.goals || null
              }
            }
          : undefined
      },
      include: { clinicalData: true }
    });

    return res.status(201).json({
      success: true,
      data: { ...safeUser(newUser), generatedPassword: password ? undefined : plainPassword }
    });
  } catch (error) {
    console.error('createPatient error', error);
    return res.status(500).json({ success: false, message: 'Failed to create patient' });
  }
};

export const updatePatient = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { email, name, role, password, birthDate } = req.body;

    const data = {};
    if (email) data.email = email;
    if (name) data.name = name;
    if (role) data.role = role;
    if (password) data.password = await bcrypt.hash(password, 12);
    if (birthDate) {
      if (!isValidBirthDate(birthDate)) {
        return res.status(400).json({ success: false, message: 'Birth date is invalid (must be 13+ years and not in the future)' });
      }
      data.birthDate = new Date(birthDate);
    }

    const updated = await prisma.user.update({ where: { id }, data });
    return res.json({ success: true, data: safeUser(updated) });
  } catch (error) {
    console.error('updatePatient error', error);
    return res.status(500).json({ success: false, message: 'Failed to update patient' });
  }
};

// Fase 3 – Fix: cascade delete completo en orden correcto para evitar FK violations
export const deletePatient = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    // Obtener IDs de rutinas para poder borrar ExerciseLogs
    const routines = await prisma.routine.findMany({ where: { userId: id } });
    const routineIds = routines.map((r) => r.id);

    if (routineIds.length) {
      const exercises = await prisma.exercise.findMany({ where: { routineId: { in: routineIds } } });
      const exerciseIds = exercises.map((e) => e.id);
      if (exerciseIds.length) {
        await prisma.exerciseLog.deleteMany({ where: { exerciseId: { in: exerciseIds } } });
      }
      await prisma.exercise.deleteMany({ where: { routineId: { in: routineIds } } });
    }

    await prisma.routine.deleteMany({ where: { userId: id } });
    await prisma.cardioLog.deleteMany({ where: { userId: id } });
    await prisma.appointment.deleteMany({ where: { userId: id } });
    await prisma.measurement.deleteMany({ where: { userId: id } });
    await prisma.clinicalRecord.deleteMany({ where: { userId: id } });
    await prisma.clinicalData.deleteMany({ where: { userId: id } });
    await prisma.habitLog.deleteMany({ where: { habit: { userId: id } } });
    await prisma.habit.deleteMany({ where: { userId: id } });
    await prisma.message.deleteMany({ where: { OR: [{ senderId: id }, { receiverId: id }] } });
    await prisma.user.delete({ where: { id } });

    return res.json({ success: true, message: 'Patient deleted' });
  } catch (error) {
    console.error('deletePatient error', error);
    return res.status(500).json({ success: false, message: 'Failed to delete patient' });
  }
};

export const upsertClinicalData = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { weight, height, injuries, goals } = req.body;

    const userExists = await prisma.user.findUnique({ where: { id, role: 'PATIENT' } });
    if (!userExists) return res.status(404).json({ success: false, message: 'Patient not found' });

    const data = { weight, height, injuries, goals, userId: id };
    const clinical = await prisma.clinicalData.upsert({
      where: { userId: id },
      create: data,
      update: { weight, height, injuries, goals }
    });

    return res.json({ success: true, data: clinical });
  } catch (error) {
    console.error('upsertClinicalData error', error);
    return res.status(500).json({ success: false, message: 'Failed to save clinical data' });
  }
};

export const getClinicalData = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (req.user.role !== 'ADMIN' && req.user.id !== id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const clinical = await prisma.clinicalData.findUnique({ where: { userId: id } });
    if (!clinical) return res.status(404).json({ success: false, message: 'Clinical data not found' });
    return res.json({ success: true, data: clinical });
  } catch (error) {
    console.error('getClinicalData error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch clinical data' });
  }
};
