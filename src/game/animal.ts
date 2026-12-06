export type AnimalSpecies =
  | 'Cat'
  | 'Fox'
  | 'Rabbit'
  | 'Bear'
  | 'Owl'
  | 'Hedgehog'
  | 'Deer'
  | 'Raccoon';

export interface GridPoint {
  x: number;
  y: number;
}

export interface AnimalRoutineStep {
  activity: string;
  target: GridPoint;
  durationMs: number;
}

export interface Animal {
  id: string;
  name: string;
  species: AnimalSpecies;
  personality: string;
  favoriteGenre: string;
  currentBook: string;
  position: GridPoint;
  target: GridPoint;
  speed: number;
  activity: string;
  activityIndex: number;
  activityDurationMs: number;
  activityRemainingMs: number;
  routine: ReadonlyArray<AnimalRoutineStep>;
}

export const ROOM_BOUNDS = {
  minX: 0.7,
  maxX: 8.3,
  minY: 0.7,
  maxY: 6.3,
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampPoint(point: GridPoint): GridPoint {
  return {
    x: clamp(point.x, ROOM_BOUNDS.minX, ROOM_BOUNDS.maxX),
    y: clamp(point.y, ROOM_BOUNDS.minY, ROOM_BOUNDS.maxY),
  };
}

function moveToward(
  current: GridPoint,
  target: GridPoint,
  speed: number,
  durationMs: number,
): GridPoint {
  if (durationMs <= 0 || speed <= 0) {
    return { x: current.x, y: current.y };
  }

  const dx = target.x - current.x;
  const dy = target.y - current.y;
  const distance = Math.hypot(dx, dy);

  if (distance <= 1e-6) {
    return { x: current.x, y: current.y };
  }

  const maxStep = speed * (durationMs / 1000);
  if (maxStep >= distance) {
    return clampPoint(target);
  }

  const ratio = maxStep / distance;
  return clampPoint({
    x: current.x + dx * ratio,
    y: current.y + dy * ratio,
  });
}

function createAnimal(
  id: string,
  name: string,
  species: AnimalSpecies,
  personality: string,
  favoriteGenre: string,
  currentBook: string,
  speed: number,
  routine: ReadonlyArray<AnimalRoutineStep>,
  initialOffsetMs = 0,
): Animal {
  const firstStep = routine[0];
  const base: Animal = {
    id,
    name,
    species,
    personality,
    favoriteGenre,
    currentBook,
    position: clampPoint(firstStep.target),
    target: clampPoint(firstStep.target),
    speed,
    activity: firstStep.activity,
    activityIndex: 0,
    activityDurationMs: firstStep.durationMs,
    activityRemainingMs: firstStep.durationMs,
    routine,
  };

  return initialOffsetMs > 0 ? advanceAnimal(base, initialOffsetMs) : base;
}

/**
 * Returns the initial eight cozy library residents with deterministic routines.
 */
export function createAnimals(): Animal[] {
  return [
    createAnimal(
      'milo',
      'Milo',
      'Cat',
      'Quiet',
      'Poetry',
      'Rain on the Skylight',
      0.55,
      [
        { activity: 'Reading by the warm lamp', target: { x: 2.2, y: 4.8 }, durationMs: 12_000 },
        { activity: 'Browsing the poetry shelf', target: { x: 1.4, y: 1.6 }, durationMs: 9_000 },
        { activity: 'Resting on the woven rug', target: { x: 4.1, y: 3.7 }, durationMs: 11_000 },
      ],
      1_500,
    ),
    createAnimal(
      'juniper',
      'Juniper',
      'Fox',
      'Curious',
      'Folklore',
      'Lanterns of the North',
      0.72,
      [
        { activity: 'Browsing oak bookshelves', target: { x: 3.1, y: 1.4 }, durationMs: 8_500 },
        { activity: 'Selecting a new volume', target: { x: 6.4, y: 1.5 }, durationMs: 7_500 },
        { activity: 'Reading at the study table', target: { x: 5.2, y: 3.2 }, durationMs: 12_500 },
      ],
      3_000,
    ),
    createAnimal(
      'clover',
      'Clover',
      'Rabbit',
      'Bookish',
      'Botany',
      'Pressed Ferns & Moss',
      0.62,
      [
        { activity: 'Admiring the potted ferns', target: { x: 7.4, y: 2.3 }, durationMs: 8_000 },
        { activity: 'Reading field notes', target: { x: 4.4, y: 2.8 }, durationMs: 11_500 },
        { activity: 'Checking the botanical shelf', target: { x: 5.0, y: 1.4 }, durationMs: 9_500 },
      ],
      2_200,
    ),
    createAnimal(
      'barnaby',
      'Barnaby',
      'Bear',
      'Gentle',
      'Natural History',
      'Rivers of the Valley',
      0.42,
      [
        { activity: 'Reading at the timber table', target: { x: 3.4, y: 3.4 }, durationMs: 14_000 },
        { activity: 'Returning a heavy atlas', target: { x: 7.1, y: 5.1 }, durationMs: 9_000 },
        { activity: 'Browsing the tall stacks', target: { x: 2.0, y: 1.5 }, durationMs: 10_000 },
      ],
      4_500,
    ),
    createAnimal(
      'opal',
      'Opal',
      'Owl',
      'Scholarly',
      'Astronomy',
      'Star Charts for Winter',
      0.58,
      [
        { activity: 'Tending the circulation desk', target: { x: 7.0, y: 4.9 }, durationMs: 13_000 },
        { activity: 'Organising returned books', target: { x: 5.9, y: 1.6 }, durationMs: 8_500 },
        { activity: 'Reviewing star almanacs', target: { x: 6.4, y: 3.9 }, durationMs: 11_000 },
      ],
      800,
    ),
    createAnimal(
      'bramble',
      'Bramble',
      'Hedgehog',
      'Tidy',
      'Mystery',
      'The Brass Key',
      0.48,
      [
        { activity: 'Reading on a soft cushion', target: { x: 2.5, y: 5.3 }, durationMs: 11_000 },
        { activity: 'Straightening bookends', target: { x: 1.5, y: 2.8 }, durationMs: 8_500 },
        { activity: 'Borrowing a mystery novel', target: { x: 6.7, y: 5.3 }, durationMs: 9_500 },
      ],
      5_100,
    ),
    createAnimal(
      'willow',
      'Willow',
      'Deer',
      'Thoughtful',
      'Travelogues',
      'Postcards from the Coast',
      0.64,
      [
        { activity: 'Browsing coastal travelogues', target: { x: 4.1, y: 1.5 }, durationMs: 9_500 },
        { activity: 'Pausing by the reading lamp', target: { x: 1.8, y: 4.4 }, durationMs: 10_500 },
        { activity: 'Chatting softly by the rug', target: { x: 4.8, y: 4.5 }, durationMs: 9_000 },
      ],
      2_700,
    ),
    createAnimal(
      'pip',
      'Pip',
      'Raccoon',
      'Social',
      'Picture Books',
      'The Midnight Train',
      0.68,
      [
        { activity: 'Greeting visitors at the rug', target: { x: 4.6, y: 4.2 }, durationMs: 8_000 },
        { activity: 'Checking the circulation desk', target: { x: 6.5, y: 5.1 }, durationMs: 8_500 },
        { activity: 'Browsing illustrated stories', target: { x: 2.8, y: 2.1 }, durationMs: 9_000 },
      ],
      1_100,
    ),
  ];
}

function advanceAnimal(animal: Animal, elapsedMs: number): Animal {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || animal.routine.length === 0) {
    return {
      ...animal,
      position: clampPoint(animal.position),
      target: clampPoint(animal.target),
    };
  }

  let position = clampPoint(animal.position);
  let target = clampPoint(animal.target);
  let activityIndex =
    ((animal.activityIndex % animal.routine.length) + animal.routine.length) %
    animal.routine.length;
  let activity = animal.activity;
  let activityDurationMs = animal.activityDurationMs;
  let activityRemainingMs = Math.max(0, animal.activityRemainingMs);
  let remainingElapsed = elapsedMs;

  while (remainingElapsed > 0) {
    if (remainingElapsed < activityRemainingMs) {
      position = moveToward(position, target, animal.speed, remainingElapsed);
      activityRemainingMs -= remainingElapsed;
      remainingElapsed = 0;
    } else {
      position = moveToward(position, target, animal.speed, activityRemainingMs);
      remainingElapsed -= activityRemainingMs;

      activityIndex = (activityIndex + 1) % animal.routine.length;
      const nextStep = animal.routine[activityIndex];
      activity = nextStep.activity;
      target = clampPoint(nextStep.target);
      activityDurationMs = nextStep.durationMs;
      activityRemainingMs = nextStep.durationMs;

      if (activityDurationMs <= 0) {
        break;
      }
    }
  }

  return {
    ...animal,
    position,
    target,
    activity,
    activityIndex,
    activityDurationMs,
    activityRemainingMs,
  };
}

/**
 * Advances every animal deterministically over `elapsedMs` without mutating input state.
 */
export function advanceAnimals(
  animals: ReadonlyArray<Animal>,
  elapsedMs: number,
): Animal[] {
  return animals.map((animal) => advanceAnimal(animal, elapsedMs));
}
