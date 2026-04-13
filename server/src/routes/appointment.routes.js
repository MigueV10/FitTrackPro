import { Router } from 'express';
import { createAppointment, listAppointments, updateAppointmentStatus } from '../controllers/appointment.controller.js';
import { authenticate, authorizeRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.get('/', listAppointments);
router.post('/', authorizeRole(['ADMIN']), createAppointment);
router.put('/:id/status', authorizeRole(['ADMIN']), updateAppointmentStatus);

export default router;
