import { describe, expect, it } from 'vitest';
import { advanceAnimals, createAnimals, type Animal } from './animal';

describe('animal behavior', () => {
  it('creates eight uniquely named animals with display activities', () => {
    const animals = createAnimals();

    expect(animals).toHaveLength(8);

    const names = new Set(animals.map((animal) => animal.name));
    expect(names.size).toBe(8);

    for (const animal of animals) {
      expect(animal.id.length).toBeGreaterThan(0);
      expect(animal.species.length).toBeGreaterThan(0);
      expect(animal.favoriteGenre.length).toBeGreaterThan(0);
      expect(animal.activity.trim().length).toBeGreaterThan(0);
      expect(Number.isFinite(animal.position.x)).toBe(true);
      expect(Number.isFinite(animal.position.y)).toBe(true);
      expect(animal.routine.length).toBeGreaterThan(1);
    }
  });

  it('changes positions for a positive elapsed duration when target differs from position', () => {
    const [first] = createAnimals();
    const mover: Animal = {
      ...first,
      position: { x: 2, y: 2 },
      target: { x: 5, y: 2 },
      speed: 1,
      activityRemainingMs: 10_000,
    };

    const [updated] = advanceAnimals([mover], 1000);

    expect(updated.position.x).toBeGreaterThan(2);
    expect(updated.position.x).toBeLessThanOrEqual(5);
    expect(updated.position.y).toBe(2);
    expect(mover.position.x).toBe(2);
  });

  it('preserves finite coordinates when movement vector has zero length', () => {
    const [first] = createAnimals();
    const stationary: Animal = {
      ...first,
      position: { x: 3.5, y: 4.25 },
      target: { x: 3.5, y: 4.25 },
      speed: 1.2,
      activityRemainingMs: 10_000,
    };

    const [updated] = advanceAnimals([stationary], 500);

    expect(Number.isFinite(updated.position.x)).toBe(true);
    expect(Number.isFinite(updated.position.y)).toBe(true);
    expect(updated.position).toEqual({ x: 3.5, y: 4.25 });
  });

  it('rotates an expired activity predictably', () => {
    const [first] = createAnimals();
    const scheduled: Animal = {
      ...first,
      activityIndex: 0,
      activity: first.routine[0].activity,
      target: first.routine[0].target,
      activityDurationMs: first.routine[0].durationMs,
      activityRemainingMs: 400,
    };

    const [updated] = advanceAnimals([scheduled], 500);

    expect(updated.activityIndex).toBe(1);
    expect(updated.activity).toBe(scheduled.routine[1].activity);
    expect(updated.target).toEqual(scheduled.routine[1].target);
    expect(updated.activityRemainingMs).toBe(scheduled.routine[1].durationMs - 100);
  });

  it('rotates predictably when elapsed duration spans more than one activity', () => {
    const [first] = createAnimals();
    const routine = [
      { activity: 'Browsing oak shelves', target: { x: 2, y: 2 }, durationMs: 1000 },
      { activity: 'Reading by the window', target: { x: 6, y: 3 }, durationMs: 1500 },
      { activity: 'Resting on the rug', target: { x: 4, y: 5 }, durationMs: 2000 },
    ];
    const scheduled: Animal = {
      ...first,
      position: { x: 2, y: 2 },
      target: routine[0].target,
      activityIndex: 0,
      activity: routine[0].activity,
      activityDurationMs: routine[0].durationMs,
      activityRemainingMs: 400,
      routine,
    };

    // Consumes remaining 400ms of step 0 + 1500ms of step 1 + 600ms into step 2 = 2500ms
    const [updated] = advanceAnimals([scheduled], 2500);

    expect(updated.activityIndex).toBe(2);
    expect(updated.activity).toBe('Resting on the rug');
    expect(updated.target).toEqual({ x: 4, y: 5 });
    expect(updated.activityRemainingMs).toBe(1400);
    expect(Number.isFinite(updated.position.x)).toBe(true);
    expect(Number.isFinite(updated.position.y)).toBe(true);
  });
});
