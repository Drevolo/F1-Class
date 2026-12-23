// Cliente Supabase. Toda a persistência local continua no navegador:
// a nuvem é uma camada opcional de sincronização entre dispositivos.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { RemoteStory } from './cloudMerge';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const cloudEnabled = (): boolean => !!(url && anonKey);

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (!cloudEnabled()) throw new Error('Sincronização não configurada.');
  client ??= createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return client;
}

/** Erros do Supabase são objetos com `message`; evita exibir `[object Object]`. */
export function cloudMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  if (typeof error === 'string') return error;
  return 'Erro inesperado. Tente novamente.';
}

function fail(error: unknown): never {
  throw new Error(cloudMessage(error));
}

export interface CloudSession {
  email: string;
  confirmed: boolean;
}

export async function cloudSession(): Promise<CloudSession | null> {
  const { data, error } = await db().auth.getSession();
  if (error) fail(error);
  if (!data.session?.user) return null;
  return { email: data.session.user.email ?? '', confirmed: true };
}

export async function cloudSignIn(email: string, password: string): Promise<CloudSession> {
  const { data, error } = await db().auth.signInWithPassword({ email, password });
  if (error) fail(error);
  if (!data.user) fail('Não foi possível entrar.');
  return { email: data.user.email ?? email, confirmed: true };
}

export async function cloudSignUp(email: string, password: string): Promise<CloudSession> {
  const { data, error } = await db().auth.signUp({ email, password });
  if (error) fail(error);
  if (!data.user) fail('Não foi possível criar a conta.');
  return {
    email: data.user.email ?? email,
    confirmed: !!data.session,
  };
}

export async function cloudSignOut(): Promise<void> {
  const { error } = await db().auth.signOut();
  if (error) fail(error);
}

export async function cloudPull(): Promise<RemoteStory[]> {
  const { data, error } = await db()
    .from('saves')
    .select('story_id, raw, updated_at');
  if (error) fail(error);
  return (data ?? []).map((row) => ({
    storyId: String(row.story_id),
    raw: String(row.raw),
    updatedAt: String(row.updated_at),
  }));
}

/** Retorna o updated_at gerado pelo servidor, usado como marca de sincronização. */
export async function cloudPush(storyId: string, raw: string): Promise<string> {
  const { data: auth, error: authError } = await db().auth.getUser();
  if (authError) fail(authError);
  if (!auth.user) fail('Não foi possível identificar a conta.');
  const { data, error } = await db()
    .from('saves')
    .upsert(
      { user_id: auth.user.id, story_id: storyId, raw },
      { onConflict: 'user_id,story_id' },
    )
    .select('updated_at')
    .single();
  if (error) fail(error);
  return String(data.updated_at);
}

/** Remove a história desta conta na nuvem. A política RLS limita ao próprio usuário. */
export async function cloudDelete(storyId: string): Promise<void> {
  const { data: auth, error: authError } = await db().auth.getUser();
  if (authError) fail(authError);
  if (!auth.user) fail('Não foi possível identificar a conta.');
  const { error } = await db()
    .from('saves')
    .delete()
    .eq('user_id', auth.user.id)
    .eq('story_id', storyId);
  if (error) fail(error);
}
