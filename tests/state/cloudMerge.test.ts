import { describe, expect, it } from 'vitest';
import { hashRaw, planSync, type RemoteStory, type SyncMark } from '@/game/state/cloudMerge';

const RAW_A = '{"story":"A","day":1}';
const RAW_A2 = '{"story":"A","day":2}';
const RAW_B = '{"story":"B","day":9}';
const remote = (storyId: string, raw: string, updatedAt: string): RemoteStory => ({ storyId, raw, updatedAt });

describe('sincronização de carreiras', () => {
  it('importa uma história que só existe na nuvem', () => {
    const plan = planSync({ a: RAW_A }, [remote('b', RAW_B, '2026-01-02T00:00:00Z')], {});
    expect(plan.stories).toEqual({ a: RAW_A, b: RAW_B });
    expect(plan.push).toEqual(['a']);
    expect(plan.marks.b.remoteAt).toBe(Date.parse('2026-01-02T00:00:00Z'));
  });

  it('aceita a versão remota quando a local não mudou desde a última sincronização', () => {
    const marks: Record<string, SyncMark> = {
      a: { hash: hashRaw(RAW_A), remoteAt: Date.parse('2026-01-01T00:00:00Z') },
    };
    const plan = planSync(
      { a: RAW_A },
      [remote('a', RAW_A2, '2026-01-03T00:00:00Z')],
      marks,
    );
    expect(plan.stories.a).toBe(RAW_A2);
    expect(plan.push).toEqual([]);
    expect(plan.marks.a.hash).toBe(hashRaw(RAW_A2));
  });

  it('preserva a versão local e agenda o envio quando ela mudou', () => {
    const marks: Record<string, SyncMark> = {
      a: { hash: hashRaw(RAW_A), remoteAt: Date.parse('2026-01-01T00:00:00Z') },
    };
    const plan = planSync(
      { a: RAW_A2 },
      [remote('a', RAW_A, '2026-01-05T00:00:00Z')],
      marks,
    );
    expect(plan.stories.a).toBe(RAW_A2);
    expect(plan.push).toEqual(['a']);
  });

  it('não repete envios de histórias já sincronizadas', () => {
    const marks: Record<string, SyncMark> = {
      a: { hash: hashRaw(RAW_A), remoteAt: Date.parse('2026-01-01T00:00:00Z') },
    };
    const plan = planSync({ a: RAW_A }, [remote('a', RAW_A, '2026-01-01T00:00:00Z')], marks);
    expect(plan.push).toEqual([]);
    expect(plan.marks.a).toEqual(marks.a);
  });

  it('envia histórias locais novas e mantém o hash estável', () => {
    const plan = planSync({ a: RAW_A, b: RAW_B }, [], {});
    expect(new Set(plan.push)).toEqual(new Set(['a', 'b']));
    expect(hashRaw(RAW_A)).toBe(hashRaw(RAW_A));
    expect(hashRaw(RAW_A)).not.toBe(hashRaw(RAW_A2));
  });
});
