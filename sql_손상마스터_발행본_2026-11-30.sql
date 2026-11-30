-- 손상마스터 발행본 (2026-11-30)
-- 데스크 관리센터에서 [웹앱에 발행]하면 번호가 붙은 손상마스터 한 벌이 여기에 쌓이고, 웹앱은 최신 번호를 받아 쓴다.
--  · 읽기: 로그인한 모든 사용자 (조직 소속 여부와 상관없음)
--  · 쓰기: ps_master_admins 에 등록된 관리자만, 추가(insert)만 가능 — 발행본은 고치거나 지우지 않는다 (잘못 올렸으면 새 번호로 다시 발행)
--  · 기존 ps_damage_master(조직 공유 손상마스터)는 이 작업에서 건드리지 않는다.

-- 1) 관리자 목록 (본인 행만 읽을 수 있고, 추가·삭제는 SQL 로만)
create table if not exists public.ps_master_admins (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.ps_master_admins enable row level security;
drop policy if exists master_admins_self_read on public.ps_master_admins;
create policy master_admins_self_read on public.ps_master_admins
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_master_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ps_master_admins where user_id = auth.uid());
$$;
revoke all on function public.is_master_admin() from public, anon;
grant execute on function public.is_master_admin() to authenticated;

-- 2) 발행본
create table if not exists public.ps_master_releases (
  num          integer primary key,
  note         text not null default '',
  data         jsonb not null,
  published_at timestamptz not null default now(),
  published_by uuid references auth.users(id)
);
alter table public.ps_master_releases enable row level security;
drop policy if exists master_releases_read on public.ps_master_releases;
create policy master_releases_read on public.ps_master_releases
  for select to authenticated using (true);
drop policy if exists master_releases_insert on public.ps_master_releases;
create policy master_releases_insert on public.ps_master_releases
  for insert to authenticated with check (public.is_master_admin() and published_by = auth.uid());
-- update / delete 정책은 만들지 않는다 → 올라간 발행본은 바뀌지 않는다.

revoke all on public.ps_master_releases from anon;
revoke all on public.ps_master_admins from anon;
grant select, insert on public.ps_master_releases to authenticated;
grant select on public.ps_master_admins to authenticated;

-- 3) 관리자 등록 (적용할 때 한 줄씩 직접 실행 — 아래 <관리자 사용자 id> 를 바꾼다)
-- insert into public.ps_master_admins (user_id) values ('<관리자 사용자 id>') on conflict do nothing;
