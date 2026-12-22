const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.users.upsert({
    where: { Email: 'admin@hihibookstore.com' },
    update: {},
    create: {
      Email: 'admin@hihibookstore.com',
      PasswordHash: passwordHash,
      FullName: 'System Administrator',
      Role: 'ADMIN',
    },
  });
  console.log('Seed admin user:', admin);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
