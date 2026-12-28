import type { Experience, MuscleGroup } from '../generated/prisma/enums';

// name | muscle group | equipment | level | form cues ; ... | common mistakes ; ... | contraindications , ...
// Contraindications use the same injury keys as MemberProfile.injuries:
// knee, lower_back, shoulder, elbow, wrist, neck, hip, ankle
const ROWS = `
Barbell bench press|CHEST|barbell|INTERMEDIATE|Squeeze shoulder blades together;Lower bar to mid-chest;Drive feet into the floor|Bouncing the bar;Flaring elbows to 90 degrees|shoulder,elbow,wrist
Dumbbell bench press|CHEST|dumbbell|BEGINNER|Keep wrists stacked over elbows;Lower until elbows are just below the bench;Press up and slightly in|Uneven pressing;Losing back tightness|shoulder
Incline dumbbell press|CHEST|dumbbell|INTERMEDIATE|Set bench to 30 degrees;Tuck elbows to about 45 degrees;Control the descent|Bench set too steep;Half reps|shoulder
Machine chest press|CHEST|machine|BEGINNER|Handles level with mid-chest;Keep back on the pad;Stop just short of lockout|Shrugging shoulders;Letting the stack slam|shoulder
Push-up|CHEST|bodyweight|BEGINNER|Hands under shoulders;Body in one straight line;Chest close to the floor|Sagging hips;Partial range|shoulder,wrist
Incline push-up|CHEST|bodyweight|BEGINNER|Hands on a stable bench;Brace the core;Lower chest to the edge|Hips piking up;Neck reaching forward|wrist
Cable fly|CHEST|cable|INTERMEDIATE|Slight bend in elbows;Bring hands together in an arc;Squeeze for one second|Turning it into a press;Too much weight|shoulder
Lat pulldown|BACK|cable|BEGINNER|Pull the bar to the upper chest;Drive elbows down;Lean back only slightly|Pulling behind the neck;Swinging the torso|shoulder
Pull-up|BACK|bodyweight|ADVANCED|Start from a full hang;Pull chest toward the bar;Lower under control|Kipping;Half reps|shoulder,elbow
Assisted pull-up|BACK|machine|BEGINNER|Choose help that allows 8 clean reps;Pull elbows to the ribs;Lower slowly|Bouncing on the pad;Shrugging|shoulder,elbow
Seated cable row|BACK|cable|BEGINNER|Sit tall;Pull the handle to the navel;Squeeze shoulder blades|Rocking back and forth;Rounding the back|lower_back
One-arm dumbbell row|BACK|dumbbell|BEGINNER|Support one hand on the bench;Pull elbow to the hip;Keep hips square|Twisting the torso;Yanking the weight|wrist
Bent-over barbell row|BACK|barbell|INTERMEDIATE|Hinge until torso is near parallel;Keep a neutral spine;Pull to the lower ribs|Standing too upright;Rounding the back|lower_back
Chest-supported row|BACK|dumbbell|BEGINNER|Chest stays on the pad;Pull elbows back;Pause at the top|Lifting the chest;Shrugging|neck
Face pull|BACK|cable|BEGINNER|Set rope at face height;Pull toward the eyes;Finish with thumbs behind|Too heavy;Pulling to the chest|-
Conventional deadlift|BACK|barbell|ADVANCED|Bar over mid-foot;Brace before the pull;Push the floor away|Rounding the back;Jerking the bar|lower_back,hip
Back extension|BACK|bodyweight|BEGINNER|Hinge at the hips;Rise to a straight line;Squeeze glutes|Over-arching at the top;Moving too fast|lower_back
Seated dumbbell shoulder press|SHOULDERS|dumbbell|BEGINNER|Back against the pad;Press overhead without shrugging;Lower to ear level|Arching the lower back;Clashing dumbbells|shoulder,neck
Overhead barbell press|SHOULDERS|barbell|INTERMEDIATE|Squeeze glutes;Move head back then through;Lock out over mid-foot|Leaning back;Pressing in front of the body|shoulder,lower_back,wrist
Dumbbell lateral raise|SHOULDERS|dumbbell|BEGINNER|Lead with the elbows;Raise to shoulder height;Lower slowly|Swinging;Raising above shoulder height|shoulder
Cable lateral raise|SHOULDERS|cable|INTERMEDIATE|Stand side-on to the pulley;Keep a soft elbow;Control the return|Shrugging;Using the torso|shoulder
Reverse pec deck|SHOULDERS|machine|BEGINNER|Chest on the pad;Open arms wide;Pause at the back|Too much weight;Short range|-
Landmine press|SHOULDERS|barbell|INTERMEDIATE|Half-kneel for stability;Press up and forward;Reach at the top|Leaning sideways;Flaring the ribs|wrist
Dumbbell biceps curl|BICEPS|dumbbell|BEGINNER|Elbows pinned to the sides;Turn palms up;Lower fully|Swinging;Elbows drifting forward|elbow
Hammer curl|BICEPS|dumbbell|BEGINNER|Keep palms facing in;Curl without swinging;Lower for two seconds|Using momentum;Short range|elbow
EZ-bar curl|BICEPS|barbell|INTERMEDIATE|Grip the angled part;Keep torso still;Squeeze at the top|Leaning back;Dropping the bar|elbow,lower_back
Cable curl|BICEPS|cable|BEGINNER|Step back for tension;Elbows still;Slow return|Pulling with the shoulders;Bent wrists|elbow
Triceps rope pushdown|TRICEPS|cable|BEGINNER|Elbows by the ribs;Spread the rope at the bottom;Return to 90 degrees|Leaning over the rope;Elbows moving|elbow
Overhead dumbbell triceps extension|TRICEPS|dumbbell|INTERMEDIATE|Elbows point forward;Lower behind the head;Keep ribs down|Flaring elbows;Arching the back|elbow,shoulder
Close-grip bench press|TRICEPS|barbell|INTERMEDIATE|Hands at shoulder width;Tuck elbows;Lower to the lower chest|Grip too narrow;Flaring elbows|elbow,wrist,shoulder
Bench dip|TRICEPS|bodyweight|BEGINNER|Hands beside the hips;Lower until elbows reach 90 degrees;Keep back near the bench|Going too deep;Shrugging|shoulder,wrist
Barbell back squat|QUADS|barbell|INTERMEDIATE|Brace before you descend;Knees track over toes;Drive up through mid-foot|Heels lifting;Knees caving in|knee,lower_back,hip
Goblet squat|QUADS|dumbbell|BEGINNER|Hold the weight at the chest;Sit between the hips;Keep chest tall|Rounding forward;Heels lifting|knee
Leg press|QUADS|machine|BEGINNER|Feet shoulder-width on the platform;Lower to 90 degrees;Do not lock the knees|Hips lifting off the pad;Locking knees hard|knee,lower_back
Leg extension|QUADS|machine|BEGINNER|Align knee with the pivot;Pause at the top;Lower slowly|Kicking the weight;Too heavy|knee
Bulgarian split squat|QUADS|dumbbell|ADVANCED|Rear foot on the bench;Drop straight down;Push through the front heel|Front foot too close;Leaning sideways|knee,hip,ankle
Walking lunge|QUADS|dumbbell|INTERMEDIATE|Take a long step;Lower the back knee softly;Keep torso tall|Short steps;Knee caving in|knee,ankle,hip
Box squat to bench|QUADS|bodyweight|BEGINNER|Sit back to the bench;Touch lightly;Stand without rocking|Dropping onto the bench;Knees caving in|-
Step-up|QUADS|bodyweight|BEGINNER|Whole foot on the box;Push through the heel;Step down slowly|Pushing off the back leg;Box too high|knee,ankle
Romanian deadlift|HAMSTRINGS|barbell|INTERMEDIATE|Push hips back;Bar close to the legs;Stop at a hamstring stretch|Squatting the weight;Rounding the back|lower_back
Dumbbell Romanian deadlift|HAMSTRINGS|dumbbell|BEGINNER|Soft knees;Hips back;Dumbbells slide along the thighs|Bending the knees too much;Looking up|lower_back
Seated leg curl|HAMSTRINGS|machine|BEGINNER|Pad just above the heels;Curl fully;Return slowly|Hips lifting;Short range|-
Lying leg curl|HAMSTRINGS|machine|BEGINNER|Hips pressed down;Curl heels to glutes;Control the return|Arching the back;Jerking|lower_back
Hip thrust|GLUTES|barbell|INTERMEDIATE|Upper back on the bench;Chin tucked;Finish with shins vertical|Over-arching the back;Feet too far out|hip
Glute bridge|GLUTES|bodyweight|BEGINNER|Feet flat and close;Squeeze glutes at the top;Hold for one second|Pushing with the lower back;Rushing|-
Cable glute kickback|GLUTES|cable|BEGINNER|Hold the frame;Kick back without arching;Squeeze and return|Swinging the leg;Arching the back|lower_back
Hip abduction machine|GLUTES|machine|BEGINNER|Sit tall;Push knees apart;Close slowly|Using momentum;Slouching|hip
Standing calf raise|CALVES|machine|BEGINNER|Full stretch at the bottom;Rise onto the big toe;Pause at the top|Bouncing;Short range|ankle
Seated calf raise|CALVES|machine|BEGINNER|Pad above the knees;Lower heels fully;Pause at the top|Bouncing;Too much weight|ankle
Front plank|CORE|bodyweight|BEGINNER|Elbows under shoulders;Squeeze glutes;Breathe steadily|Sagging hips;Holding the breath|shoulder
Dead bug|CORE|bodyweight|BEGINNER|Press lower back into the floor;Move opposite arm and leg;Exhale as you extend|Back arching;Moving too fast|-
Side plank|CORE|bodyweight|BEGINNER|Elbow under shoulder;Lift hips high;Keep neck neutral|Hips dropping;Rolling forward|shoulder
Cable woodchop|CORE|cable|INTERMEDIATE|Rotate through the upper back;Pivot the back foot;Control the return|Pulling only with the arms;Twisting the lower back|lower_back
Hanging knee raise|CORE|bodyweight|INTERMEDIATE|Hang without swinging;Curl the pelvis up;Lower slowly|Swinging;Only lifting the thighs|shoulder,elbow
Bird dog|CORE|bodyweight|BEGINNER|Hands under shoulders;Reach opposite arm and leg;Keep hips level|Rotating the hips;Arching the back|wrist
Treadmill incline walk|CARDIO|treadmill|BEGINNER|Keep a pace where you can talk;Stand tall;Swing the arms|Holding the rails;Too steep too soon|ankle
Stationary cycling|CARDIO|exercise bike|BEGINNER|Set seat at hip height;Slight knee bend at the bottom;Smooth cadence|Seat too low;Hunching|-
Elliptical trainer|CARDIO|elliptical|BEGINNER|Whole foot on the pedal;Stay upright;Push and pull the handles|Leaning on the handles;Only using momentum|-
Rowing machine|CARDIO|rower|INTERMEDIATE|Push with legs first;Then lean and pull;Reverse the order back|Pulling with arms first;Rounding the back|lower_back
Treadmill jog|CARDIO|treadmill|INTERMEDIATE|Land softly under the hips;Keep shoulders relaxed;Short quick steps|Overstriding;Holding the rails|knee,ankle,hip
`;

export const INJURY_KEYS = [
  'knee',
  'lower_back',
  'shoulder',
  'elbow',
  'wrist',
  'neck',
  'hip',
  'ankle',
] as const;

type Row = [string, MuscleGroup, string, Experience, string, string, string];

export const exercises = ROWS.trim()
  .split('\n')
  .map((row) => {
    const cells = row.split('|');
    if (cells.length !== 7) throw new Error(`Expected 7 columns in exercise row: ${row}`);
    const [name, muscleGroup, equipment, level, cues, mistakes, contra] = cells as Row;
    return {
      name,
      muscleGroup,
      equipment,
      level,
      formCues: cues.split(';'),
      commonMistakes: mistakes.split(';'),
      contraindications: contra === '-' ? [] : contra.split(','),
    };
  });
