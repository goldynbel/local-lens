begin;

create table if not exists public.ll_markets (
  id text primary key,
  name text not null,
  country text not null,
  code text not null,
  position integer not null,
  note text not null,
  simulated boolean not null default true check (simulated)
);

create table if not exists public.ll_requirements (
  market_id text not null references public.ll_markets(id),
  id text not null,
  position integer not null,
  title text not null,
  department text not null,
  weight integer not null check (weight between 1 and 5),
  critical boolean not null,
  status text not null check (status in ('ready', 'at_risk', 'blocked')),
  consequence text not null,
  action text not null,
  primary key (market_id, id)
);

create table if not exists public.ll_dependencies (
  market_id text not null,
  source_id text not null,
  target_id text not null,
  impact text not null check (impact in ('at_risk', 'blocked')),
  reason text not null,
  primary key (market_id, source_id, target_id),
  foreign key (market_id, source_id) references public.ll_requirements(market_id, id),
  foreign key (market_id, target_id) references public.ll_requirements(market_id, id),
  check (source_id <> target_id)
);

create table if not exists public.ll_scenarios (
  market_id text not null,
  id text not null,
  position integer not null,
  title text not null,
  origin_id text not null,
  description text not null,
  primary key (market_id, id),
  foreign key (market_id, origin_id) references public.ll_requirements(market_id, id)
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['ll_markets', 'll_requirements', 'll_dependencies', 'll_scenarios']
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format('grant select on public.%I to anon, authenticated', table_name);
    execute format('drop policy if exists read_simulation on public.%I', table_name);
    execute format('create policy read_simulation on public.%I for select to anon, authenticated using (true)', table_name);
  end loop;
end $$;

grant usage on schema public to anon, authenticated;
commit;
