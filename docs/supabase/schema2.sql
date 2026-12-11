-- رنين — الجزء الثاني: اللعبة واللحظات والشحن التجريبي

create table if not exists public.room_games (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 180),
  mood text not null default '🙂',
  created_at timestamptz not null default now()
);
create index if not exists moments_time on public.moments (created_at desc);

create table if not exists public.moment_likes (
  moment_id uuid not null references public.moments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (moment_id, user_id)
);

create table if not exists public.moment_comments (
  id uuid primary key default gen_random_uuid(),
  moment_id uuid not null references public.moments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 90),
  created_at timestamptz not null default now()
);

-- شحن تجريبي: بيزوّد عملات للمستخدم اللي عامل دخول بس، بسقف واضح، وبيتسجل في الدفتر
create or replace function public.demo_topup(p_coins integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); bal integer;
begin
  if me is null then raise exception 'auth required'; end if;
  if p_coins is null or p_coins < 1 or p_coins > 400 then raise exception 'invalid amount'; end if;
  update public.profiles set coins = coins + p_coins where id = me returning coins into bal;
  insert into public.ledger (user_id, kind, coins, note) values (me, 'topup', p_coins, 'شحن تجريبي — مفيش فلوس حقيقية');
  return jsonb_build_object('ok', true, 'coins', bal);
end $$;
revoke all on function public.demo_topup(integer) from public;
grant execute on function public.demo_topup(integer) to authenticated;

alter table public.room_games enable row level security;
alter table public.moments enable row level security;
alter table public.moment_likes enable row level security;
alter table public.moment_comments enable row level security;

drop policy if exists games_read on public.room_games;
create policy games_read on public.room_games for select using (true);
drop policy if exists games_write on public.room_games;
create policy games_write on public.room_games for insert to authenticated with check (
  exists (select 1 from public.members m where m.room_id = room_games.room_id and m.user_id = auth.uid() and not m.kicked)
);
drop policy if exists games_update on public.room_games;
create policy games_update on public.room_games for update using (
  exists (select 1 from public.members m where m.room_id = room_games.room_id and m.user_id = auth.uid() and not m.kicked and not m.muted)
);

drop policy if exists moments_read on public.moments;
create policy moments_read on public.moments for select using (true);
drop policy if exists moments_insert on public.moments;
create policy moments_insert on public.moments for insert to authenticated with check (user_id = auth.uid());
drop policy if exists moments_delete on public.moments;
create policy moments_delete on public.moments for delete using (user_id = auth.uid() or public.is_admin());

drop policy if exists likes_read on public.moment_likes;
create policy likes_read on public.moment_likes for select using (true);
drop policy if exists likes_insert on public.moment_likes;
create policy likes_insert on public.moment_likes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists likes_delete on public.moment_likes;
create policy likes_delete on public.moment_likes for delete using (user_id = auth.uid());

drop policy if exists mcomments_read on public.moment_comments;
create policy mcomments_read on public.moment_comments for select using (true);
drop policy if exists mcomments_insert on public.moment_comments;
create policy mcomments_insert on public.moment_comments for insert to authenticated with check (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select on public.room_games, public.moments, public.moment_likes, public.moment_comments to anon, authenticated;
grant insert, update on public.room_games to authenticated;
grant insert, delete on public.moments to authenticated;
grant insert, delete on public.moment_likes to authenticated;
grant insert on public.moment_comments to authenticated;
