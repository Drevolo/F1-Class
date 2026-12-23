-- Cloud save do F1 Class. Execute no SQL Editor do Supabase.
-- A chave anon/publishable é pública: a segurança vem do RLS + grants abaixo.

create table if not exists public.saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  story_id text not null,
  raw text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, story_id)
);

alter table public.saves enable row level security;

-- Privilégios da role autenticada (sem isso o PostgREST retorna "permission denied").
grant select, insert, update, delete on public.saves to authenticated;

drop policy if exists "saves_select_own" on public.saves;
create policy "saves_select_own" on public.saves
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "saves_insert_own" on public.saves;
create policy "saves_insert_own" on public.saves
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "saves_update_own" on public.saves;
create policy "saves_update_own" on public.saves
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "saves_delete_own" on public.saves;
create policy "saves_delete_own" on public.saves
  for delete to authenticated using (auth.uid() = user_id);

-- updated_at sempre reflete o servidor, mesmo quando o relógio do cliente difere.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists saves_touch_updated_at on public.saves;
create trigger saves_touch_updated_at
  before update on public.saves
  for each row execute function public.touch_updated_at();
