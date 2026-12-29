import { createPrisma } from '../client';
import { saveLibrary } from './library';

const prisma = createPrisma();
try {
  const gyms = await prisma.gym.findMany({ select: { id: true } });
  for (const { id } of gyms) await saveLibrary(prisma, id);
  console.log(`Dishes and exercises are up to date for ${gyms.length} gym(s)`);
} finally {
  await prisma.$disconnect();
}
