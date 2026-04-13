import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

// Fase 3 – Security: fail fast si JWT_SECRET no está configurado en producción
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET === 'supersecret') {
  if (process.env.NODE_ENV === 'production') {
    console.error('[FATAL] JWT_SECRET no definido o inseguro en producción. El servidor no iniciará.');
    process.exit(1);
  } else {
    console.warn('[WARN] JWT_SECRET usa valor por defecto. Define JWT_SECRET en .env antes de producción.');
  }
}

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`FitTrack Pro API running on port ${PORT}`);
});
