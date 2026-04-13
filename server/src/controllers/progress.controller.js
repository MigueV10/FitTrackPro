import prisma from '../prisma.js';

const RPE_MAP = {
  10: { rir: 0, label: 'Máximo esfuerzo' },
  9.5: { rir: 1, label: 'Esfuerzo casi máximo' },
  9: { rir: 1, label: 'Extremadamente intenso' },
  8.5: { rir: 2, label: 'Muy intenso' },
  8: { rir: 2, label: 'Intenso' },
  7.5: { rir: 3, label: 'Moderadamente difícil' },
  7: { rir: 3, label: 'Esfuerzo moderado' },
  6: { rir: 5, label: 'Cómodo' },
  5: { rir: 5, label: 'Cómodo' },
  4: { rir: 7, label: 'Fácil' },
  3: { rir: 7, label: 'Fácil' },
  2: { rir: 7, label: 'Fácil' },
  1: { rir: 7, label: 'Fácil' }
};

// Fase 3 – Fix: sincronizar tipos de cardio con el frontend
const CARDIO_TYPES = [
  'eliptica',
  'caminadora',
  'remo',
  'bicicleta',
  'escaladora',
  'natacion',
  'caminata',
  'trote',
  'ciclismo'
];

// Guarda un registro de carga (peso/reps) para un ejercicio específico
export const addExerciseLog = async (req, res) => {
  try {
    const { exerciseId, weight, reps, date, rpe } = req.body;
    if (!exerciseId || weight === undefined || reps === undefined || rpe === undefined) {
      return res.status(400).json({ success: false, message: 'exerciseId, weight, reps y rpe son requeridos' });
    }

    const numericRpe = Number(rpe);
    if (!Object.prototype.hasOwnProperty.call(RPE_MAP, numericRpe)) {
      return res.status(400).json({ success: false, message: 'RPE no válido' });
    }

    const exercise = await prisma.exercise.findUnique({ where: { id: Number(exerciseId) }, include: { routine: true } });
    if (!exercise) return res.status(404).json({ success: false, message: 'Ejercicio no encontrado' });

    if (req.user.role !== 'ADMIN' && req.user.id !== exercise.routine.userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const log = await prisma.exerciseLog.create({
      data: {
        exerciseId: Number(exerciseId),
        weight: Number(weight),
        reps: Number(reps),
        rpe: numericRpe,
        rir: RPE_MAP[numericRpe].rir,
        date: date ? new Date(date) : new Date()
      }
    });

    return res.status(201).json({ success: true, data: log });
  } catch (error) {
    console.error('addExerciseLog error', error);
    return res.status(500).json({ success: false, message: 'No se pudo registrar el progreso' });
  }
};

// Obtiene historial de cargas para un ejercicio
export const getExerciseLogs = async (req, res) => {
  try {
    const exerciseId = Number(req.params.exerciseId);
    const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId }, include: { routine: true } });
    if (!exercise) return res.status(404).json({ success: false, message: 'Ejercicio no encontrado' });

    if (req.user.role !== 'ADMIN' && req.user.id !== exercise.routine.userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const logs = await prisma.exerciseLog.findMany({
      where: { exerciseId },
      orderBy: { date: 'asc' }
    });

    return res.json({ success: true, data: logs });
  } catch (error) {
    console.error('getExerciseLogs error', error);
    return res.status(500).json({ success: false, message: 'No se pudo obtener el progreso' });
  }
};

// Historial semanal y mensual agrupado por ejercicio para un usuario
export const getUserExerciseProgress = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const now = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(now.getDate() - 7);
    const monthAgo = new Date();
    monthAgo.setDate(now.getDate() - 30);

    const logs = await prisma.exerciseLog.findMany({
      where: {
        exercise: { routine: { userId } },
        date: { gte: monthAgo }
      },
      include: { exercise: true },
      orderBy: { date: 'asc' }
    });

    const groupByRange = (startDate) => {
      const filtered = logs.filter((l) => l.date >= startDate);
      const map = {};
      filtered.forEach((l) => {
        const key = l.exerciseId;
        if (!map[key]) {
          map[key] = { exerciseId: key, exerciseName: l.exercise.name, logs: [] };
        }
        map[key].logs.push({ id: l.id, date: l.date, weight: l.weight, reps: l.reps, rpe: l.rpe, rir: l.rir });
      });
      return Object.values(map);
    };

    const weekly = groupByRange(weekAgo);
    const monthly = groupByRange(monthAgo);

    return res.json({ success: true, data: { weekly, monthly } });
  } catch (error) {
    console.error('getUserExerciseProgress error', error);
    return res.status(500).json({ success: false, message: 'No se pudo obtener el progreso' });
  }
};

export const addCardioLog = async (req, res) => {
  try {
    const { type, timeMinutes, calories, heartRate, vo2, rpe, date } = req.body;
    if (!type || timeMinutes === undefined) {
      return res.status(400).json({ success: false, message: 'type y timeMinutes son requeridos' });
    }

    // Fase 3 – Fix: normalizar a minúsculas para comparación robusta
    const normalizedType = type.toLowerCase().trim();
    if (!CARDIO_TYPES.includes(normalizedType)) {
      return res.status(400).json({
        success: false,
        message: `Tipo de cardio no válido. Tipos aceptados: ${CARDIO_TYPES.join(', ')}`
      });
    }

    const numericRpe = rpe !== undefined ? Number(rpe) : 0;
    const rir = Object.prototype.hasOwnProperty.call(RPE_MAP, numericRpe) ? RPE_MAP[numericRpe].rir : 0;

    const log = await prisma.cardioLog.create({
      data: {
        type: normalizedType,
        timeMinutes: Number(timeMinutes),
        calories: calories !== undefined ? Number(calories) : null,
        heartRate: heartRate !== undefined ? Number(heartRate) : null,
        vo2: vo2 !== undefined ? Number(vo2) : null,
        rpe: numericRpe,
        rir,
        date: date ? new Date(date) : new Date(),
        userId: req.user.id
      }
    });

    return res.status(201).json({ success: true, data: log });
  } catch (error) {
    console.error('addCardioLog error', error);
    return res.status(500).json({ success: false, message: 'No se pudo guardar el cardio' });
  }
};

export const getUserCardioProgress = async (req, res) => {
  try {
    const userId = Number(req.params.userId);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const now = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(now.getDate() - 7);
    const monthAgo = new Date();
    monthAgo.setDate(now.getDate() - 30);

    const logs = await prisma.cardioLog.findMany({
      where: { userId, date: { gte: monthAgo } },
      orderBy: { date: 'asc' }
    });

    const groupByRange = (startDate) => {
      const filtered = logs.filter((l) => l.date >= startDate);
      const map = {};
      filtered.forEach((l) => {
        const key = l.type;
        if (!map[key]) map[key] = { type: key, logs: [] };
        map[key].logs.push({
          id: l.id,
          date: l.date,
          timeMinutes: l.timeMinutes,
          calories: l.calories,
          heartRate: l.heartRate,
          vo2: l.vo2,
          rpe: l.rpe,
          rir: l.rir
        });
      });
      return Object.values(map);
    };

    const weekly = groupByRange(weekAgo);
    const monthly = groupByRange(monthAgo);

    return res.json({ success: true, data: { weekly, monthly } });
  } catch (error) {
    console.error('getUserCardioProgress error', error);
    return res.status(500).json({ success: false, message: 'No se pudo obtener el cardio' });
  }
};
