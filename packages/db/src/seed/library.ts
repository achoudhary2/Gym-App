import type { PrismaClient } from '../generated/prisma/client';
import { dishes } from './dishes';
import { exercises } from './exercises';

/** Adds the dishes and exercises, and brings existing ones up to date. Touches no people. */
export async function saveLibrary(prisma: PrismaClient, gymId: string) {
  await prisma.$transaction([
    ...dishes.map((d) =>
      prisma.foodItem.upsert({
        where: { gymId_name: { gymId, name: d.name } },
        create: { ...d, gymId },
        update: d,
      }),
    ),
    prisma.exercise.createMany({
      data: exercises.map((e) => ({ ...e, gymId })),
      skipDuplicates: true,
    }),
  ]);
}
