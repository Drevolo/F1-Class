import { describe, expect, it } from 'vitest';
import { useAppStore } from '@/game/state/store';

describe('research (store)', () => {
  it('starts and advances a research project and debits cash', () => {
    useAppStore.getState().newGame(1);
    // set a known state
    useAppStore.setState((s) => ({
      save: { ...s.save, team: { ...s.save.team, cash: 100000 }, research: { fluxo: { status: 'done', progress: 100 } } },
    }));
    const before = useAppStore.getState().save.team.cash;
    const start = useAppStore.getState().startResearch('turbo'); // requires fluxo (done)
    expect(start.ok).toBe(true);
    const afterStart = useAppStore.getState().save;
    expect(afterStart.team.cash).toBe(before - 32000);
    expect(afterStart.research.turbo.status).toBe('active');

    const adv = useAppStore.getState().advanceResearch('turbo');
    expect(adv.ok).toBe(true);
    expect(useAppStore.getState().save.research.turbo.progress).toBeGreaterThan(0);
  });

  it('blocks start when requirement missing or cash insufficient', () => {
    useAppStore.getState().newGame(1);
    useAppStore.setState((s) => ({ save: { ...s.save, team: { ...s.save.team, cash: 1000 }, research: {} } }));
    const noReq = useAppStore.getState().startResearch('turbo'); // needs fluxo
    expect(noReq.ok).toBe(false);
    const poor = useAppStore.getState().startResearch('liga'); // no req but no cash
    expect(poor.ok).toBe(false);
  });
});
