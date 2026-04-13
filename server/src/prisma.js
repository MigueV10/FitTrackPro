//Se centraliza el acceso a la BD mediante Prisma Client.

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default prisma;
