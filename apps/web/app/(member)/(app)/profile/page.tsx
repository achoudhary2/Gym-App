import { getPrisma } from '@fitcore/db';
import { localDate, PARQ_KEYS } from '@fitcore/shared';
import { redirect } from 'next/navigation';
import { currentWeight, isoDay, loadMember } from '@/lib/member';
import {
  ACTIVITY_LABEL,
  DAY_LABEL,
  DIET_LABEL,
  EXPERIENCE_LABEL,
  GOAL_LABEL,
  rupees,
  shortDate,
  words,
} from '@/lib/labels';
import { ageOn } from '@fitcore/shared';
import { requirePageRole } from '@/lib/require-role';
import { ProfileSections } from './sections';

export const metadata = { title: 'Profile · FitCore Gym' };

const list = (values: string[]) => values.join(', ') || 'None';

export default async function ProfilePage() {
  const user = await requirePageRole('MEMBER');
  const m = await loadMember(user.id);
  if (!m) redirect('/onboarding');
  const consents = await getPrisma().consent.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  });
  const granted = Object.fromEntries(consents.map((c) => [c.type, c.granted])); // latest wins
  const dob = isoDay(m.dob);
  const weight = currentWeight(m);
  const permissions = [
    granted.AI_COACH && 'assistant',
    granted.WHATSAPP_UTILITY && 'WhatsApp reminders',
    granted.WHATSAPP_MARKETING && 'WhatsApp offers',
  ].filter((x): x is string => Boolean(x));

  return (
    <main className="mx-auto max-w-3xl px-5 py-8">
      <h1 className="display text-4xl sm:text-5xl">{m.user.name}</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        {m.user.phone.replace(/^\+91(\d{5})/, '+91 $1 ')}
      </p>
      <ProfileSections
        answers={{
          name: m.user.name,
          dob,
          sex: m.sex,
          guardianName: m.guardianName ?? '',
          guardianPhone: m.guardianPhone ?? '',
          guardianConsent: Boolean(m.guardianName),
          heightCm: String(m.heightCm),
          weightKg: String(weight),
          goal: m.goal,
          activityLevel: m.activityLevel,
          experience: m.experience,
          dietType: m.dietType,
          allergies: m.allergies as never[],
          cuisinePrefs: m.cuisinePrefs as never[],
          foodBudget: m.foodBudget === null ? '' : String(m.foodBudget),
          parq: Object.fromEntries(PARQ_KEYS.map((k) => [k, m.medicalFlags.includes(k)])),
          injuries: m.injuries as never[],
          trainingDays: m.trainingDays,
          preferredTime: m.preferredTime ?? '',
          HEALTH_DATA: granted.HEALTH_DATA ?? false,
          AI_COACH: granted.AI_COACH ?? false,
          WHATSAPP_UTILITY: granted.WHATSAPP_UTILITY ?? false,
          WHATSAPP_MARKETING: granted.WHATSAPP_MARKETING ?? false,
        }}
        summary={{
          basics: [
            ['Born', shortDate(dob)],
            ['Age', String(ageOn(dob, localDate(new Date(), m.gym.timezone)))],
            ['Sex', m.sex === 'MALE' ? 'Male' : 'Female'],
          ],
          body: [
            ['Height', `${m.heightCm} cm`],
            ['Weight', `${weight} kg`],
            ['Weight when you joined', `${m.startWeightKg} kg`],
          ],
          goal: [
            ['Goal', GOAL_LABEL[m.goal]],
            ['Normal day', ACTIVITY_LABEL[m.activityLevel]],
            ['Experience', EXPERIENCE_LABEL[m.experience]],
          ],
          diet: [
            ['Diet', DIET_LABEL[m.dietType]],
            ['Allergies', list(m.allergies)],
            ['Food budget', m.foodBudget === null ? 'Not set' : `${rupees(m.foodBudget)} a day`],
          ],
          medical: [
            ['Health conditions', list(m.medicalFlags.map(words))],
            ['Injuries or pain', list(m.injuries.map(words))],
          ],
          schedule: [
            ['Training days', list(m.trainingDays.map((d) => DAY_LABEL[d].slice(0, 3)))],
            ['Usual time', m.preferredTime ?? 'Not set'],
            ['Allowed', list(permissions)],
          ],
        }}
      />
    </main>
  );
}
