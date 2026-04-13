import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@fittrack.pro';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Admin already exists:', email);
    return;
  }

  const password = await bcrypt.hash('Admin123!', 10);
  await prisma.user.create({
    data: {
      email,
      name: 'Admin FitTrack',
      password,
      role: 'ADMIN'
    }
  });

  console.log('Admin created:', email, 'password: Admin123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
