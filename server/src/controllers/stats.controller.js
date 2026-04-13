import prisma from '../prisma.js';

export const addMeasurement = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const { weight, bodyFat } = req.body;
    if (!weight && weight !== 0) {
      return res.status(400).json({ success: false, message: 'Weight is required' });
    }

    const measurement = await prisma.measurement.create({ data: { userId, weight: Number(weight), bodyFat: Number(bodyFat || 0) } });
    return res.status(201).json({ success: true, data: measurement });
  } catch (error) {
    console.error('addMeasurement error', error);
    return res.status(500).json({ success: false, message: 'Failed to add measurement' });
  }
};

export const getMeasurements = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const measurements = await prisma.measurement.findMany({
      where: { userId },
      orderBy: { date: 'asc' }
    });

    return res.json({ success: true, data: measurements });
  } catch (error) {
    console.error('getMeasurements error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch measurements' });
  }
};

export const getProgressSummary = async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const measurements = await prisma.measurement.findMany({
      where: { userId },
      orderBy: { date: 'asc' }
    });

    const latest = measurements[measurements.length - 1];
    const first = measurements[0];
    const summary = latest
      ? {
          latestWeight: latest.weight,
          latestBodyFat: latest.bodyFat,
          changeWeight: first ? Number((latest.weight - first.weight).toFixed(2)) : 0,
          changeBodyFat: first ? Number((latest.bodyFat - first.bodyFat).toFixed(2)) : 0
        }
      : null;

    return res.json({
      success: true,
      data: {
        measurements,
        summary
      }
    });
  } catch (error) {
    console.error('getProgressSummary error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch progress' });
  }
};

export const adminStats = async (_req, res) => {
  try {
    const [patients, routines, measurements] = await Promise.all([
      prisma.user.count({ where: { role: 'PATIENT' } }),
      prisma.routine.count(),
      prisma.measurement.count()
    ]);

    return res.json({ success: true, data: { patients, routines, measurements } });
  } catch (error) {
    console.error('adminStats error', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
};
