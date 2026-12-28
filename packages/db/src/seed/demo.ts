import type {
  ActivityLevel,
  DietType,
  Experience,
  Goal,
  Sex,
  SubscriptionStatus,
  Weekday,
} from '../generated/prisma/enums';

// Fictional people. Real Indian mobile numbers start with 6-9, so these can never reach anyone.
export const staff = [
  { key: 'owner', name: 'Demo Owner', phone: '+910000000001', role: 'OWNER' },
  { key: 'trainer-1', name: 'Demo Trainer One', phone: '+910000000002', role: 'TRAINER' },
  { key: 'trainer-2', name: 'Demo Trainer Two', phone: '+910000000003', role: 'TRAINER' },
] as const;

export const membershipPlans = [
  { key: 'monthly', name: 'Monthly', durationDays: 30, priceInr: 1500, includesPT: false },
  { key: 'quarterly', name: 'Quarterly', durationDays: 90, priceInr: 4000, includesPT: false },
  { key: 'half-yearly', name: 'Half-yearly', durationDays: 180, priceInr: 7000, includesPT: false },
  { key: 'annual', name: 'Annual with PT', durationDays: 365, priceInr: 18000, includesPT: true },
];

export interface DemoMember {
  name: string;
  dob: string;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  activityLevel: ActivityLevel;
  experience: Experience;
  dietType: DietType;
  allergies: string[];
  medicalFlags: string[];
  injuries: string[];
  trainingDays: Weekday[];
  foodBudget: number;
  plan: string;
  /** Days from today until the subscription ends; negative means already ended. */
  endsInDays: number;
  status: SubscriptionStatus;
}

const member = (
  name: string,
  dob: string,
  body: [Sex, number, number],
  training: [Goal, ActivityLevel, Experience, Weekday[]],
  food: [DietType, string[], number],
  health: [string[], string[]],
  subscription: [string, number, SubscriptionStatus],
): DemoMember => ({
  name,
  dob,
  sex: body[0],
  heightCm: body[1],
  weightKg: body[2],
  goal: training[0],
  activityLevel: training[1],
  experience: training[2],
  trainingDays: training[3],
  dietType: food[0],
  allergies: food[1],
  foodBudget: food[2],
  medicalFlags: health[0],
  injuries: health[1],
  plan: subscription[0],
  endsInDays: subscription[1],
  status: subscription[2],
});

const THREE: Weekday[] = ['MON', 'WED', 'FRI'];
const FOUR: Weekday[] = ['MON', 'TUE', 'THU', 'FRI'];
const SIX: Weekday[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// prettier-ignore
export const members: DemoMember[] = [
  member('Demo Member 01', '1996-04-12', ['MALE', 175, 88], ['FAT_LOSS', 'SEDENTARY', 'BEGINNER', THREE], ['VEG', [], 250], [[], []], ['monthly', 20, 'ACTIVE']),
  member('Demo Member 02', '1999-09-03', ['FEMALE', 160, 68], ['FAT_LOSS', 'LIGHT', 'BEGINNER', FOUR], ['EGG', ['peanut'], 200], [[], []], ['quarterly', 45, 'ACTIVE']),
  member('Demo Member 03', '2001-01-25', ['MALE', 180, 64], ['MUSCLE_GAIN', 'MODERATE', 'INTERMEDIATE', SIX], ['NON_VEG', [], 400], [[], []], ['annual', 200, 'ACTIVE']),
  member('Demo Member 04', '1988-07-19', ['FEMALE', 165, 74], ['RECOMP', 'MODERATE', 'INTERMEDIATE', FOUR], ['VEGAN', ['soy'], 350], [[], ['knee']], ['half-yearly', 90, 'ACTIVE']),
  member('Demo Member 05', '1979-11-30', ['MALE', 170, 92], ['FAT_LOSS', 'SEDENTARY', 'BEGINNER', THREE], ['JAIN', [], 300], [['diabetes', 'high_bp'], ['lower_back']], ['quarterly', 5, 'ACTIVE']),
  member('Demo Member 06', '1994-02-08', ['FEMALE', 158, 52], ['MUSCLE_GAIN', 'LIGHT', 'BEGINNER', FOUR], ['VEG', ['milk'], 250], [[], []], ['monthly', 0, 'DUE']),
  member('Demo Member 07', '1991-05-14', ['MALE', 183, 79], ['ENDURANCE', 'VERY_ACTIVE', 'ADVANCED', SIX], ['NON_VEG', ['shellfish'], 500], [[], ['ankle']], ['annual', 120, 'ACTIVE']),
  member('Demo Member 08', '1967-08-22', ['FEMALE', 155, 63], ['GENERAL', 'LIGHT', 'BEGINNER', ['TUE', 'SAT']], ['VEG', [], 200], [['high_bp'], ['knee', 'shoulder']], ['monthly', -3, 'OVERDUE']),
  member('Demo Member 09', '2010-06-05', ['MALE', 172, 60], ['GENERAL', 'ACTIVE', 'BEGINNER', THREE], ['EGG', [], 250], [[], []], ['quarterly', 60, 'ACTIVE']),
  member('Demo Member 10', '1985-12-17', ['MALE', 168, 81], ['RECOMP', 'MODERATE', 'ADVANCED', SIX], ['NON_VEG', ['gluten'], 450], [[], ['elbow']], ['half-yearly', -20, 'EXPIRED']),
];
