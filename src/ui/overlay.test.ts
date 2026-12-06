import { describe, expect, it } from 'vitest';
import { createAnimals } from '../game/animal';
import { formatAnimalInspector } from './overlay';

describe('overlay inspector formatting', () => {
  it('exposes the animal name, species, current activity, and favorite genre', () => {
    const [animal] = createAnimals();
    const copy = formatAnimalInspector(animal);

    expect(copy.name).toBe(animal.name);
    expect(copy.species).toBe(animal.species);
    expect(copy.activity).toBe(animal.activity);
    expect(copy.favoriteGenre).toBe(animal.favoriteGenre);
    expect(copy.summary).toContain(animal.name);
    expect(copy.summary).toContain(animal.species);
    expect(copy.summary).toContain(animal.activity);
    expect(copy.summary).toContain(animal.favoriteGenre);
  });
});
