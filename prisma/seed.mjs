import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const run = async () => {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';
  const tenantName = process.env.SEED_TENANT_NAME || 'Default Tenant';

  const hashed = await bcrypt.hash(password, 10);

  const tenant = await prisma.tenant.upsert({
    where: { id: 'seed-tenant' },
    update: { name: tenantName },
    create: {
      id: 'seed-tenant',
      name: tenantName,
    },
  });

  await prisma.user.upsert({
    where: { email },
    update: {
      password: hashed,
      role: 'ADMIN',
      tenantId: tenant.id,
    },
    create: {
      email,
      password: hashed,
      role: 'ADMIN',
      tenantId: tenant.id,
      name: 'Seed Admin',
    },
  });

  console.log(`Seed complete for tenant ${tenant.id}, admin ${email}`);
};

run()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
