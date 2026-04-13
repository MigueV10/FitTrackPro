// Se exponen endpoints de autenticación y perfil.

import { Router } from 'express';
import { login, me, registerPatient } from '../controllers/auth.controller.js';
import { authenticate, authorizeRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/login', login);
router.post('/register', authenticate, authorizeRole(['ADMIN']), registerPatient);
router.get('/me', authenticate, me);

export default router;
