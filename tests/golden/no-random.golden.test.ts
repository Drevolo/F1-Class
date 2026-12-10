/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

const modules = import.meta.glob('/src/game/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('golden: determinism guardrails', () => {
  it('G4 - no Math.random in src/game', () => {
    const offenders = Object.entries(modules)
      .filter(([, source]) => source.includes('Math.random'))
      .map(([path]) => path);
    expect(offenders).toEqual([]);
  });
});
