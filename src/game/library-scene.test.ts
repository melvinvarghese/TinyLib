import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: {
    Scene: class {},
  },
}));

import { createIsometricPoint } from './library-scene';

describe('isometric projection', () => {
  it('converts the room origin to the expected center anchor', () => {
    const origin = createIsometricPoint(0, 0, 76, 38);
    expect(origin).toEqual({ x: 0, y: 0 });
  });

  it('maps diagonal grid positions consistently', () => {
    const tileWidth = 76;
    const tileHeight = 38;

    const diag1 = createIsometricPoint(1, 1, tileWidth, tileHeight);
    const diag2 = createIsometricPoint(2, 2, tileWidth, tileHeight);
    const right = createIsometricPoint(2, 0, tileWidth, tileHeight);
    const left = createIsometricPoint(0, 2, tileWidth, tileHeight);

    expect(diag1).toEqual({ x: 0, y: tileHeight });
    expect(diag2).toEqual({ x: 0, y: tileHeight * 2 });
    expect(right).toEqual({ x: tileWidth, y: tileHeight });
    expect(left).toEqual({ x: -tileWidth, y: tileHeight });
  });
});
