create table public.mirror_profiles (
 user_id uuid primary key references auth.users on delete cascade,
 locale text not null check(locale in ('pt-BR','en')),
 terms_version text not null,
 accepted_at timestamptz not null default now(),
 revision bigint not null default 0,
 state jsonb not null default '{"phase":"interview","answers":[],"messages":[]}'::jsonb
);
alter table public.mirror_profiles enable row level security;
revoke all on public.mirror_profiles from anon, authenticated;
grant select on public.mirror_profiles to authenticated;
create policy read_own on public.mirror_profiles for select to authenticated using (user_id=(select auth.uid()));
create function public.enter_mirror(language text,terms text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or terms is distinct from '2026-11-29' then raise exception 'invalid entry'; end if;
 insert into public.mirror_profiles(user_id,locale,terms_version) values(auth.uid(),language,terms)
 on conflict(user_id) do update set locale=excluded.locale,terms_version=excluded.terms_version,
 accepted_at=case when mirror_profiles.terms_version<>excluded.terms_version then now() else mirror_profiles.accepted_at end;
end $$;
revoke all on function public.enter_mirror(text,text) from public,anon;
grant execute on function public.enter_mirror(text,text) to authenticated;
