import type { PrismaClient } from '@fitcore/db';
import {
  isMinor,
  localDate,
  normalizeIndianMobile,
  type OnboardingData,
  parqFlags,
  toDbDate,
} from '@fitcore/shared';

const SOURCE = 'profile';
export type Section = {
  [K in keyof OnboardingData]: { step: K; data: OnboardingData[K] };
}[keyof OnboardingData];

/** Saves one section of an existing profile. */
export async function saveSection(
  prisma: PrismaClient,
  user: { id: string; gymId: string },
  section: Section,
): Promise<void> {
  const { id: userId, gymId } = user;
  await prisma.$transaction(async (tx) => {
    const profile = await tx.memberProfile.findUniqueOrThrow({
      where: { userId },
      include: { healthScreenings: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    const where = { userId };
    switch (section.step) {
      case 'basics': {
        const { name, dob, sex, guardianName, guardianPhone, guardianConsent } = section.data;
        const minor = isMinor(dob);
        await tx.user.update({ where: { id: userId }, data: { name } });
        await tx.memberProfile.update({
          where,
          data: {
            dob: toDbDate(dob),
            sex,
            guardianName: minor ? guardianName : null,
            guardianPhone: minor ? normalizeIndianMobile(guardianPhone ?? '') : null,
          },
        });
        if (minor && guardianConsent && !profile.guardianName) {
          await tx.consent.create({
            data: {
              gymId,
              userId,
              type: 'GUARDIAN',
              granted: true,
              grantedAt: new Date(),
              source: SOURCE,
            },
          });
        }
        return;
      }
      case 'body': {
        const { heightCm, weightKg } = section.data;
        const date = toDbDate(localDate(new Date()));
        await tx.memberProfile.update({ where, data: { heightCm } });
        await tx.bodyMetric.upsert({
          where: { memberId_date: { memberId: profile.id, date } },
          update: { weightKg },
          create: { gymId, memberId: profile.id, date, weightKg },
        });
        return;
      }
      case 'goal':
      case 'diet':
        await tx.memberProfile.update({ where, data: section.data });
        return;
      case 'medical': {
        const { parq, injuries } = section.data;
        const flags = parqFlags(parq);
        await tx.memberProfile.update({ where, data: { medicalFlags: flags, injuries } });
        // Changed answers need a fresh check, even if staff cleared the old ones.
        const same = [...profile.medicalFlags].sort().join() === [...flags].sort().join();
        if (!same || profile.healthScreenings.length === 0) {
          await tx.healthScreening.create({
            data: {
              gymId,
              memberId: profile.id,
              parqAnswers: parq,
              needsDoctorClearance: flags.length > 0,
            },
          });
        }
        return;
      }
      case 'schedule': {
        const { trainingDays, preferredTime, consents } = section.data;
        await tx.memberProfile.update({ where, data: { trainingDays, preferredTime } });
        for (const type of Object.keys(consents) as (keyof typeof consents)[]) {
          const granted: boolean = consents[type];
          const latest = await tx.consent.findFirst({
            where: { userId, type },
            orderBy: { createdAt: 'desc' },
          });
          if (latest?.granted === granted) continue;
          const now = new Date();
          await tx.consent.create({
            data: {
              gymId,
              userId,
              type,
              granted,
              grantedAt: granted ? now : null,
              revokedAt: granted ? null : now,
              source: SOURCE,
            },
          });
        }
      }
    }
  });
}
