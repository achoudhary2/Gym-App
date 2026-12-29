import { markHealthChecked } from '@/app/actions';
import { words } from '@/lib/labels';
import { ActionForm } from './action-form';

/** Shown for members whose plan is on hold until staff have looked at their answers. */
export function HealthCheck({ memberId, flags }: { memberId: string; flags: string[] }) {
  return (
    <div className="mt-4 rounded-md border border-plate-yellow p-4">
      <p>
        <strong>Plan on hold.</strong>{' '}
        {flags.length > 0
          ? `Reported: ${flags.map(words).join(', ')}. Ask for a doctor's clearance first.`
          : 'Under 18. Confirm with the parent or guardian first.'}
      </p>
      <div className="mt-3">
        <ActionForm
          action={markHealthChecked}
          fields={{ memberId }}
          label="I have checked, release the plan"
          variant="outline"
        />
      </div>
    </div>
  );
}
