import prisma from '../prisma.js';

export const assignRoutine = async (req, res) => {
  try {
    const { userId, startDate, endDate, title, restMinutes, exercises = [] } = req.body;

    const patient = await prisma.user.findUnique({ where: { id: userId, role: 'PATIENT' } });
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });

    // Build a routine with its exercises. We keep the payload flat (an array of exercises)
    // and Prisma groups them by routineId under the hood, keeping day-level structure.
    const routine = await prisma.routine.create({
      data: {
        userId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        title: title || null,
        restMinutes: restMinutes ? Number(restMinutes) : null,
        exercises: {
          create: exercises.map((ex) => ({
            day: ex.day || 'General',
            name: ex.name,
            reps: ex.reps,
            sets: ex.sets ? Number(ex.sets) : null,
            mediaUrl: ex.mediaUrl || null,
            videoUrl: ex.videoUrl || null,
            tips: ex.tips || null
          }))
        }
      },
      include: { exercises: true }
    });

    return res.status(201).json({ success: true, data: routine });
  } catch (error) {
    console.error('assignRoutine error', error);
    return res.status(500).json({ success: false, message: 'Failed to assign routine' });
  }
};

export const updateRoutine = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { startDate, endDate, title, restMinutes, exercises = [] } = req.body;

    const routine = await prisma.routine.findUnique({ where: { id }, include: { exercises: true } });
    if (!routine) return res.status(404).json({ success: false, message: 'Routine not found' });

    // Replace exercises to simplify client payload; avoids diffing nested arrays.
    await prisma.exercise.deleteMany({ where: { routineId: id } });

    const updated = await prisma.routine.update({
      where: { id },
      data: {
        startDate: startDate ? new Date(startDate) : routine.startDate,
        endDate: endDate ? new Date(endDate) : routine.endDate,
        title: title ?? routine.title,
        restMinutes: restMinutes !== undefined ? Number(restMinutes) : routine.restMinutes,
        exercises: {
          create: exercises.map((ex) => ({
            day: ex.day || 'General',
            name: ex.name,
            reps: ex.reps,
            sets: ex.sets ? Number(ex.sets) : null,
            mediaUrl: ex.mediaUrl || null,
            videoUrl: ex.videoUrl || null,
            tips: ex.tips || null
          }))
        }
      },
      include: { exercises: true }
    });

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.error('updateRoutine error', error);
    return res.status(500).json({ success: false, message: 'Failed to update routine' });
  }
};

export const deleteRoutine = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await prisma.routine.findUnique({ where: { id }, include: { exercises: true } });
    if (!existing) return res.status(404).json({ success: false, message: 'Routine not found' });

    // Fase 3 – Fix: borrar ExerciseLogs antes de Exercises para respetar FK
    const exerciseIds = existing.exercises.map((e) => e.id);
    if (exerciseIds.length) {
      await prisma.exerciseLog.deleteMany({ where: { exerciseId: { in: exerciseIds } } });
    }
    await prisma.exercise.deleteMany({ where: { routineId: id } });
    await prisma.routine.delete({ where: { id } });
    return res.json({ success: true, message: 'Routine deleted' });
  } catch (error) {
    console.error('deleteRoutine error', error);
    return res.status(500).json({ success: false, message: 'Failed to delete routine' });
  }
};

export const getRoutinesByUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const routines = await prisma.routine.findMany({
      where: { userId },
      include: { exercises: true },
      orderBy: { startDate: 'desc' }
    });

    return res.json({ success: true, data: routines });
  } catch (error) {
    console.error('getRoutinesByUser error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch routines' });
  }
};

export const getActiveRoutineByUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const now = new Date();
    const routine = await prisma.routine.findFirst({
      where: { userId, startDate: { lte: now }, endDate: { gte: now } },
      orderBy: { startDate: 'desc' },
      include: { exercises: true }
    });

    return res.json({ success: true, data: routine });
  } catch (error) {
    console.error('getActiveRoutineByUser error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch active routine' });
  }
};
