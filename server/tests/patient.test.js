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

test('admin can create patient with clinical data', async () => {
  const res = await request
    .post('/api/patients')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      email: 'new@test.com',
      password: 'New123!',
      name: 'Nuevo Paciente',
      clinicalData: { weight: 80, height: 180, injuries: 'Rodilla', goals: 'Bajar grasa' }
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.data.clinicalData.weight, 80);
});

test('patient cannot list all patients', async () => {
  const res = await request.get('/api/patients').set('Authorization', `Bearer ${patientToken}`);
  assert.equal(res.status, 403);
});

test('patient can view own profile', async () => {
  const res = await request.get(`/api/patients/${patientUser.id}`).set('Authorization', `Bearer ${patientToken}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.id, patientUser.id);
});

test('patient cannot view other patient profile', async () => {
  const other = await prisma.user.create({
    data: {
      email: 'other@test.com',
      name: 'Otro',
      password: await bcrypt.hash('Other123!', 10),
      role: 'PATIENT'
    }
  });
  const res = await request.get(`/api/patients/${other.id}`).set('Authorization', `Bearer ${patientToken}`);
  assert.equal(res.status, 403);
});

test('admin can upsert clinical data', async () => {
  const res = await request
    .put(`/api/patients/${patientUser.id}/clinical`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ weight: 75, height: 178, injuries: '', goals: 'Mantener' });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.weight, 75);
});
