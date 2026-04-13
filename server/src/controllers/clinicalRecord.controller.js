import prisma from '../prisma.js';

export const listClinicalRecords = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (req.user.role !== 'ADMIN' && req.user.id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    const records = await prisma.clinicalRecord.findMany({
      where: { userId },
      orderBy: { fechaFicha: 'desc' }
    });
    return res.json({ success: true, data: records });
  } catch (error) {
    console.error('listClinicalRecords error', error);
    return res.status(500).json({ success: false, message: 'No se pudo obtener el historial clínico' });
  }
};

export const createClinicalRecord = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    const { weight, height, injuries, goals, consideracionesImportantes, fechaFicha } = req.body;
    if (weight === undefined || height === undefined || !fechaFicha) {
      return res.status(400).json({ success: false, message: 'Peso, altura y fecha de ficha son requeridos' });
    }
    const record = await prisma.clinicalRecord.create({
      data: {
        userId,
        weight: Number(weight),
        height: Number(height),
        injuries: injuries || null,
        goals: goals || null,
        consideracionesImportantes: consideracionesImportantes || null,
        fechaFicha: new Date(fechaFicha)
      }
    });
    return res.status(201).json({ success: true, data: record });
  } catch (error) {
    console.error('createClinicalRecord error', error);
    return res.status(500).json({ success: false, message: 'No se pudo guardar la ficha clínica' });
  }
};
