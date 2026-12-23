import { describe, expect, it } from 'vitest';
import {
  CHAMPION_PRIZE, payment, payrollBreakdown, playerWins, sponsorWinBonus,
} from '@/game/sim/economy';
import { settle } from '@/game/sim/teamRace';
import { createDefaultSave, deserialize, serialize } from '@/game/state/save';
import { contract } from '@/game/state/drivers';
import { rivals } from '@/game/data/field';
import { getTrackById } from '@/game/data/tracks';
import { raceDay } from '@/game/data/development';

function finalRound(wonTitle: boolean, wins = 0) {
  const raw = createDefaultSave(3);
  const s = contract(contract(raw, 0, raw.roster[0].name), 1, raw.roster[5].name);
  s.season.round = s.season.calendar.length;
  s.day = raceDay(s.season.round);
  s.season.calendar = s.season.calendar.map((e) => ({ ...e, completed: e.round < s.season.round }));
  s.season.history = s.season.calendar.slice(0, -1).map((e) => ({
    ...e, position: 5, points: 0, prizeMoney: 0, totalTimeSec: 5000, failed: false, income: 0, expense: 0,
  }));
  s.season.standings = [
    ...rivals.map((r, i) => ({
      teamId: r.id, name: r.team, points: wonTitle ? 0 : 100 + i, wins: wonTitle ? 0 : 5,
    })),
    { teamId: 'player', name: 'Halcyon', points: wonTitle ? 108 : 0, wins },
    { teamId: 'second', name: 'Halcyon', points: 0, wins: 0 },
  ];
  s.team.sponsor = 'Banco Atlas';
  s.team.sponsorUntil = s.season.round;
  const track = getTrackById(s.season.calendar[s.season.round - 1].trackId)!;
  s.session = { lap: track.laps, strategy: { start: 'médio', stops: {}, pace: {} } };
  return s;
}

describe('Premiação de campeonato e patrocínio por vitórias', () => {
  it('escala o patrocínio linearmente com as vitórias da temporada', () => {
    expect(sponsorWinBonus(undefined, 5)).toBe(0);
    expect(sponsorWinBonus('Banco Atlas', 0)).toBe(0);
    const one = payment('Banco Atlas', 0, 1) - payment('Banco Atlas', 0, 0);
    expect(payment('Banco Atlas', 0, 4) - payment('Banco Atlas', 0, 2)).toBe(one * 2);
    expect(payment('Banco Atlas', 1, 4) - payment('Banco Atlas', 1, 0)).toBe(one * 4);
    expect(playerWins(finalRound(true, 3).season.standings)).toBe(3);
  });

  it('paga o prêmio de campeão somente ao vencer o título na última etapa', () => {
    const won = finalRound(true, 5);
    const settled = settle(won)!;
    const record = settled.season.history.at(-1)!;
    expect(record.championBonus).toBe(CHAMPION_PRIZE);
    expect(record.prizeMoney).toBeGreaterThanOrEqual(CHAMPION_PRIZE);
    expect(settled.team.prizeMoney).toBe(won.team.prizeMoney + record.prizeMoney);
    expect(settled.team.cash).toBe(won.team.cash + record.income! - payrollBreakdown(won).total);
    expect(deserialize(serialize(settled)).season.history.at(-1)!.championBonus).toBe(CHAMPION_PRIZE);

    const lost = settle(finalRound(false, 5))!;
    expect(lost.season.history.at(-1)!.championBonus).toBe(0);
    expect(lost.team.cash).toBeLessThan(settled.team.cash);
  });

  it('aplica o bônus de vitórias no repasse do patrocinador da etapa', () => {
    const s = finalRound(false, 4);
    const before = s.team.cash;
    const settled = settle(s)!;
    const gp = settled.season.history.at(-1)!;
    const expectedFunding = payment('Banco Atlas', gp.position, playerWins(settled.season.standings));
    expect(expectedFunding).toBeGreaterThan(payment('Banco Atlas', gp.position, 0));
    expect(settled.team.sponsorsIncome - s.team.sponsorsIncome).toBe(expectedFunding);
    expect(settled.team.cash).toBe(before + gp.income! - payrollBreakdown(s).total);
  });
});
