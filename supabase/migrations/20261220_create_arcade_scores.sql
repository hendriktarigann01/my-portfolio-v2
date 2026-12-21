create table if not exists public.arcade_scores (
  id uuid primary key default gen_random_uuid(),
  game_slug text not null check (
    game_slug in (
      'star-drop',
      'decibel-rush',
      'mind-arena',
      'cipher-flip',
      'mole-blitz',
      'shard-puzzle'
    )
  ),
  mode text not null default 'default',
  player_name text not null check (char_length(trim(player_name)) between 2 and 20),
  score integer not null check (score >= 0),
  duration_ms integer check (duration_ms is null or duration_ms >= 0),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_arcade_scores_leaderboard
  on public.arcade_scores (game_slug, mode, score desc, duration_ms asc);

alter table public.arcade_scores enable row level security;

drop policy if exists "Public read arcade scores" on public.arcade_scores;
create policy "Public read arcade scores"
  on public.arcade_scores
  for select
  using (true);
