-- Hardening added after Supabase security advisor review.
revoke all on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null or auth.uid() not in (a,b) then false
    else exists(select 1 from public.friendships f where f.user_a = least(a::text,b::text)::uuid and f.user_b = greatest(a::text,b::text)::uuid)
  end;
$$;

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null or auth.uid() not in (a,b) then true
    else exists(select 1 from public.blocks where (blocker_id=a and blocked_id=b) or (blocker_id=b and blocked_id=a))
  end;
$$;

create or replace function public.haversine_km(lat1 double precision, lon1 double precision, lat2 double precision, lon2 double precision)
returns double precision language sql immutable set search_path = public as $$
  select 6371 * 2 * asin(sqrt(power(sin(radians(lat2-lat1)/2),2) + cos(radians(lat1))*cos(radians(lat2))*power(sin(radians(lon2-lon1)/2),2)));
$$;

drop policy if exists "profiles readable by authenticated users" on public.profiles;
create policy "profiles visible to self or friends" on public.profiles for select to authenticated using (id = auth.uid() or public.are_friends(auth.uid(), id));

revoke all on function public.are_friends(uuid,uuid) from public, anon;
revoke all on function public.is_blocked(uuid,uuid) from public, anon;
revoke all on function public.haversine_km(double precision,double precision,double precision,double precision) from public, anon;
grant execute on function public.are_friends(uuid,uuid) to authenticated;
grant execute on function public.is_blocked(uuid,uuid) to authenticated;
grant execute on function public.haversine_km(double precision,double precision,double precision,double precision) to authenticated;
