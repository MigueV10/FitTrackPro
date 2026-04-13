# FitTrack Pro

Plataforma de gestión fitness con roles **ADMIN** y **PATIENT**.  
El administrador gestiona pacientes, fichas clínicas, rutinas y citas.  
El paciente consulta su rutina, registra progreso (fuerza y cardio), sigue sus hábitos diarios y descarga su reporte.

---

## Stack Tecnológico

| Capa | Tecnologías |
|------|-------------|
| Frontend | React 18 · Vite 5 · TailwindCSS 3 · React Router 6 · Recharts · jsPDF |
| Backend | Node.js · Express 4 · Prisma ORM · SQLite |
| Auth | JWT (jsonwebtoken) · bcryptjs |
| Seguridad | Helmet · express-rate-limit · CORS estricto |

---

## Requisitos

- Node.js 18+
- npm 9+

---

## Instalación y ejecución local

### 1. Clonar el repositorio

```bash
git clone https://github.com/MigueV10/FitTrackPro.git
cd FitTrackPro
```

### 2. Configurar el backend

```bash
cd server
npm install

# Copiar variables de entorno
cp .env.example .env
# Editar .env y definir JWT_SECRET con una clave segura

# Ejecutar migraciones de base de datos
npx prisma migrate deploy

# Generar el Prisma Client
npx prisma generate

# Crear el usuario administrador inicial
npm run seed

# Iniciar el servidor (desarrollo)
npm run dev
```

El backend corre en `http://localhost:4000`.

### 3. Configurar el frontend

```bash
cd ../client
npm install

# Copiar variables de entorno (opcional, hay valores por defecto)
cp .env.example .env

# Iniciar el cliente
npm run dev
```

El frontend corre en `http://localhost:5173`.

---

## Credenciales de acceso inicial

| Rol | Email | Contraseña |
|-----|-------|------------|
| Admin | `admin@fittrack.pro` | `Admin123!` |

> Los pacientes son creados por el admin desde el dashboard. Si no se indica contraseña al crear, el sistema genera una temporal y la devuelve en la respuesta.

---

## Estructura del proyecto

```
FitTrackPro/
├── client/                   # Frontend React + Vite
│   ├── src/
│   │   ├── api/              # Axios con interceptor JWT
│   │   ├── components/       # ProgressChart, CardioChart, AdherenceWidget
│   │   ├── context/          # AuthContext
│   │   ├── layouts/          # AdminLayout, UserLayout
│   │   ├── pages/
│   │   │   ├── admin/        # Dashboard, PatientDetails, Appointments
│   │   │   └── patient/      # MyRoutine, Progress, MyHabits, Appointments
│   │   └── utils/            # pdfReport.js (generador de reporte PDF)
│   └── ...
│
└── server/                   # Backend Express + Prisma
    ├── prisma/
    │   ├── schema.prisma     # Modelos de datos
    │   └── seed.js           # Seed inicial
    └── src/
        ├── controllers/      # auth, patient, routine, progress, stats, appointment, adherence, habit
        ├── middlewares/      # authenticate, authorizeRole
        └── routes/           # Todas las rutas REST
```

---

## Funcionalidades principales

### Admin
- CRUD de pacientes con datos clínicos y contraseña temporal opcional
- Asignación de rutinas con ejercicios por día (imagen/video, tips, series/reps)
- Fichas clínicas con historial
- Agenda de citas con estados PENDING / DONE
- Plan de micro-hábitos por paciente
- Panel de adherencia del paciente (semáforo + racha + compliance)
- Stats globales (dashboard)

### Paciente
- Vista de rutina activa con registro de carga (peso, reps, RPE/RIR)
- Registro de cardio (9 tipos de actividad)
- Checklist diario de micro-hábitos con historial semanal
- Semáforo de adherencia con racha y porcentaje de cumplimiento
- Historial de progreso (fuerza y cardio) con gráficas
- Descarga de reporte PDF completo (portada + adherencia + rutina + progreso + QR)
- Gestión de citas

---

## API — Endpoints principales

```
POST   /api/auth/login
GET    /api/auth/me

GET    /api/patients                            (ADMIN)
POST   /api/patients                            (ADMIN)
GET    /api/patients/:id
PUT    /api/patients/:id/clinical               (ADMIN)

POST   /api/routines                            (ADMIN)
GET    /api/routines/patient/:id/active

POST   /api/progress                            (log fuerza)
POST   /api/progress/cardio
GET    /api/progress/user/:id/summary

GET    /api/stats/patients/:id/adherence        (semáforo + racha)
GET    /api/stats/admin/overview                (ADMIN)

GET    /api/habits/patient/:id/today            (checklist hoy)
POST   /api/habits/:id/log                      (marcar hábito)

GET    /api/appointments
POST   /api/appointments                        (ADMIN)
```

---

## Variables de entorno

Ver `server/.env.example` y `client/.env.example` para la configuración requerida.

---

## Seguridad implementada (Fase 3)

- Cabeceras HTTP seguras con **Helmet**
- Rate limiting: 200 req/15min global · 20 req/15min en `/api/auth`
- CORS restringido al origen configurado
- JWT_SECRET obligatorio en producción (el servidor no arranca sin él)
- Passwords nunca expuestos en respuestas API
- Cascade delete completo al eliminar pacientes
- bcrypt con 12 rounds

---

## Licencia

MIT — proyecto educativo / portafolio.
