import type { PrismaClient } from '@fitcore/db';
import {
  isMinor,
  normalizeIndianMobile,
  type OnboardingData,
  parqFlags,
  toDbDate,
} from '@fitcore/shared';

const SOURCE = 'onboarding';

/** Saves the profile, screening and consents together. Returns false if already onboarded. */
export async function saveOnboarding(
  prisma: PrismaClient,
  user: { id: string; gymId: string },
  data: OnboardingData,
): Promise<boolean> {
  const { basics, body, goal, diet, medical, schedule } = data;
  const { id: userId, gymId } = user;
  const now = new Date();
  const flags = parqFlags(medical.parq);
  const minor = isMinor(basics.dob);

  return prisma.$transaction(async (tx) => {
    // Lock the user row, so a double tap on Finish saves once.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    if (await tx.memberProfile.findUnique({ where: { userId }, select: { id: true } }))
      return false;

    await tx.user.update({ where: { id: userId }, data: { name: basics.name } });
    const profile = await tx.memberProfile.create({
      data: {
        gymId,
        userId,
        dob: toDbDate(basics.dob),
        sex: basics.sex,
        guardianName: minor ? basics.guardianName : null,
        guardianPhone: minor ? normalizeIndianMobile(basics.guardianPhone ?? '') : null,
        heightCm: body.heightCm,
        startWeightKg: body.weightKg,
        ...goal,
        ...diet,
        medicalFlags: flags,
        injuries: medical.injuries,
        trainingDays: schedule.trainingDays,
        preferredTime: schedule.preferredTime,
      },
    });
    await tx.healthScreening.create({
      data: {
        gymId,
        memberId: profile.id,
        parqAnswers: medical.parq,
        needsDoctorClearance: flags.length > 0,
      },
    });
    const { HEALTH_DATA, AI_COACH, WHATSAPP_UTILITY, WHATSAPP_MARKETING } = schedule.consents;
    const consents = {
      HEALTH_DATA,
      AI_COACH,
      WHATSAPP_UTILITY,
      WHATSAPP_MARKETING,
      ...(minor && { GUARDIAN: basics.guardianConsent }),
    };
    // Refusals are recorded too, so it is clear the person was asked.
    await tx.consent.createMany({
      data: (Object.keys(consents) as (keyof typeof consents)[]).map((type) => {
        const granted = consents[type] === true;
        return { gymId, userId, type, granted, grantedAt: granted ? now : null, source: SOURCE };
      }),
    });
    return true;
  });
}
