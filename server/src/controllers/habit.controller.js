/**
 * Fase 4 – Plan Semanal Inteligente (micro-hábitos)
 *
 * Endpoints:
 *  GET    /api/habits/patient/:id        → lista hábitos activos de un paciente
 *  POST   /api/habits                    → crea hábito (ADMIN)
 *  PATCH  /api/habits/:id               → activa/desactiva hábito (ADMIN)
 *  DELETE /api/habits/:id               → elimina hábito (ADMIN)
 *  POST   /api/habits/:id/log           → el paciente registra cumplimiento del día
 *  GET    /api/habits/:id/log           → historial de logs del hábito
 *  GET    /api/habits/patient/:id/today → hábitos de hoy con estado completed/pending
 */

import prisma from '../prisma.js';

const toDateStr = (d) => d.toISOString().split('T')[0];

// ── ADMIN: crear hábito para un paciente ─────────────────────────────────────
export const createHabit = async (req, res) => {
  try {
    const { userId, title, description, icon, targetDays } = req.body;
    if (!userId || !title) {
      return res.status(400).json({ success: false, message: 'userId y title son requeridos' });
    }

    const patient = await prisma.user.findUnique({ where: { id: Number(userId), role: 'PATIENT' } });
    if (!patient) return res.status(404).json({ success: false, message: 'Paciente no encontrado' });

    const habit = await prisma.habit.create({
      data: {
        userId: Number(userId),
        title,
        description: description || null,
        icon: icon || null,
        targetDays: targetDays ? Number(targetDays) : 7
      }
    });

    return res.status(201).json({ success: true, data: habit });
  } catch (error) {
    console.error('createHabit error', error);
    return res.status(500).json({ success: false, message: 'No se pudo crear el hábito' });
  }
};

// ── ADMIN: activar/desactivar hábito ─────────────────────────────────────────
export const updateHabit = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, description, icon, targetDays, isActive } = req.body;

    const existing = await prisma.habit.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Hábito no encontrado' });

    const habit = await prisma.habit.update({
      where: { id },
      data: {
        title: title ?? existing.title,
        description: description !== undefined ? description : existing.description,
        icon: icon !== undefined ? icon : existing.icon,
        targetDays: targetDays !== undefined ? Number(targetDays) : existing.targetDays,
        isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive
      }
    });

    return res.json({ success: true, data: habit });
  } catch (error) {
    console.error('updateHabit error', error);
    return res.status(500).json({ success: false, message: 'No se pudo actualizar el hábito' });
  }
};

// ── ADMIN: eliminar hábito ────────────────────────────────────────────────────
export const deleteHabit = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.habit.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Hábito no encontrado' });

    await prisma.habitLog.deleteMany({ where: { habitId: id } });
    await prisma.habit.delete({ where: { id } });

    return res.json({ success: true, message: 'Hábito eliminado' });
  } catch (error) {
    console.error('deleteHabit error', error);
    return res.status(500).json({ success: false, message: 'No se pudo eliminar el hábito' });
  }
};

// ── Listar hábitos de un paciente ─────────────────────────────────────────────
export const getHabitsByPatient = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);

    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const habits = await prisma.habit.findMany({
      where: { userId, isActive: true },
      include: {
        logs: {
          orderBy: { date: 'desc' },
          take: 30
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    return res.json({ success: true, data: habits });
  } catch (error) {
    console.error('getHabitsByPatient error', error);
    return res.status(500).json({ success: false, message: 'No se pudieron obtener los hábitos' });
  }
};

// ── Hábitos de hoy: muestra cuáles ya completó el paciente hoy ───────────────
export const getTodayHabits = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);

    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const todayStr = toDateStr(new Date());
    const startOfToday = new Date(`${todayStr}T00:00:00.000Z`);
    const endOfToday = new Date(`${todayStr}T23:59:59.999Z`);

    const habits = await prisma.habit.findMany({
      where: { userId, isActive: true },
      include: {
        logs: {
          where: { date: { gte: startOfToday, lte: endOfToday } }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    const data = habits.map((h) => ({
      id: h.id,
      title: h.title,
      description: h.description,
      icon: h.icon,
      targetDays: h.targetDays,
      completedToday: h.logs.length > 0,
      logId: h.logs[0]?.id ?? null
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.error('getTodayHabits error', error);
    return res.status(500).json({ success: false, message: 'No se pudieron obtener los hábitos de hoy' });
  }
};

// ── PATIENT: registrar cumplimiento del hábito (un log por día) ──────────────
export const logHabit = async (req, res) => {
  try {
    const habitId = parseInt(req.params.id, 10);
    const { note, date } = req.body;

    const habit = await prisma.habit.findUnique({ where: { id: habitId } });
    if (!habit) return res.status(404).json({ success: false, message: 'Hábito no encontrado' });

    // Solo el dueño del hábito o el admin puede registrar
    if (req.user.role !== 'ADMIN' && req.user.id !== habit.userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const logDate = date ? new Date(date) : new Date();
    const dateStr = toDateStr(logDate);
    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

    // Prevenir duplicados en el mismo día
    const existing = await prisma.habitLog.findFirst({
      where: { habitId, date: { gte: startOfDay, lte: endOfDay } }
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Ya registraste este hábito hoy' });
    }

    const log = await prisma.habitLog.create({
      data: { habitId, note: note || null, date: logDate }
    });

    return res.status(201).json({ success: true, data: log });
  } catch (error) {
    console.error('logHabit error', error);
    return res.status(500).json({ success: false, message: 'No se pudo registrar el hábito' });
  }
};

// ── PATIENT: desmarcar hábito del día (eliminar el log de hoy) ───────────────
export const unlogHabit = async (req, res) => {
  try {
    const logId = parseInt(req.params.logId, 10);

    const log = await prisma.habitLog.findUnique({ where: { id: logId }, include: { habit: true } });
    if (!log) return res.status(404).json({ success: false, message: 'Log no encontrado' });

    if (req.user.role !== 'ADMIN' && req.user.id !== log.habit.userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await prisma.habitLog.delete({ where: { id: logId } });

    return res.json({ success: true, message: 'Log eliminado' });
  } catch (error) {
    console.error('unlogHabit error', error);
    return res.status(500).json({ success: false, message: 'No se pudo eliminar el log' });
  }
};

// ── Historial de logs de un hábito (últimos 30 días) ─────────────────────────
export const getHabitLogs = async (req, res) => {
  try {
    const habitId = parseInt(req.params.id, 10);

    const habit = await prisma.habit.findUnique({ where: { id: habitId } });
    if (!habit) return res.status(404).json({ success: false, message: 'Hábito no encontrado' });

    if (req.user.role !== 'ADMIN' && req.user.id !== habit.userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const logs = await prisma.habitLog.findMany({
      where: { habitId, date: { gte: thirtyDaysAgo } },
      orderBy: { date: 'asc' }
    });

    return res.json({ success: true, data: logs });
  } catch (error) {
    console.error('getHabitLogs error', error);
    return res.status(500).json({ success: false, message: 'No se pudo obtener el historial' });
  }
};
