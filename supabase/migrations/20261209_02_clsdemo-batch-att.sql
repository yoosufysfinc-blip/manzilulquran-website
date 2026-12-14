-- =====================================================================
-- DEMO · BATCH ATTENDANCE (step 2, 2026-12-09)  prefix clsdemo_
--
-- Its own system — nothing here touches the individual attendance (clsdemo_att).
-- One row per batch per class day holds both parts:
--   * the ADMIN part (for the teacher): was the class held, by whom
--       status  ''      not marked yet
--               held    held by the batch's teacher
--               sub     held by a substitute (taken_by)
--               absent  the teacher was absent, no class
--               off     no class that day (holiday / cancelled) — nobody's absence
--   * the TEACHER part (for the students): marks { "<student id>": "P" | "A" }
--       the batch's teacher (or that day's substitute) marks today's and yesterday's class only;
--       the admin can change any day.
-- Covers (a substitute arranged in advance) live in clsdemo_bsubs. Choosing "sub" in the attendance
-- keeps the same record, so a cover planned earlier and an emergency sub give one result.
-- =====================================================================

create table if not exists public.clsdemo_batt (
  id         text primary key,                          -- '<Batch ID>|YYYY-MM-DD'
  batch_id   text not null,
  day        date not null,
  status     text not null default '' check (status in ('', 'held', 'sub', 'absent', 'off')),
  teacher_id text not null default '',                  -- the batch's teacher that day
  taken_by   text not null default '',                  -- who took the class
  minutes    integer,
  note       text not null default '',
  marks      jsonb not null default '{}'::jsonb,
  admin_by   text, admin_at timestamptz,
  marked_by  text, marked_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (batch_id, day)
);
create index if not exists clsdemo_batt_day on public.clsdemo_batt (day);
create index if not exists clsdemo_batt_taken on public.clsdemo_batt (taken_by, day);

create table if not exists public.clsdemo_bsubs (
  id         bigint generated always as identity primary key,
  batch_id   text not null,
  sdate      date not null,
  teacher_id text not null default '',
  sub_id     text not null,
  status     text not null default 'planned' check (status in ('planned', 'cancelled')),
  note       text not null default '',
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clsdemo_bsubs_sub on public.clsdemo_bsubs (sub_id, sdate);
create index if not exists clsdemo_bsubs_batch on public.clsdemo_bsubs (batch_id, sdate);

alter table public.clsdemo_batt enable row level security;
alter table public.clsdemo_bsubs enable row level security;
revoke all on public.clsdemo_batt, public.clsdemo_bsubs from anon, authenticated;

-- ---------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_ba_today() returns date
language sql stable as $$ select cls_util_asdate(cls_util_today()) $$;

create or replace function public.clsdemo_ba_batch(p_bid text) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.clsdemo_batches where not deleted and data->>'Batch ID' = p_bid limit 1
$$;

-- a class day by the batch's schedule
create or replace function public.clsdemo_ba_isday(b jsonb, d date) returns boolean
language sql stable as $$
  select b is not null and d is not null
     and coalesce(nullif(b->>'Status', ''), 'Active') <> 'Ended'
     and (coalesce(b->>'Start Date', '') !~ '^\d{4}-\d{2}-\d{2}$' or d >= (b->>'Start Date')::date)
     and exists (select 1 from jsonb_array_elements_text(coalesce(public.clsdemo_b_days(b->'Days'), '[]'::jsonb)) x
                  where x = to_char(d, 'Dy'))
$$;

-- who is on the batch that day: joined on or before it, not left before it
create or replace function public.clsdemo_ba_roster(p_bid text, d date) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.data->>'Student ID',
           'name', coalesce(nullif(trim(r.data->>'Student Name'), ''), public.clsdemo_cx_sname(r.data->>'Student ID')),
           'paused', public.clsdemo_b_rstatus(r.data) = 'Paused')
         order by coalesce(nullif(trim(r.data->>'Student Name'), ''), r.data->>'Student ID')), '[]'::jsonb)
    from public.clsdemo_batch_roster r
   where not r.deleted and r.data->>'Batch ID' = p_bid
     and coalesce(r.data->>'Student ID', '') <> ''
     and (coalesce(r.data->>'Joined', '') !~ '^\d{4}-\d{2}-\d{2}$' or (r.data->>'Joined')::date <= d)
     and (coalesce(r.data->>'Left On', '') !~ '^\d{4}-\d{2}-\d{2}$' or (r.data->>'Left On')::date > d)
     and not (public.clsdemo_b_rstatus(r.data) = 'Left' and coalesce(r.data->>'Left On', '') !~ '^\d{4}-\d{2}-\d{2}$')
$$;

create or replace function public.clsdemo_ba_plansub(p_bid text, d date) returns public.clsdemo_bsubs
language sql stable security definer set search_path = public as $$
  select * from public.clsdemo_bsubs where batch_id = p_bid and sdate = d and status = 'planned' order by id desc limit 1
$$;

-- one class day as JSON (p_roster: with the student list and marks)
create or replace function public.clsdemo_ba_json(b jsonb, d date, p_roster boolean) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  bid text := b->>'Batch ID'; r public.clsdemo_batt; s public.clsdemo_bsubs; ro jsonb; np integer := 0; na integer := 0; nt integer := 0;
begin
  select * into r from public.clsdemo_batt where batch_id = bid and day = d;
  s := public.clsdemo_ba_plansub(bid, d);
  ro := public.clsdemo_ba_roster(bid, d);
  select count(*) filter (where coalesce(r.marks, '{}'::jsonb)->>(x->>'id') = 'P'),
         count(*) filter (where coalesce(r.marks, '{}'::jsonb)->>(x->>'id') = 'A'),
         count(*) filter (where not coalesce((x->>'paused')::boolean, false))
    into np, na, nt from jsonb_array_elements(ro) x;
  return jsonb_strip_nulls(jsonb_build_object(
    'batchId', bid, 'name', coalesce(b->>'Name', ''), 'course', coalesce(b->>'Course', ''),
    'time', coalesce(b->>'Class Time', ''), 'minutes', coalesce(r.minutes, cls_util_int(b->'Minutes')),
    'day', to_char(d, 'YYYY-MM-DD'), 'scheduled', public.clsdemo_ba_isday(b, d),
    'teacherId', coalesce(nullif(r.teacher_id, ''), b->>'Teacher ID', ''),
    'teacherName', public.clsdemo_cx_tname(coalesce(nullif(r.teacher_id, ''), b->>'Teacher ID', '')),
    'status', coalesce(r.status, ''), 'takenBy', nullif(r.taken_by, ''),
    'takenByName', case when coalesce(r.taken_by, '') <> '' then public.clsdemo_cx_tname(r.taken_by) end,
    'note', nullif(r.note, ''),
    'present', np, 'absent', na, 'total', nt,
    'plannedSub', case when s.id is not null then jsonb_build_object('id', s.id, 'subId', s.sub_id, 'name', public.clsdemo_cx_tname(s.sub_id), 'note', nullif(s.note, '')) end,
    'markedBy', r.marked_by, 'markedAt', case when r.marked_at is not null then to_char(r.marked_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI') end,
    'adminBy', r.admin_by,
    'roster', case when p_roster then (
      select coalesce(jsonb_agg(x || jsonb_build_object('m', coalesce(r.marks, '{}'::jsonb)->>(x->>'id'))), '[]'::jsonb)
        from jsonb_array_elements(ro) x) end));
end $$;

-- keep the cover record in step with an attendance "sub" (one result for both ways)
create or replace function public.clsdemo_ba_subsync(p_bid text, d date, p_status text, p_sub text, p_teacher text, p_by text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_status = 'sub' and coalesce(p_sub, '') <> '' then
    update public.clsdemo_bsubs set sub_id = p_sub, updated_at = now()
     where batch_id = p_bid and sdate = d and status = 'planned' and sub_id is distinct from p_sub;
    if not exists (select 1 from public.clsdemo_bsubs where batch_id = p_bid and sdate = d and status = 'planned') then
      insert into public.clsdemo_bsubs (batch_id, sdate, teacher_id, sub_id, note, created_by)
      values (p_bid, d, coalesce(p_teacher, ''), p_sub, 'From attendance', p_by);
    end if;
  else
    update public.clsdemo_bsubs set status = 'cancelled', updated_at = now()
     where batch_id = p_bid and sdate = d and status = 'planned' and note = 'From attendance';
  end if;
end $$;

-- save the admin part
create or replace function public.clsdemo_ba_setstatus(b jsonb, d date, p_status text, p_taken text, p_minutes integer, p_note text, p_by text)
returns public.clsdemo_batt
language plpgsql security definer set search_path = public as $$
declare bid text := b->>'Batch ID'; tid text := coalesce(b->>'Teacher ID', ''); r public.clsdemo_batt;
begin
  insert into public.clsdemo_batt as x (id, batch_id, day, status, teacher_id, taken_by, minutes, note, admin_by, admin_at)
  values (bid || '|' || to_char(d, 'YYYY-MM-DD'), bid, d, p_status, tid,
          case p_status when 'held' then tid when 'sub' then p_taken else '' end,
          p_minutes, coalesce(p_note, ''), p_by, now())
  on conflict (batch_id, day) do update
     set status = excluded.status,
         taken_by = case excluded.status when 'held' then coalesce(nullif(x.teacher_id, ''), excluded.teacher_id) when 'sub' then p_taken else '' end,
         minutes = coalesce(p_minutes, x.minutes),
         note = case when p_note is null then x.note else p_note end,
         admin_by = p_by, admin_at = now(), updated_at = now()
  returning * into r;
  perform public.clsdemo_ba_subsync(bid, d, p_status, p_taken, coalesce(nullif(r.teacher_id, ''), tid), p_by);
  return r;
end $$;

-- save student marks (only students on the roster that day)
create or replace function public.clsdemo_ba_setmarks(b jsonb, d date, p_marks jsonb, p_by text) returns void
language plpgsql security definer set search_path = public as $$
declare bid text := b->>'Batch ID'; m jsonb := '{}'::jsonb; x jsonb; v text;
begin
  for x in select * from jsonb_array_elements(public.clsdemo_ba_roster(bid, d)) loop
    if coalesce((x->>'paused')::boolean, false) then continue; end if;
    v := coalesce(p_marks, '{}'::jsonb)->>(x->>'id');
    if v in ('P', 'A') then m := m || jsonb_build_object(x->>'id', v); end if;
  end loop;
  insert into public.clsdemo_batt as r (id, batch_id, day, teacher_id, marks, marked_by, marked_at)
  values (bid || '|' || to_char(d, 'YYYY-MM-DD'), bid, d, coalesce(b->>'Teacher ID', ''), m, p_by, now())
  on conflict (batch_id, day) do update
     set marks = (select coalesce(jsonb_object_agg(k, val), '{}'::jsonb) from jsonb_each(r.marks || m) e(k, val)
                   where coalesce(p_marks, '{}'::jsonb)->>k is distinct from '' ),
         marked_by = p_by, marked_at = now(), updated_at = now();
end $$;

-- ---------------------------------------------------------------------
-- ADMIN door
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_batt_a(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  a text := coalesce(p->>'action', ''); me text := coalesce(public.clsdemo_t_claims()->>'email', '');
  d date := cls_util_asdate(p->>'date'); b jsonb; st text; tk text; v jsonb; m date; m_end date; s public.clsdemo_bsubs; n bigint;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_cx_err('Not signed in as an admin'); end if;
  d := coalesce(d, public.clsdemo_ba_today());

  if a = 'day' then
    return jsonb_build_object('result', 'success', 'date', to_char(d, 'YYYY-MM-DD'), 'today', to_char(public.clsdemo_ba_today(), 'YYYY-MM-DD'),
      'items', coalesce((
        select jsonb_agg(public.clsdemo_ba_json(x.data, d, false) order by x.data->>'Class Time', x.data->>'Batch ID')
          from public.clsdemo_batches x
         where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') <> 'Ended'
           and (public.clsdemo_ba_isday(x.data, d)
                or exists (select 1 from public.clsdemo_batt t where t.batch_id = x.data->>'Batch ID' and t.day = d)
                or exists (select 1 from public.clsdemo_bsubs t where t.batch_id = x.data->>'Batch ID' and t.sdate = d and t.status = 'planned'))), '[]'::jsonb));
  end if;

  if a in ('get', 'set', 'marks', 'month', 'cover_save') then
    b := public.clsdemo_ba_batch(coalesce(p->>'batchId', ''));
    if b is null then return public.clsdemo_cx_err('No such batch'); end if;
  end if;

  if a = 'get' then
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, true),
      'teachers', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', coalesce(t.data->>'name', t.id)) order by t.data->>'name'), '[]'::jsonb)
                     from public.clsdemo_teachers t where not coalesce(t.deleted, false) and coalesce(t.data->>'status', 'Active') = 'Active'));
  end if;

  if a = 'set' then
    st := coalesce(p->>'status', '');
    if st not in ('', 'held', 'sub', 'absent', 'off') then return public.clsdemo_cx_err('Unknown status'); end if;
    if d > public.clsdemo_ba_today() and st not in ('off', '') then return public.clsdemo_cx_err('That day has not come yet'); end if;
    tk := nullif(trim(coalesce(p->>'takenBy', '')), '');
    if st = 'sub' then
      if tk is null then return public.clsdemo_cx_err('Pick who took the class'); end if;
      if tk = coalesce(b->>'Teacher ID', '') then return public.clsdemo_cx_err('That is the batch''s own teacher'); end if;
      if not exists (select 1 from public.clsdemo_teachers t where t.id = tk and not coalesce(t.deleted, false)) then return public.clsdemo_cx_err('No such teacher'); end if;
    end if;
    perform public.clsdemo_ba_setstatus(b, d, st, tk, nullif(p->>'minutes', '')::integer, case when p ? 'note' then left(coalesce(p->>'note', ''), 300) end, me);
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, p ? 'roster'));
  end if;

  if a = 'marks' then
    perform public.clsdemo_ba_setmarks(b, d, coalesce(p->'marks', '{}'::jsonb), me);
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, true));
  end if;

  if a = 'month' then
    m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', public.clsdemo_ba_today())::date);
    m_end := (m + interval '1 month' - interval '1 day')::date;
    select jsonb_agg(public.clsdemo_ba_json(b, g::date, false) order by g) into v
      from generate_series(m, m_end, interval '1 day') g
     where public.clsdemo_ba_isday(b, g::date)
        or exists (select 1 from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day = g::date);
    return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'), 'today', to_char(public.clsdemo_ba_today(), 'YYYY-MM-DD'),
      'days', coalesce(v, '[]'::jsonb),
      'students', (select coalesce(jsonb_agg(jsonb_build_object('id', k, 'name', public.clsdemo_cx_sname(k), 'present', np, 'absent', na) order by k), '[]'::jsonb)
                     from (select e.key k, count(*) filter (where e.value #>> '{}' = 'P') np, count(*) filter (where e.value #>> '{}' = 'A') na
                             from public.clsdemo_batt t, jsonb_each(t.marks) e
                            where t.batch_id = b->>'Batch ID' and t.day between m and m_end group by e.key) z));
  end if;

  if a = 'covers' then
    return jsonb_build_object('result', 'success', 'covers', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'batchId', x.batch_id, 'name', coalesce(public.clsdemo_ba_batch(x.batch_id)->>'Name', ''),
               'date', to_char(x.sdate, 'YYYY-MM-DD'), 'subId', x.sub_id, 'sub', public.clsdemo_cx_tname(x.sub_id),
               'teacherId', x.teacher_id, 'teacher', public.clsdemo_cx_tname(x.teacher_id), 'note', x.note) order by x.sdate, x.id)
        from public.clsdemo_bsubs x
       where x.status = 'planned' and x.sdate between public.clsdemo_ba_today() - 7 and public.clsdemo_ba_today() + 60
         and (coalesce(p->>'batchId', '') = '' or x.batch_id = p->>'batchId')), '[]'::jsonb));
  end if;

  if a = 'cover_save' then
    tk := nullif(trim(coalesce(p->>'subId', '')), '');
    if d < public.clsdemo_ba_today() - 7 then return public.clsdemo_cx_err('That day is too far back'); end if;
    if tk is null or tk = coalesce(b->>'Teacher ID', '') then return public.clsdemo_cx_err('Pick another teacher'); end if;
    if not exists (select 1 from public.clsdemo_teachers t where t.id = tk and not coalesce(t.deleted, false)) then return public.clsdemo_cx_err('No such teacher'); end if;
    s := public.clsdemo_ba_plansub(b->>'Batch ID', d);
    if s.id is not null then
      update public.clsdemo_bsubs set sub_id = tk, note = left(coalesce(p->>'note', s.note), 300), updated_at = now() where id = s.id;
    else
      insert into public.clsdemo_bsubs (batch_id, sdate, teacher_id, sub_id, note, created_by)
      values (b->>'Batch ID', d, coalesce(b->>'Teacher ID', ''), tk, left(coalesce(p->>'note', ''), 300), me);
    end if;
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, false));
  end if;

  if a = 'cover_cancel' then
    -- a cover the attendance already shows as Sub is a record now: change it in the attendance instead
    if exists (select 1 from public.clsdemo_bsubs x join public.clsdemo_batt t on t.batch_id = x.batch_id and t.day = x.sdate
                where x.id = nullif(p->>'id', '')::bigint and t.status = 'sub' and t.taken_by = x.sub_id) then
      return public.clsdemo_cx_err('Already marked Sub in the batch attendance — change it there');
    end if;
    update public.clsdemo_bsubs set status = 'cancelled', updated_at = now() where id = nullif(p->>'id', '')::bigint and status = 'planned';
    get diagnostics n = row_count;
    return jsonb_build_object('result', case when n > 0 then 'success' else 'error' end);
  end if;

  -- the attendance's batch sheet: every active batch, and one batch's month as a grid (days × students)
  if a = 'grid' then
    m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', public.clsdemo_ba_today())::date);
    m_end := (m + interval '1 month' - interval '1 day')::date;
    b := public.clsdemo_ba_batch(coalesce(p->>'batchId', ''));
    return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'), 'today', to_char(public.clsdemo_ba_today(), 'YYYY-MM-DD'),
      'batches', coalesce((select jsonb_agg(jsonb_build_object('batchId', x.data->>'Batch ID', 'name', x.data->>'Name',
                   'teacherId', x.data->>'Teacher ID', 'teacherName', public.clsdemo_cx_tname(x.data->>'Teacher ID'),
                   'days', public.clsdemo_b_days(x.data->'Days'), 'time', x.data->>'Class Time') order by x.data->>'Batch ID')
                   from public.clsdemo_batches x
                  where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') <> 'Ended'), '[]'::jsonb),
      'teachers', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', coalesce(t.data->>'name', t.id)) order by t.data->>'name'), '[]'::jsonb)
                     from public.clsdemo_teachers t where not coalesce(t.deleted, false) and coalesce(t.data->>'status', 'Active') = 'Active'),
      'grid', case when b is null then null else jsonb_build_object(
        'batchId', b->>'Batch ID', 'name', b->>'Name', 'teacherId', b->>'Teacher ID', 'teacherName', public.clsdemo_cx_tname(b->>'Teacher ID'),
        'days', coalesce((select jsonb_agg(jsonb_build_object('day', to_char(g::date, 'YYYY-MM-DD'), 'scheduled', public.clsdemo_ba_isday(b, g::date),
                    'status', coalesce(t.status, ''), 'takenBy', nullif(t.taken_by, ''), 'takenByName', public.clsdemo_cx_tname(nullif(t.taken_by, '')),
                    'cover', (select public.clsdemo_cx_tname(x.sub_id) from public.clsdemo_bsubs x where x.batch_id = b->>'Batch ID' and x.sdate = g::date and x.status = 'planned' order by x.id desc limit 1),
                    'marks', coalesce(t.marks, '{}'::jsonb)) order by g)
                  from generate_series(m, m_end, interval '1 day') g
                  left join public.clsdemo_batt t on t.batch_id = b->>'Batch ID' and t.day = g::date
                 where public.clsdemo_ba_isday(b, g::date) or t.batch_id is not null), '[]'::jsonb),
        'students', coalesce((select jsonb_agg(z.j order by z.nm) from (
                    select distinct on (r.data->>'Student ID') r.data->>'Student ID' sid,
                           coalesce(nullif(trim(r.data->>'Student Name'), ''), public.clsdemo_cx_sname(r.data->>'Student ID')) nm,
                           jsonb_build_object('id', r.data->>'Student ID',
                             'name', coalesce(nullif(trim(r.data->>'Student Name'), ''), public.clsdemo_cx_sname(r.data->>'Student ID')),
                             'from', case when coalesce(r.data->>'Joined', '') ~ '^\d{4}-\d{2}-\d{2}$' then r.data->>'Joined' end,
                             'till', case when coalesce(r.data->>'Left On', '') ~ '^\d{4}-\d{2}-\d{2}$' then r.data->>'Left On' end,
                             'paused', public.clsdemo_b_rstatus(r.data) = 'Paused') j
                      from public.clsdemo_batch_roster r
                     where not r.deleted and r.data->>'Batch ID' = b->>'Batch ID' and coalesce(r.data->>'Student ID', '') <> ''
                       and (coalesce(r.data->>'Joined', '') !~ '^\d{4}-\d{2}-\d{2}$' or (r.data->>'Joined')::date <= m_end)
                       and (coalesce(r.data->>'Left On', '') !~ '^\d{4}-\d{2}-\d{2}$' or (r.data->>'Left On')::date > m)
                       and not (public.clsdemo_b_rstatus(r.data) = 'Left' and coalesce(r.data->>'Left On', '') !~ '^\d{4}-\d{2}-\d{2}$')
                     order by r.data->>'Student ID', r.id desc) z), '[]'::jsonb)) end);
  end if;

  -- one student's mark from the grid; a mark on a day nobody marked says the class was held by the batch's teacher
  if a = 'gmark' then
    b := public.clsdemo_ba_batch(coalesce(p->>'batchId', ''));
    if b is null then return public.clsdemo_cx_err('No such batch'); end if;
    if d > public.clsdemo_ba_today() then return public.clsdemo_cx_err('That day has not come yet'); end if;
    if coalesce(p->>'v', '') not in ('', 'P', 'A') then return public.clsdemo_cx_err('Unknown mark'); end if;
    st := coalesce((select t.status from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day = d), '');
    if st in ('absent', 'off') then return public.clsdemo_cx_err('No class that day — change the class mark first'); end if;
    perform public.clsdemo_ba_setmarks(b, d, jsonb_build_object(coalesce(p->>'studentId', ''), coalesce(p->>'v', '')), me);
    if st = '' and coalesce(p->>'v', '') <> '' then
      s := public.clsdemo_ba_plansub(b->>'Batch ID', d);   -- a cover planned for the day: the substitute took it
      if s.id is not null then perform public.clsdemo_ba_setstatus(b, d, 'sub', s.sub_id, null, null, me);
      else perform public.clsdemo_ba_setstatus(b, d, 'held', null, null, null, me); end if;
    end if;
    return jsonb_build_object('result', 'success', 'day', public.clsdemo_ba_json(b, d, false),
      'marks', coalesce((select t.marks from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day = d), '{}'::jsonb));
  end if;

  if a = 'teacher' then
    tk := coalesce(p->>'teacherId', '');
    m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', public.clsdemo_ba_today())::date);
    m_end := (m + interval '1 month' - interval '1 day')::date;
    return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'),
      'batches', coalesce((select jsonb_agg(jsonb_build_object('batchId', x.data->>'Batch ID', 'name', x.data->>'Name',
                   'days', public.clsdemo_b_days(x.data->'Days'), 'time', x.data->>'Class Time', 'minutes', cls_util_int(x.data->'Minutes'),
                   'students', jsonb_array_length(public.clsdemo_ba_roster(x.data->>'Batch ID', public.clsdemo_ba_today())))
                   order by x.data->>'Batch ID')
                   from public.clsdemo_batches x
                  where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') = 'Active' and x.data->>'Teacher ID' = tk), '[]'::jsonb),
      'held',    (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'held' and t.taken_by = tk),
      'subTook', (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'sub' and t.taken_by = tk),
      'absent',  (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'absent' and t.teacher_id = tk),
      'covered', (select count(*) from public.clsdemo_batt t where t.day between m and m_end and t.status = 'sub' and t.teacher_id = tk),
      'days', coalesce((select jsonb_agg(jsonb_build_object('batchId', t.batch_id, 'day', to_char(t.day, 'YYYY-MM-DD'), 'status', t.status,
                   'own', t.teacher_id = tk, 'takenBy', nullif(t.taken_by, ''), 'takenByName', public.clsdemo_cx_tname(nullif(t.taken_by, '')), 'present', (select count(*) from jsonb_each_text(t.marks) e where e.value = 'P'),
                   'absentN', (select count(*) from jsonb_each_text(t.marks) e where e.value = 'A')) order by t.day desc, t.batch_id)
                   from public.clsdemo_batt t where t.day between m and m_end and t.status <> '' and (t.taken_by = tk or t.teacher_id = tk)), '[]'::jsonb),
      'covers', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'batchId', x.batch_id, 'date', to_char(x.sdate, 'YYYY-MM-DD'),
                   'subId', x.sub_id, 'sub', public.clsdemo_cx_tname(x.sub_id), 'teacherId', x.teacher_id, 'teacher', public.clsdemo_cx_tname(x.teacher_id), 'note', x.note) order by x.sdate)
                   from public.clsdemo_bsubs x where x.status = 'planned' and (x.sub_id = tk or x.teacher_id = tk)
                    and x.sdate between public.clsdemo_ba_today() - 7 and public.clsdemo_ba_today() + 60), '[]'::jsonb));
  end if;

  return public.clsdemo_cx_err('Unknown action: ' || a);
end $$;

-- ---------------------------------------------------------------------
-- TEACHER door (teacher page session). A teacher marks the students of their own batch,
-- or of a batch they cover that day, for today and yesterday only.
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_ba_who(b jsonb, d date, tid text) returns text
language sql stable security definer set search_path = public as $$
  -- 'own' / 'sub' / null: may this teacher see (and, today/yesterday, mark) that class day?
  select case
    when (public.clsdemo_ba_plansub(b->>'Batch ID', d)).sub_id = tid then 'sub'
    when b->>'Teacher ID' = tid and (public.clsdemo_ba_plansub(b->>'Batch ID', d)).id is null then 'own'
    when b->>'Teacher ID' = tid then 'own-covered'
    end
$$;

create or replace function public.clsdemo_batt_t(p_session text, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  tid text := public.clsdemo_cx_tid(p_session); a text := coalesce(p->>'action', '');
  td date := public.clsdemo_ba_today(); d date := cls_util_asdate(p->>'date'); b jsonb; who text; r public.clsdemo_batt; j jsonb;
begin
  if tid is null then return public.clsdemo_cx_err('signed_out'); end if;
  d := coalesce(d, td);

  if a = 'list' then
    return jsonb_build_object('result', 'success', 'today', to_char(td, 'YYYY-MM-DD'),
      'batches', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'batchId', x.data->>'Batch ID', 'name', x.data->>'Name', 'course', x.data->>'Course',
                 'days', public.clsdemo_b_days(x.data->'Days'), 'time', x.data->>'Class Time', 'minutes', cls_util_int(x.data->'Minutes'),
                 'students', jsonb_array_length(public.clsdemo_ba_roster(x.data->>'Batch ID', td)),
                 'tb', x.data->>'Teacher Token',
                 'today', case when public.clsdemo_ba_isday(x.data, td) or exists (select 1 from public.clsdemo_batt t where t.batch_id = x.data->>'Batch ID' and t.day = td)
                               then public.clsdemo_ba_json(x.data, td, false) || jsonb_build_object('who', public.clsdemo_ba_who(x.data, td, tid)) end,
                 'yesterday', case when public.clsdemo_ba_isday(x.data, td - 1) or exists (select 1 from public.clsdemo_batt t where t.batch_id = x.data->>'Batch ID' and t.day = td - 1)
                               then public.clsdemo_ba_json(x.data, td - 1, false) || jsonb_build_object('who', public.clsdemo_ba_who(x.data, td - 1, tid)) end)
               order by x.data->>'Class Time', x.data->>'Batch ID')
          from public.clsdemo_batches x
         where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') = 'Active' and x.data->>'Teacher ID' = tid), '[]'::jsonb),
      'covers', coalesce((
        select jsonb_agg(public.clsdemo_ba_json(public.clsdemo_ba_batch(s.batch_id), s.sdate, false)
                 || jsonb_build_object('who', 'sub', 'coverId', s.id,
                      'meet', case when s.sdate between td - 1 and td then public.clsdemo_ba_batch(s.batch_id)->>'Meet Link' end)
               order by s.sdate, s.id)
          from public.clsdemo_bsubs s
         where s.sub_id = tid and s.status = 'planned' and s.sdate between td - 1 and td + 30
           and public.clsdemo_ba_batch(s.batch_id) is not null), '[]'::jsonb));
  end if;

  b := public.clsdemo_ba_batch(coalesce(p->>'batchId', ''));
  if b is null then return public.clsdemo_cx_err('No such batch'); end if;
  who := public.clsdemo_ba_who(b, d, tid);
  if who is null then return public.clsdemo_cx_err('no_access'); end if;

  if a = 'get' then
    j := public.clsdemo_ba_json(b, d, true);
    return jsonb_build_object('result', 'success', 'day', j || jsonb_build_object('who', who,
      'canMark', who in ('own', 'sub') and d between td - 1 and td and coalesce(j->>'status', '') not in ('absent', 'off')));
  end if;

  if a = 'mark' then
    if who not in ('own', 'sub') then return public.clsdemo_cx_err('A substitute is taking this class'); end if;
    if d < td - 1 or d > td then return public.clsdemo_cx_err('Only today''s and yesterday''s class can be marked'); end if;
    select * into r from public.clsdemo_batt where batch_id = b->>'Batch ID' and day = d;
    if coalesce(r.status, '') in ('absent', 'off') then return public.clsdemo_cx_err('The office marked no class that day'); end if;
    if not public.clsdemo_ba_isday(b, d) and r.id is null then return public.clsdemo_cx_err('No class that day'); end if;
    perform public.clsdemo_ba_setmarks(b, d, coalesce(p->'marks', '{}'::jsonb), tid);
    -- marking the students means the class was held: by the teacher, or by that day's substitute
    if coalesce(r.status, '') = '' then
      perform public.clsdemo_ba_setstatus(b, d, case when who = 'sub' then 'sub' else 'held' end, case when who = 'sub' then tid end, null, null, tid);
      update public.clsdemo_batt set admin_by = null, admin_at = null where batch_id = b->>'Batch ID' and day = d;
    end if;
    j := public.clsdemo_ba_json(b, d, true);
    return jsonb_build_object('result', 'success', 'day', j || jsonb_build_object('who', who, 'canMark', true));
  end if;

  return public.clsdemo_cx_err('Unknown action: ' || a);
end $$;

-- ---------------------------------------------------------------------
-- who may call what
-- ---------------------------------------------------------------------
do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'clsdemo\_ba\_%'
  loop execute 'revoke all on function ' || f || ' from public, anon, authenticated'; end loop;
end $$;
revoke all on function public.clsdemo_batt_a(jsonb) from public, anon;
grant execute on function public.clsdemo_batt_a(jsonb) to authenticated;
revoke all on function public.clsdemo_batt_t(text, jsonb) from public;
grant execute on function public.clsdemo_batt_t(text, jsonb) to anon, authenticated;
