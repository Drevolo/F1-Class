import { describe, expect, it } from 'vitest';
import { createDefaultSave, deserialize, serialize } from '@/game/state/save';

describe('save', () => {
  it('round-trips a damaged part instance (G5)', () => {
    const save = createDefaultSave(99);
    save.engine.parts.pistons = {
      specId: 'piston-stock',
      quality: 0.98,
      damage: 0.42,
      hiddenTolerance: 0.01,
      totalLaps: 120,
    };

    save.secondEngine.parts.pistons.specId=save.engine.parts.pistons.specId;
    const raw = serialize(save);
    const loaded = deserialize(raw);

    expect(loaded).toEqual(save);
    expect(loaded.engine.parts.pistons).toEqual({
      specId: 'piston-stock',
      quality: 0.98,
      damage: 0.42,
      hiddenTolerance: 0.01,
      totalLaps: 120,
    });
  });

  it('rejects unsupported schema versions', () => {
    const bad = JSON.stringify({ schemaVersion: 999, seed: 1, createdAt: 'x', engine: {} });
    expect(() => deserialize(bad)).toThrow(/schemaVersion/);
  });
});
