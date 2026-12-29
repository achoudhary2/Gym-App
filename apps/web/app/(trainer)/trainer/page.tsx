import { getPrisma } from '@fitcore/db';
import { HealthCheck } from '@/components/health-check';
import { listMembers } from '@/lib/fees';
import { DIET_LABEL, GOAL_LABEL, words } from '@/lib/labels';
import { requirePageRole } from '@/lib/require-role';

export const metadata = { title: 'My members · FitCore Gym' };

export default async function TrainerPage() {
  const user = await requirePageRole('OWNER', 'TRAINER');
  const { members } = await listMembers(getPrisma(), user);
  members.sort((a, b) => Number(b.needsReview) - Number(a.needsReview));
  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="display text-4xl sm:text-5xl">My members</h1>
      {members.length === 0 && <p className="mt-4">No members are assigned to you yet.</p>}
      <ul className="mt-8 divide-y rounded-xl border bg-card empty:hidden">
        {members.map((m) => (
          <li key={m.id} className="p-5" aria-label={m.name}>
            <h2 className="text-lg font-semibold">{m.name}</h2>
            <p className="text-muted-foreground">
              {GOAL_LABEL[m.goal]} · {DIET_LABEL[m.dietType]} · Injuries:{' '}
              {m.injuries.map(words).join(', ') || 'none'}
            </p>
            {m.needsReview && <HealthCheck memberId={m.id} flags={m.medicalFlags} />}
          </li>
        ))}
      </ul>
    </main>
  );
}
