import { Router } from 'express';
import {
  assignRoutine,
  deleteRoutine,
  getActiveRoutineByUser,
  getRoutinesByUser,
  updateRoutine
} from '../controllers/routine.controller.js';
import { authenticate, authorizeRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.post('/', authorizeRole(['ADMIN']), assignRoutine);
router.put('/:id', authorizeRole(['ADMIN']), updateRoutine);
router.delete('/:id', authorizeRole(['ADMIN']), deleteRoutine);
router.get('/patient/:id', getRoutinesByUser);
router.get('/patient/:id/active', getActiveRoutineByUser);
router.get('/user/:id', getRoutinesByUser); // backward compatibility

export default router;
