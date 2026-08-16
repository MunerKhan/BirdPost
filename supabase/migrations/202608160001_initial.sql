-- BirdPost production-minded backend schema.
-- Run with: supabase db push

create extension if not exists pgcrypto;
create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null default 'New Birdkeeper',
  bio text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

create table if not exists public.nests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  label text not null default 'Home Nest',
  city text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  updated_at timestamptz not null default now()
);

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint no_self_request check (sender_id <> recipient_id)
);
create unique index if not exists friend_request_open_unique on public.friend_requests(sender_id, recipient_id) where status = 'pending';

create table if not exists public.friendships (
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  constraint friendship_order check (user_a::text < user_b::text)
);

create table if not exists public.blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint no_self_block check (blocker_id <> blocked_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  bird_type text not null check (bird_type in ('pigeon','falcon','owl','duck')),
  origin_label text not null,
  origin_city text not null,
  origin_latitude double precision not null,
  origin_longitude double precision not null,
  destination_label text not null,
  destination_city text not null,
  destination_latitude double precision not null,
  destination_longitude double precision not null,
  distance_km double precision not null check (distance_km >= 0),
  sent_at timestamptz not null default now(),
  arrives_at timestamptz not null,
  notified_at timestamptz,
  constraint sender_not_recipient check (sender_id <> recipient_id)
);
create index if not exists messages_sender_idx on public.messages(sender_id, sent_at desc);
create index if not exists messages_recipient_idx on public.messages(recipient_id, sent_at desc);
create index if not exists messages_due_idx on public.messages(arrives_at) where notified_at is null;

create table if not exists public.message_bodies (
  message_id uuid primary key references public.messages(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000)
);

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('ios','android','web')),
  last_seen_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens(user_id);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reported_user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid references public.messages(id) on delete set null,
  reason text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

-- Private application switches. Clients get no table privileges.
create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings(key,value) values ('demo_flights_enabled','false') on conflict (key) do nothing;

-- Starter server-side content filter. Extend this list before public launch.
create table if not exists public.moderation_terms (
  term text primary key,
  enabled boolean not null default true
);
insert into public.moderation_terms(term) values
  ('kill yourself'),
  ('send nudes'),
  ('explicit threat')
on conflict do nothing;

-- Create a profile row automatically after signup.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, username, display_name)
  values (new.id, 'bird_' || left(replace(new.id::text,'-',''), 8), coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'New Birdkeeper'));
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.friendships f
    where f.user_a = least(a::text,b::text)::uuid and f.user_b = greatest(a::text,b::text)::uuid
  );
$$;

create or replace function public.is_blocked(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.blocks where (blocker_id=a and blocked_id=b) or (blocker_id=b and blocked_id=a));
$$;

create or replace function public.haversine_km(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision)
returns double precision language sql immutable as $$
  select 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2-lat1)/2),2) + cos(radians(lat1))*cos(radians(lat2))*power(sin(radians(lon2-lon1)/2),2)
  ));
$$;

create or replace function public.search_people(p_query text)
returns table(id uuid, username text, display_name text, bio text)
language sql stable security definer set search_path=public as $$
  select p.id,p.username,p.display_name,p.bio from public.profiles p
  where p.id <> auth.uid()
    and p.username ilike lower(trim(p_query)) || '%'
    and not public.is_blocked(auth.uid(), p.id)
  order by p.username limit 20;
$$;

create or replace function public.send_friend_request(p_username text) returns uuid
language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); target uuid; request_id uuid;
begin
  if me is null then raise exception 'Not authenticated'; end if;
  select id into target from public.profiles where username = lower(trim(p_username));
  if target is null then raise exception 'User not found'; end if;
  if target = me then raise exception 'You cannot add yourself'; end if;
  if public.is_blocked(me,target) then raise exception 'This connection is unavailable'; end if;
  if public.are_friends(me,target) then raise exception 'You are already friends'; end if;
  if (select count(*) from public.friend_requests where sender_id=me and created_at > now()-interval '24 hours') >= 50 then
    raise exception 'Friend request limit reached. Try again later';
  end if;
  if exists(select 1 from public.friend_requests where sender_id=target and recipient_id=me and status='pending') then
    raise exception 'This person already sent you a request';
  end if;
  insert into public.friend_requests(sender_id,recipient_id) values(me,target) returning id into request_id;
  return request_id;
end; $$;

create or replace function public.respond_friend_request(p_request_id uuid, p_response text) returns void
language plpgsql security definer set search_path=public as $$
declare r public.friend_requests%rowtype; a uuid; b uuid;
begin
  if p_response not in ('accepted','declined') then raise exception 'Invalid response'; end if;
  select * into r from public.friend_requests where id=p_request_id and status='pending' for update;
  if r.id is null or r.recipient_id <> auth.uid() then raise exception 'Request not found'; end if;
  update public.friend_requests set status=p_response, responded_at=now() where id=r.id;
  if p_response='accepted' then
    a := least(r.sender_id::text,r.recipient_id::text)::uuid; b := greatest(r.sender_id::text,r.recipient_id::text)::uuid;
    insert into public.friendships(user_a,user_b) values(a,b) on conflict do nothing;
  end if;
end; $$;

create or replace function public.list_friends()
returns table(id uuid, username text, display_name text, bio text, nest_city text)
language sql stable security definer set search_path=public as $$
  with ids as (
    select case when f.user_a=auth.uid() then f.user_b else f.user_a end as friend_id
    from public.friendships f where auth.uid() in (f.user_a,f.user_b)
  )
  select p.id,p.username,p.display_name,p.bio,n.city
  from ids join public.profiles p on p.id=ids.friend_id left join public.nests n on n.user_id=p.id
  where not public.is_blocked(auth.uid(),p.id)
  order by p.display_name;
$$;

create or replace function public.list_incoming_friend_requests()
returns table(id uuid, sender_id uuid, sender_username text, sender_display_name text, created_at timestamptz)
language sql stable security definer set search_path=public as $$
  select r.id,r.sender_id,p.username,p.display_name,r.created_at
  from public.friend_requests r join public.profiles p on p.id=r.sender_id
  where r.recipient_id=auth.uid() and r.status='pending' and not public.is_blocked(auth.uid(),r.sender_id)
  order by r.created_at desc;
$$;

create or replace function public.block_user(p_target_id uuid) returns void
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
  if me is null or p_target_id=me then raise exception 'Invalid block'; end if;
  insert into public.blocks(blocker_id,blocked_id) values(me,p_target_id) on conflict do nothing;
  a:=least(me::text,p_target_id::text)::uuid; b:=greatest(me::text,p_target_id::text)::uuid;
  delete from public.friendships where user_a=a and user_b=b;
  update public.friend_requests set status='declined',responded_at=now() where status='pending' and ((sender_id=me and recipient_id=p_target_id) or (sender_id=p_target_id and recipient_id=me));
end; $$;

create or replace function public.remove_friend(p_target_id uuid) returns void
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
  if me is null or p_target_id=me then raise exception 'Invalid friend'; end if;
  a:=least(me::text,p_target_id::text)::uuid; b:=greatest(me::text,p_target_id::text)::uuid;
  delete from public.friendships where user_a=a and user_b=b;
  update public.friend_requests set status='declined',responded_at=now()
    where status='pending' and ((sender_id=me and recipient_id=p_target_id) or (sender_id=p_target_id and recipient_id=me));
end; $$;

create or replace function public.send_bird(p_recipient_id uuid, p_body text, p_bird_type text, p_demo boolean default false)
returns uuid language plpgsql security definer set search_path=public as $$
declare
  me uuid:=auth.uid(); origin public.nests%rowtype; dest public.nests%rowtype; speed double precision; km double precision; seconds double precision; result uuid; demo_enabled boolean;
  bad_term text;
begin
  if me is null then raise exception 'Not authenticated'; end if;
  if p_recipient_id=me then raise exception 'You cannot send a bird to yourself'; end if;
  if not public.are_friends(me,p_recipient_id) then raise exception 'You can only send letters to accepted friends'; end if;
  if public.is_blocked(me,p_recipient_id) then raise exception 'This connection is unavailable'; end if;
  if (select count(*) from public.messages where sender_id=me and sent_at > now()-interval '1 hour') >= 30 then
    raise exception 'Too many birds dispatched. Try again later';
  end if;
  p_body:=trim(p_body);
  if char_length(p_body)<1 or char_length(p_body)>2000 then raise exception 'Letters must be 1–2000 characters'; end if;
  select term into bad_term from public.moderation_terms where enabled and lower(p_body) like '%'||lower(term)||'%' limit 1;
  if bad_term is not null then raise exception 'This letter contains content that cannot be sent'; end if;
  select * into origin from public.nests where user_id=me;
  select * into dest from public.nests where user_id=p_recipient_id;
  if origin.user_id is null or dest.user_id is null then raise exception 'Both people need a Nest location'; end if;
  speed:=case p_bird_type when 'falcon' then 160 when 'owl' then 70 when 'duck' then 45 else 80 end;
  if p_bird_type not in ('pigeon','falcon','owl','duck') then raise exception 'Unknown bird'; end if;
  km:=public.haversine_km(origin.latitude,origin.longitude,dest.latitude,dest.longitude);
  seconds:=greatest(900.0,(km/speed)*3600.0);
  select coalesce(value,'false')='true' into demo_enabled from public.app_settings where key='demo_flights_enabled';
  if p_demo and demo_enabled then seconds:=75; end if;
  insert into public.messages(sender_id,recipient_id,bird_type,origin_label,origin_city,origin_latitude,origin_longitude,destination_label,destination_city,destination_latitude,destination_longitude,distance_km,arrives_at)
  values(me,p_recipient_id,p_bird_type,origin.label,origin.city,origin.latitude,origin.longitude,dest.label,dest.city,dest.latitude,dest.longitude,km,now()+make_interval(secs=>seconds)) returning id into result;
  insert into public.message_bodies(message_id,body) values(result,p_body);
  return result;
end; $$;

-- RLS
alter table public.profiles enable row level security;
alter table public.nests enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.messages enable row level security;
alter table public.message_bodies enable row level security;
alter table public.push_tokens enable row level security;
alter table public.reports enable row level security;
alter table public.app_settings enable row level security;
alter table public.moderation_terms enable row level security;

create policy "profiles readable by authenticated users" on public.profiles for select to authenticated using (true);
create policy "users update own profile" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

create policy "own or friend nests readable" on public.nests for select to authenticated using (user_id=auth.uid() or public.are_friends(auth.uid(),user_id));
create policy "users insert own nest" on public.nests for insert to authenticated with check (user_id=auth.uid());
create policy "users update own nest" on public.nests for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create policy "friend request participants read" on public.friend_requests for select to authenticated using (auth.uid() in (sender_id,recipient_id));
create policy "friendships participants read" on public.friendships for select to authenticated using (auth.uid() in (user_a,user_b));
create policy "own blocks read" on public.blocks for select to authenticated using (blocker_id=auth.uid());

create policy "message participants read metadata" on public.messages for select to authenticated using (auth.uid() in (sender_id,recipient_id));
create policy "body visible to sender or arrived recipient" on public.message_bodies for select to authenticated using (
  exists(select 1 from public.messages m where m.id=message_id and (m.sender_id=auth.uid() or (m.recipient_id=auth.uid() and m.arrives_at<=now())))
);

create policy "users manage own push tokens select" on public.push_tokens for select to authenticated using (user_id=auth.uid());
create policy "users insert own push tokens" on public.push_tokens for insert to authenticated with check (user_id=auth.uid());
create policy "users update own push tokens" on public.push_tokens for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "users delete own push tokens" on public.push_tokens for delete to authenticated using (user_id=auth.uid());

create policy "users submit reports" on public.reports for insert to authenticated with check (reporter_id=auth.uid());
create policy "users see own reports" on public.reports for select to authenticated using (reporter_id=auth.uid());

-- Realtime metadata updates. If already added, ignore duplicate_object.
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

-- Keep direct writes to sensitive tables/functions closed. Security-definer RPCs are the intended path.
revoke insert, update, delete on public.messages from authenticated, anon;
revoke insert, update, delete on public.message_bodies from authenticated, anon;
revoke all on public.app_settings from authenticated, anon;
revoke all on public.moderation_terms from authenticated, anon;

-- PostgreSQL grants EXECUTE on new functions to PUBLIC by default. Close that path for security-definer RPCs.
revoke all on function public.search_people(text) from public, anon;
revoke all on function public.send_friend_request(text) from public, anon;
revoke all on function public.respond_friend_request(uuid,text) from public, anon;
revoke all on function public.list_friends() from public, anon;
revoke all on function public.list_incoming_friend_requests() from public, anon;
revoke all on function public.block_user(uuid) from public, anon;
revoke all on function public.remove_friend(uuid) from public, anon;
revoke all on function public.send_bird(uuid,text,text,boolean) from public, anon;
revoke all on function public.are_friends(uuid,uuid) from public, anon;
revoke all on function public.is_blocked(uuid,uuid) from public, anon;
revoke all on function public.haversine_km(double precision,double precision,double precision,double precision) from public, anon;

-- Policies/RPC callers need these helper functions; mutating operations remain exposed only as authenticated RPCs.
grant execute on function public.are_friends(uuid,uuid) to authenticated;
grant execute on function public.is_blocked(uuid,uuid) to authenticated;
grant execute on function public.search_people(text) to authenticated;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(uuid,text) to authenticated;
grant execute on function public.list_friends() to authenticated;
grant execute on function public.list_incoming_friend_requests() to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.send_bird(uuid,text,text,boolean) to authenticated;
