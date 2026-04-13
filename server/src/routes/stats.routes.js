import { Router } from 'express';
import { addMeasurement, adminStats, getMeasurements, getProgressSummary } from '../controllers/stats.controller.js';
import { getAdherence } from '../controllers/adherence.controller.js';
import { authenticate, authorizeRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);
router.get('/admin/overview', authorizeRole(['ADMIN']), adminStats);
router.get('/patients/:id/measurements', getMeasurements);
router.post('/patients/:id/measurements', addMeasurement);
router.get('/patients/:id/progress-summary', getProgressSummary);

// Fase 4 – Motor de Adherencia: semáforo + racha + compliance semanal
router.get('/patients/:id/adherence', getAdherence);

export default router;
