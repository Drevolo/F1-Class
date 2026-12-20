import { describe, expect, it } from 'vitest';
import { cloudMessage } from '@/game/state/cloud';

describe('mensagens de erro da nuvem', () => {
  it('usa a mensagem de objetos de erro do Supabase', () => {
    expect(cloudMessage({ message: 'permission denied for table saves', code: '42501' }))
      .toBe('permission denied for table saves');
  });

  it('aceita Error, string e valores desconhecidos', () => {
    expect(cloudMessage(new Error('falha de rede'))).toBe('falha de rede');
    expect(cloudMessage('sessão expirada')).toBe('sessão expirada');
    expect(cloudMessage({ code: 500 })).toBe('Erro inesperado. Tente novamente.');
    expect(cloudMessage(undefined)).toBe('Erro inesperado. Tente novamente.');
  });
});
