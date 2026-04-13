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

  const password = await bcrypt.hash('Admin123!', 10);
  await prisma.user.create({
    data: {
      email: 'admin@test.com',
      name: 'Admin Test',
      password,
      role: 'ADMIN'
    }
  });
};

beforeEach(async () => {
  await resetDb();
});

before(async () => {
  server = app.listen(0, '127.0.0.1');
  request = supertest(server);
});

after(async () => {
  if (server) server.close();
  await prisma.$disconnect();
});

test('login returns token for valid admin credentials', async () => {
  const res = await request.post('/api/auth/login').send({ email: 'admin@test.com', password: 'Admin123!' });
  assert.equal(res.status, 200);
  assert.ok(res.body?.data?.token);
  assert.equal(res.body?.data?.user?.role, 'ADMIN');
});

test('me without token returns 401', async () => {
  const res = await request.get('/api/auth/me');
  assert.equal(res.status, 401);
});

test('me with invalid token returns 401', async () => {
  const res = await request.get('/api/auth/me').set('Authorization', 'Bearer invalidtoken');
  assert.equal(res.status, 401);
});

test('admin can register patient', async () => {
  const loginRes = await request.post('/api/auth/login').send({ email: 'admin@test.com', password: 'Admin123!' });
  const token = loginRes.body.data.token;

  const res = await request
    .post('/api/auth/register')
    .set('Authorization', `Bearer ${token}`)
    .send({ email: 'patient@test.com', password: 'Patient123!', name: 'Paciente Test' });

  assert.equal(res.status, 201);
  assert.equal(res.body?.data?.role, 'PATIENT');
});
