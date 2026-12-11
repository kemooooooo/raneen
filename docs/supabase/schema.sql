-- رنين — مخطط Supabase (الخطوة ١ في BACKEND-PLAN.md)
-- شغّل الملف ده في Supabase → SQL Editor. آمن للتشغيل أكتر من مرة.

-- ---------- الجداول ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_]{3,20}$'),
  name text not null check (char_length(name) between 2 and 24),
  coins integer not null default 100 check (coins >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 40),
  subtitle text not null default '',
  category text not null default 'دردشة',
  created_by uuid not null references public.profiles(id),
  live boolean not null default true,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  muted boolean not null default false,
  kicked boolean not null default false,
  primary key (room_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid references public.profiles(id),
  kind text not null check (kind in ('text','gift','system')),
  text text not null default '',
  gift_id text,
  coins integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists messages_room_time on public.messages (room_id, created_at desc);

create table if not exists public.ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  kind text not null check (kind in ('welcome','topup','gift_spend','host_earn','platform')),
  coins integer not null,
  room_id uuid,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ledger_user_time on public.ledger (user_id, created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null,
  message_id uuid,
  by_user uuid references public.profiles(id),
  reason text not null,
  status text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ---------- دالة المشرف ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_roles where user_id = auth.uid());
$$;

-- ---------- تسجيل تلقائي عند إنشاء الحساب ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, handle, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'handle', 'user_' || substr(new.id::text, 1, 8)),
    coalesce(new.raw_user_meta_data->>'name', 'ضيف')
  ) on conflict (id) do nothing;
  insert into public.ledger (user_id, kind, coins, note) values (new.id, 'welcome', 100, 'رصيد ترحيبي');
  -- المشرف الوحيد: إيميل صاحب المشروع. أي حساب تاني بيبقى مستخدم عادي.
  if lower(new.email) = 'ookemo399@gmail.com' then
    insert into public.admin_roles (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- إرسال هدية (المصدر الوحيد لتغيير الرصيد) ----------
create or replace function public.send_gift(p_room uuid, p_gift text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  prices jsonb := '{"rose":1,"coffee":5,"heart":10,"star":20,"crown":50,"fireworks":100}'::jsonb;
  price integer;
  host uuid;
  host_coins integer;
  me uuid := auth.uid();
  bal integer;
  mem public.members%rowtype;
  room_live boolean;
begin
  if me is null then raise exception 'auth required'; end if;
  price := coalesce((prices->>p_gift)::int, 0);
  if price = 0 then raise exception 'unknown gift'; end if;

  select live, created_by into room_live, host from public.rooms where id = p_room;
  if room_live is not true then raise exception 'room closed'; end if;

  select * into mem from public.members where room_id = p_room and user_id = me;
  if mem is null or mem.kicked then raise exception 'not a member'; end if;
  if mem.muted then raise exception 'muted'; end if;

  select coins into bal from public.profiles where id = me for update;
  if bal < price then raise exception 'insufficient'; end if;

  update public.profiles set coins = coins - price where id = me;
  insert into public.ledger (user_id, kind, coins, room_id, note) values (me, 'gift_spend', -price, p_room, p_gift);

  if host <> me then
    host_coins := round(price * 0.6);
    update public.profiles set coins = coins + host_coins where id = host;
    insert into public.ledger (user_id, kind, coins, room_id, note) values (host, 'host_earn', host_coins, p_room, 'أرباح من ' || p_gift);
  else
    host_coins := 0;
  end if;

  if price - host_coins > 0 then
    insert into public.ledger (user_id, kind, coins, room_id, note) values (null, 'platform', price - host_coins, p_room, 'نصيب المنصة من ' || p_gift);
  end if;

  insert into public.messages (room_id, user_id, kind, gift_id, coins) values (p_room, me, 'gift', p_gift, price);
  return jsonb_build_object('ok', true, 'coins', bal - price);
end $$;

revoke all on function public.send_gift(uuid, text) from public;
grant execute on function public.send_gift(uuid, text) to authenticated;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.members enable row level security;
alter table public.messages enable row level security;
alter table public.ledger enable row level security;
alter table public.reports enable row level security;
alter table public.admin_roles enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists rooms_read on public.rooms;
create policy rooms_read on public.rooms for select using (true);
drop policy if exists rooms_insert on public.rooms;
create policy rooms_insert on public.rooms for insert to authenticated with check (created_by = auth.uid());
drop policy if exists rooms_admin_update on public.rooms;
create policy rooms_admin_update on public.rooms for update using (created_by = auth.uid() or public.is_admin());

drop policy if exists members_read on public.members;
create policy members_read on public.members for select using (true);
drop policy if exists members_self_write on public.members;
create policy members_self_write on public.members for insert to authenticated with check (user_id = auth.uid());
drop policy if exists members_self_update on public.members;
create policy members_self_update on public.members for update using (user_id = auth.uid() or public.is_admin());

drop policy if exists messages_read on public.messages;
create policy messages_read on public.messages for select using (true);
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated with check (
  kind = 'text' and user_id = auth.uid()
  and exists (select 1 from public.members m where m.room_id = messages.room_id and m.user_id = auth.uid() and not m.kicked and not m.muted)
  and exists (select 1 from public.rooms r where r.id = messages.room_id and r.live)
);

drop policy if exists ledger_own on public.ledger;
create policy ledger_own on public.ledger for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (by_user = auth.uid());
drop policy if exists reports_admin on public.reports;
create policy reports_admin on public.reports for select using (public.is_admin());
drop policy if exists reports_admin_update on public.reports;
create policy reports_admin_update on public.reports for update using (public.is_admin());

drop policy if exists admin_roles_admin on public.admin_roles;
create policy admin_roles_admin on public.admin_roles for select using (public.is_admin());

-- ---------- اللايف ----------
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.members;

-- ---------- أول مشرف ----------
-- بعد ما تسجّل حسابك: insert into public.admin_roles (user_id) select id from public.profiles where handle = 'handle_بتاعك';

-- ---------- الصلاحيات (Supabase الجديد مش بيدّيها تلقائي) ----------
grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.rooms, public.members, public.messages to anon, authenticated;
grant update on public.profiles to authenticated;
grant insert on public.rooms to authenticated;
grant update on public.rooms to authenticated;
grant insert, update on public.members to authenticated;
grant insert on public.messages to authenticated;
grant select on public.ledger to authenticated;
grant insert on public.reports to authenticated;
grant select, update on public.reports to authenticated;
grant select on public.admin_roles to authenticated;
