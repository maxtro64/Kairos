const { PrismaClient } = require('./src/generated/prisma/client');
const prisma = new PrismaClient();
prisma.$queryRawUnsafe('SELECT 1 as ok')
  .then((result) => {
    console.log('db: ok', JSON.stringify(result));
  })
  .catch((error) => {
    console.log('db: failed', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
