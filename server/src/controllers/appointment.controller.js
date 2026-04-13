import prisma from '../prisma.js';

export const createAppointment = async (req, res) => {
  try {
    const { userId, title, date, notes } = req.body;
    if (!userId || !title || !date) {
      return res.status(400).json({ success: false, message: 'userId, title y date son requeridos' });
    }

    const exists = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!exists) return res.status(404).json({ success: false, message: 'Paciente no encontrado' });

    const appt = await prisma.appointment.create({
      data: {
        userId: Number(userId),
        title,
        date: new Date(date),
        notes: notes || null
      }
    });

    return res.status(201).json({ success: true, data: appt });
  } catch (error) {
    console.error('createAppointment error', error);
    return res.status(500).json({ success: false, message: 'No se pudo crear la cita' });
  }
};

export const listAppointments = async (req, res) => {
  try {
    const appointments =
      req.user.role === 'ADMIN'
        ? await prisma.appointment.findMany({ include: { user: true }, orderBy: { date: 'asc' } })
        : await prisma.appointment.findMany({ where: { userId: req.user.id }, include: { user: true }, orderBy: { date: 'asc' } });

    return res.json({ success: true, data: appointments });
  } catch (error) {
    console.error('listAppointments error', error);
    return res.status(500).json({ success: false, message: 'No se pudieron obtener las citas' });
  }
};

export const updateAppointmentStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;
    if (!['PENDING', 'DONE'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Estado inválido' });
    }
    const appt = await prisma.appointment.update({ where: { id }, data: { status } });
    return res.json({ success: true, data: appt });
  } catch (error) {
    console.error('updateAppointmentStatus error', error);
    return res.status(500).json({ success: false, message: 'No se pudo actualizar la cita' });
  }
};
