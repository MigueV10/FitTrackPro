/**
 * Fase 4 – Rutas de Hábitos (Plan Semanal Inteligente)
 *
 * ADMIN:
 *   POST   /api/habits                    → crear hábito para un paciente
 *   PATCH  /api/habits/:id               → actualizar/desactivar hábito
 *   DELETE /api/habits/:id               → eliminar hábito
 *
 * ADMIN + PATIENT:
 *   GET    /api/habits/patient/:id        → listar hábitos activos del paciente
 *   GET    /api/habits/patient/:id/today  → estado de hábitos de hoy
 *   POST   /api/habits/:id/log           → marcar hábito como cumplido hoy
 *   DELETE /api/habits/log/:logId        → desmarcar hábito del día
 *   GET    /api/habits/:id/log           → historial últimos 30 días
 */

import { Router } from 'express';
import {
  createHabit,
  updateHabit,
  deleteHabit,
  getHabitsByPatient,
  getTodayHabits,
  logHabit,
  unlogHabit,
  getHabitLogs
} from '../controllers/habit.controller.js';
import { authenticate, authorizeRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

// Rutas de admin
router.post('/', authorizeRole(['ADMIN']), createHabit);
router.patch('/:id', authorizeRole(['ADMIN']), updateHabit);
router.delete('/:id', authorizeRole(['ADMIN']), deleteHabit);

// Rutas compartidas (admin puede ver cualquier paciente, paciente solo el suyo)
router.get('/patient/:id', getHabitsByPatient);
router.get('/patient/:id/today', getTodayHabits);

// Log (paciente o admin)
router.post('/:id/log', logHabit);
router.delete('/log/:logId', unlogHabit);
router.get('/:id/log', getHabitLogs);

export default router;
