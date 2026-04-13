//Las rutas HTTP están definidas en módulos independientes (patrón MVC).

import { Router } from 'express';
import {
  createPatient,
  deletePatient,
  getClinicalData,
  getPatientById,
  getPatients,
  updatePatient,
  upsertClinicalData
} from '../controllers/patient.controller.js';
import { authenticate, authorizeRole } from '../middlewares/auth.middleware.js';
import { createClinicalRecord, listClinicalRecords } from '../controllers/clinicalRecord.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', authorizeRole(['ADMIN']), getPatients);
router.get('/:id', getPatientById);
router.post('/', authorizeRole(['ADMIN']), createPatient);
router.put('/:id', authorizeRole(['ADMIN']), updatePatient);
router.delete('/:id', authorizeRole(['ADMIN']), deletePatient);
router.get('/:id/clinical', getClinicalData);
router.put('/:id/clinical', authorizeRole(['ADMIN']), upsertClinicalData);
router.get('/:id/clinical-records', listClinicalRecords);
router.post('/:id/clinical-records', authorizeRole(['ADMIN']), createClinicalRecord);

export default router;
