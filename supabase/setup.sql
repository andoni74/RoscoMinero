-- Ejecuta este archivo en Supabase > SQL Editor > New query.
create table if not exists public.rosco_scores (
  id bigint generated always as identity primary key,
  nick text not null check (char_length(btrim(nick)) between 1 and 24),
  played_at timestamptz not null default now(),
  seconds double precision not null check (seconds >= 0 and seconds <= 600),
  correct smallint not null check (correct between 0 and 25),
  errors smallint not null check (errors between 0 and 25),
  pending smallint not null check (pending between 0 and 25),
  completed boolean not null default false,
  sort_seconds double precision generated always as (
    case when completed then seconds else null end
  ) stored,
  sort_correct smallint generated always as (
    case when not completed then correct else null end
  ) stored,
  constraint rosco_scores_counts_sum check (correct + errors + pending = 25)
);

-- Compatibilidad con el primer setup.sql, que exigía 25/25 para marcar completado.
alter table public.rosco_scores
  drop constraint if exists rosco_scores_completed;

create index if not exists rosco_scores_ranking_idx
  on public.rosco_scores (completed desc, sort_seconds asc, sort_correct desc, errors asc, played_at asc);

alter table public.rosco_scores enable row level security;

drop policy if exists "Anyone can read rosco scores" on public.rosco_scores;
create policy "Anyone can read rosco scores"
  on public.rosco_scores for select to anon using (true);

drop policy if exists "Anyone can submit a rosco score" on public.rosco_scores;
create policy "Anyone can submit a rosco score"
  on public.rosco_scores for insert to anon
  with check (
    char_length(btrim(nick)) between 1 and 24
    and seconds between 0 and 600
    and correct between 0 and 25
    and errors between 0 and 25
    and pending between 0 and 25
    and correct + errors + pending = 25
  );

grant select on public.rosco_scores to anon;
grant insert (nick, seconds, correct, errors, pending, completed)
  on public.rosco_scores to anon;
revoke update, delete, truncate, references, trigger
  on public.rosco_scores from anon, authenticated;
