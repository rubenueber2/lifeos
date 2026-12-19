-- LifeOS — esquema do Supabase. Rode inteiro no SQL Editor do projeto (é idempotente).
-- Cada usuário só enxerga e altera as próprias linhas (Row Level Security).

create table if not exists public.plans (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null,
  name       text not null,
  start_year int  not null,
  end_year   int  not null,
  position   int  not null default 0,
  primary key (user_id, id)
);

create table if not exists public.categories (
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id       text not null,
  name     text not null,
  color    text not null,
  icon     text not null,
  position int  not null default 0,
  primary key (user_id, id)
);

create table if not exists public.goals (
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id           text not null,
  plan_id      text not null,
  category_id  text not null,
  title        text not null,
  description  text not null default '',
  deadline     date,
  completed_at date,
  progress     int  not null default 0 check (progress between 0 and 100),
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  reward       text not null default '',
  notes        text not null default '',
  tasks        jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists goals_user_plan_idx on public.goals (user_id, plan_id);

alter table public.plans      enable row level security;
alter table public.categories enable row level security;
alter table public.goals      enable row level security;

drop policy if exists "own rows" on public.plans;
drop policy if exists "own rows" on public.categories;
drop policy if exists "own rows" on public.goals;

create policy "own rows" on public.plans      for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.goals      for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Permissões explícitas (valem mesmo com "Grant API access to new tables automatically" desmarcado):
-- só usuários logados acessam as tabelas, e ainda assim limitados às próprias linhas pelas políticas acima.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.plans, public.categories, public.goals to authenticated;

-- A chave pública (anon) não deve ter acesso nenhum às tabelas.
revoke all on public.plans, public.categories, public.goals from anon;
