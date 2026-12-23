import { describe, expect, it } from 'vitest';
import { stepTrim } from '@/ui/Slider';

describe('Acerto por botões', () => {
  it('aumenta e diminui respeitando a precisão do passo', () => {
    expect(stepTrim(12.3, 0.1, 11, 14.5, 1)).toBe(12.4);
    expect(stepTrim(12.3, 0.1, 11, 14.5, -1)).toBe(12.2);
    expect(stepTrim(28, 1, 14, 40, 1)).toBe(29);
    expect(stepTrim(7000, 100, 7000, 9000, -1)).toBe(7000);
  });

  it('não ultrapassa os limites do motor', () => {
    expect(stepTrim(14.5, 0.1, 11, 14.5, 1)).toBe(14.5);
    expect(stepTrim(11, 0.1, 11, 14.5, -1)).toBe(11);
    expect(stepTrim(40, 1, 14, 40, 1)).toBe(40);
  });
});
