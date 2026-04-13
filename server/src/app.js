
// Fase 3 – Security refactor: helmet, rate-limit, CORS estricto, error handler
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.routes.js';
import patientRoutes from './routes/patient.routes.js';
import routineRoutes from './routes/routine.routes.js';
import statsRoutes from './routes/stats.routes.js';
import progressRoutes from './routes/progress.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';
import habitRoutes from './routes/habit.routes.js';

const app = express();

// --- Seguridad: cabeceras HTTP seguras ---
app.use(helmet());

// --- CORS: solo permite el origen del frontend (configurable por env) ---
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',');
app.use(
  cors({
    origin: (origin, cb) => {
      // Permite llamadas sin origin (ej. Postman, curl en dev) o de orígenes aprobados
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true
  })
);

// --- Rate limiting global: 200 req/15 min por IP ---
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Demasiadas solicitudes. Intenta más tarde.' }
  })
);

// --- Rate limiting estricto para auth: 20 req/15 min ---
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Demasiados intentos de autenticación. Intenta más tarde.' }
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/routines', routineRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/habits', habitRoutes);

// --- Error handler global ---
app.use((err, req, res, next) => {
  console.error('Unexpected error', err);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

export default app;
