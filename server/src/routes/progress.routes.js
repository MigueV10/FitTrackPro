import { Router } from 'express';
import {
  addExerciseLog,
  addCardioLog,
  getExerciseLogs,
  getUserExerciseProgress,
  getUserCardioProgress
} from '../controllers/progress.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.post('/', addExerciseLog);
router.get('/:exerciseId', getExerciseLogs);
router.get('/user/:userId/summary', getUserExerciseProgress);
router.post('/cardio', addCardioLog);
router.get('/cardio/user/:userId/summary', getUserCardioProgress);

export default router;
