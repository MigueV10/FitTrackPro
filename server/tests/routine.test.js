import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import supertest from 'supertest';
import { PrismaClient } from '@prisma/client';
import app from '../src/app.js';

const prisma = new PrismaClient();
let server;
let request;

const resetDb = async () => {
  await prisma.measurement.deleteMany({});
  await prisma.message.deleteMany({});
  await prisma.exercise.deleteMany({});
  await prisma.routine.deleteMany({});
  await prisma.clinicalData.deleteMany({});
  await prisma.user.deleteMany({});

  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@test.com',
      name: 'Admin Test',
      password: adminPassword,
      role: 'ADMIN'
    }
  });

  const patientPassword = await bcrypt.hash('Patient123!', 10);
  const patient = await prisma.user.create({
    data: {
      email: 'patient@test.com',
      name: 'Paciente Test',
      password: patientPassword,
      role: 'PATIENT'
    }
  });

  return { admin, patient };
};

const getToken = async (email, password) => {
  const res = await request.post('/api/auth/login').send({ email, password });
  return res.body.data.token;
};

let adminToken;
let patientToken;
let patientUser;

beforeEach(async () => {
  const { patient } = await resetDb();
  patientUser = patient;
  adminToken = await getToken('admin@test.com', 'Admin123!');
  patientToken = await getToken('patient@test.com', 'Patient123!');
});

before(async () => {
  server = app.listen(0, '127.0.0.1');
  request = supertest(server);
});

after(async () => {
  if (server) server.close();
  await prisma.$disconnect();
});

test('admin can create, update, delete routine and patient can fetch active', async () => {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 7);

  const createRes = await request
    .post('/api/routines')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      userId: patientUser.id,
      startDate,
      endDate,
      exercises: [{ day: 'Lunes', name: 'Sentadillas', reps: '3x12' }]
    });
  assert.equal(createRes.status, 201);
  const routineId = createRes.body.data.id;

  const updateRes = await request
    .put(`/api/routines/${routineId}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      exercises: [
        { day: 'Lunes', name: 'Sentadillas', reps: '4x10' },
        { day: 'Martes', name: 'Press banca', reps: '3x10' }
      ]
    });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.data.exercises.length, 2);

  const activeRes = await request.get(`/api/routines/patient/${patientUser.id}/active`).set('Authorization', `Bearer ${patientToken}`);
  assert.equal(activeRes.status, 200);
  assert.equal(activeRes.body.data.id, routineId);

  const deleteRes = await request.delete(`/api/routines/${routineId}`).set('Authorization', `Bearer ${adminToken}`);
  assert.equal(deleteRes.status, 200);
});

test('patient cannot create routine', async () => {
  const res = await request
    .post('/api/routines')
    .set('Authorization', `Bearer ${patientToken}`)
    .send({
      userId: patientUser.id,
      startDate: new Date(),
      endDate: new Date(),
      exercises: []
    });
  assert.equal(res.status, 403);
});
