-- Ballots are public in every phase, including while an edition is still open,
-- so players can follow live who picked what. Write rules are unchanged: only
-- the owner can change a ballot, and only while the edition accepts votes.
create or replace function public.are_ballots_public(p_year integer)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.editions
    where year = p_year
  );
$$;

-- One row per player with every pick of an edition, for "who picked what" views.
create or replace function public.get_edition_ballots(p_year integer)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  picks jsonb,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.are_ballots_public(p_year) then
    raise exception 'Ballots are unavailable for this edition';
  end if;

  return query
  select
    p.id,
    p.display_name,
    p.avatar_url,
    jsonb_object_agg(v.category_id, v.nominee_id),
    max(v.updated_at)
  from public.votes v
  join public.profiles p on p.id = v.user_id
  where v.year = p_year
  group by p.id, p.display_name, p.avatar_url
  order by lower(p.display_name), p.id;
end;
$$;

revoke all on function public.get_edition_ballots(integer) from public;
grant execute on function public.get_edition_ballots(integer) to anon, authenticated;
