-- clsdemo-sheet-v2.sql — Demo admin class sheet only (clsdemo_). 2026-12-11.
-- 1. TEACHER NOTICES THAT OPEN SOMETHING
--    clsdemo_tnotes.ref (jsonb): what a notice is about — {k:'student', planId} · {k:'cover', id, date} · {k:'bcover', batchId, date}
--    · a NEW STUDENT for a teacher (a class made with a teacher, or the teacher changed): a notice to the new teacher
--      (and a short one to the teacher the student left)
--    · a COVER: the cover window's notices now carry the cover (clsdemo_tsubadmin), a Sub marked in the attendance
--      notifies the covering teacher too (clsdemo_att_cover_sync), and a BATCH cover notifies (clsdemo_bsubs)
-- 2. WHAT CHANGED, FOR THE STUDENT'S SHEET
--    · a class's time / days / minutes / per-day times: data.timeChangedAt + data.timeWas (clsdemo_plans)
--    · a class sheet's study material: data."SM Changed At" (clsdemo_classes)
--    · a batch's time / days / minutes, study material: "Time Changed At", "Time Was", "SM Changed At" (clsdemo_batches)
--    clsdemo_sheet_more (sopen 'plan') and clsdemo_b_more (batch view) give: timeChangedAt, timeWas, smChangedAt
-- 3. ATTENDANCE AND A COVER — ONE OR THE OTHER FOR A DAY, NEVER BOTH
--    · a cover cannot be arranged for a day the attendance already marks Completed / Student Absent / Student Leave
--      (Teacher Absent, Note or nothing: the cover is fine — Teacher Absent is why there is a cover)
--    · marking a day Completed / Student Absent / Student Leave in the attendance cancels a cover planned for it,
--      and the covering teacher is told
--    · the covering teacher's "Class done" now also works on a day marked Teacher Absent (it becomes Substitute)
-- Safe to run again.

alter table public.clsdemo_tnotes add column if not exists ref jsonb;

create or replace function public.clsdemo_t_notes_json(tid text)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(x.j order by x.created_at), '[]'::jsonb) from (
    select n.created_at, jsonb_build_object('id', n.id, 'from', n.from_role, 'kind', n.kind, 'body', n.body,
      'leave', n.leave, 'at', n.created_at, 'ref', n.ref) as j
      from public.clsdemo_tnotes n where n.teacher_id = tid and not n.deleted
     order by n.created_at desc limit 150) x
$function$;

create or replace function public.clsdemo_sub_notice_r(p_tid text, p_ref jsonb, p_body text)
 returns void language sql security definer set search_path to 'public' as $function$
  insert into public.clsdemo_tnotes (teacher_id, from_role, kind, body, ref)
  select p_tid, 'a', 'notice', left(p_body, 2000), p_ref where coalesce(p_tid, '') <> ''
$function$;
revoke all on function public.clsdemo_sub_notice_r(text, jsonb, text) from public, anon, authenticated;

create or replace function public.clsdemo_hm(t text) returns text language sql immutable as $$
  select case when coalesce(t, '') ~ '^\d{1,2}:\d{2}' then to_char(('2000-01-01 ' || substr(t, 1, 5))::timestamp, 'FMHH12:MI AM') else '' end
$$;

-- the cover window: its two "arranged" notices carry what they are about
do $m$
declare d text; n int;
begin
  select pg_get_functiondef('public.clsdemo_tsubadmin(jsonb)'::regprocedure) into d;
  if position('sub_notice_r' in d) = 0 then
    n := length(d);
    d := replace(d, $x$perform clsdemo_sub_notice(sid, 'Cover class · '$x$,
                    $x$perform clsdemo_sub_notice_r(sid, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(s.sdate, 'YYYY-MM-DD')), 'Cover class · '$x$);
    if length(d) = n then raise exception 'clsdemo_tsubadmin: the cover notice was not found'; end if;
    n := length(d);
    d := replace(d, $x$perform clsdemo_sub_notice(s.teacher_id, 'Your class '$x$,
                    $x$perform clsdemo_sub_notice_r(s.teacher_id, jsonb_build_object('k', 'student', 'planId', s.plan_id), 'Your class '$x$);
    if length(d) = n then raise exception 'clsdemo_tsubadmin: the own-teacher notice was not found'; end if;
    execute d;
  end if;
end $m$;

-- a Sub marked in the attendance: the cover follows (as before) and the covering teacher hears of it
create or replace function public.clsdemo_att_cover_sync()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare
  pid text := new.data->>'planId'; dt date; sub text := nullif(trim(coalesce(new.data->>'takenBy', '')), '');
  is_sub boolean := coalesce(new.data->>'status', '') = 'Substitute' and not coalesce(new.deleted, false);
  s public.clsdemo_tsubs; was text;
begin
  if tg_op = 'UPDATE' and old.data is not distinct from new.data and old.deleted is not distinct from new.deleted then return null; end if;
  if coalesce(new.data->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' then dt := (new.data->>'date')::date; end if;
  if pid is null or dt is null then return null; end if;
  if is_sub and sub is not null then
    select x.sub_id into was from public.clsdemo_tsubs x where x.plan_id = pid and x.sdate = dt and x.status = 'planned' limit 1;
    update public.clsdemo_tsubs set sub_id = sub, updated_at = now()
     where plan_id = pid and sdate = dt and status = 'planned' and sub_id is distinct from sub;
    if not exists (select 1 from public.clsdemo_tsubs where plan_id = pid and sdate = dt and status = 'planned') then
      insert into public.clsdemo_tsubs (plan_id, sdate, teacher_id, sub_id, status, note)
      values (pid, dt, coalesce(new.data->>'teacherId', ''), sub, 'planned', 'From attendance');
    end if;
    -- the covering teacher hears of it once (not again for the same cover), for yesterday on
    if was is distinct from sub and dt >= public.clsdemo_s_today() - 1
       and not (coalesce(new.data->>'via', '') = 'teacher-cover' and coalesce(new.data->>'takenBy', '') = sub) then
      select * into s from public.clsdemo_tsubs x where x.plan_id = pid and x.sdate = dt and x.status = 'planned' limit 1;
      if s.id is not null then
        perform public.clsdemo_sub_notice_r(sub, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(dt, 'YYYY-MM-DD')),
          'Cover class · ' || public.clsdemo_sub_line(s) || ' — marked by the office in the attendance.');
      end if;
    end if;
  elsif not coalesce(new.deleted, false) and coalesce(new.data->>'mark', '') in ('P', 'E', 'A', 'L') then
    -- the day is marked (held by the own teacher, or no class): a planned cover goes, and the covering teacher hears of it
    for s in update public.clsdemo_tsubs x set status = 'cancelled', updated_at = now()
               where x.plan_id = pid and x.sdate = dt and x.status = 'planned' returning * loop
      perform public.clsdemo_sub_notice_r(s.sub_id, null,
        'Cover cancelled · ' || public.clsdemo_sub_line(s) || ' — the office marked this day in the attendance (' || coalesce(nullif(new.data->>'status', ''), 'marked') || ').');
    end loop;
  else
    update public.clsdemo_tsubs set status = 'cancelled', updated_at = now()
     where plan_id = pid and sdate = dt and status = 'planned' and note = 'From attendance';
  end if;
  return null;
end $function$;

-- a batch cover: planned → the covering teacher hears of it; cancelled or moved → told too
create or replace function public.clsdemo_bsubs_notify()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare b jsonb; line text;
begin
  select x.data into b from public.clsdemo_batches x where x.data->>'Batch ID' = new.batch_id and not x.deleted limit 1;
  line := to_char(new.sdate, 'Dy DD Mon') ||
          case when public.clsdemo_hm(b->>'Class Time') <> '' then ' · ' || public.clsdemo_hm(b->>'Class Time') else '' end ||
          ' · ' || new.batch_id || coalesce(' ' || nullif(b->>'Name', ''), '');
  if new.status = 'planned' and (tg_op = 'INSERT' or old.status is distinct from 'planned' or old.sub_id is distinct from new.sub_id) then
    perform public.clsdemo_sub_notice_r(new.sub_id, jsonb_build_object('k', 'bcover', 'batchId', new.batch_id, 'date', to_char(new.sdate, 'YYYY-MM-DD')),
      'Batch cover · ' || line || '. It is in your Today on that day.' || case when coalesce(new.note, '') <> '' then ' Note: ' || new.note else '' end);
  end if;
  if tg_op = 'UPDATE' and old.status = 'planned' and (new.status <> 'planned' or old.sub_id is distinct from new.sub_id) then
    perform public.clsdemo_sub_notice_r(old.sub_id, null, 'Batch cover cancelled · ' || line || '.');
  end if;
  return null;
end $function$;
drop trigger if exists clsdemo_bsubs_notify on public.clsdemo_bsubs;
create trigger clsdemo_bsubs_notify after insert or update on public.clsdemo_bsubs
  for each row execute function public.clsdemo_bsubs_notify();

-- a new student for a teacher
create or replace function public.clsdemo_plans_tnotify()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare
  nt text := coalesce(new.data->>'teacherId', ''); ot text := '';
  nm text; frm text; tm text; dys text;
begin
  begin
    if tg_op = 'UPDATE' then ot := coalesce(old.data->>'teacherId', ''); end if;
    if nt = ot or coalesce(new.deleted, false) or coalesce(nullif(new.data->>'status', ''), 'Active') <> 'Active' then return null; end if;
    select coalesce(nullif(x.data->>'name', ''), new.data->>'studentId') into nm from public.clsdemo_students x where x.id = new.data->>'studentId';
    nm := coalesce(nm, new.data->>'studentId', 'A student');
    frm := coalesce(nullif(new.data->>'teacherChangedFrom', ''), nullif(new.data->>'startDate', ''), public.clsdemo_ist_today());
    if frm < public.clsdemo_ist_today() then frm := public.clsdemo_ist_today(); end if;
    tm := public.clsdemo_hm(new.data->>'time');
    select string_agg(x, ' ') into dys from jsonb_array_elements_text(coalesce(public.clsdemo_b_days(new.data->'days'), '[]'::jsonb)) x;
    if nt <> '' then
      perform public.clsdemo_sub_notice_r(nt, jsonb_build_object('k', 'student', 'planId', new.id),
        'New student · ' || nm || coalesce(' (' || nullif(new.data->>'course', '') || ')', '') ||
        coalesce(' · ' || nullif(dys, ''), '') || case when tm <> '' then ' · ' || tm else '' end ||
        '. In your Students from ' || to_char(frm::date, 'Dy DD Mon') || '.');
    end if;
    if ot <> '' then
      perform public.clsdemo_sub_notice_r(ot, null,
        'Student moved · ' || nm || coalesce(' (' || nullif(new.data->>'course', '') || ')', '') || ' goes to another teacher from ' || to_char(frm::date, 'Dy DD Mon') || '.');
    end if;
  exception when others then null;
  end;
  return null;
end $function$;
drop trigger if exists clsdemo_plans_tnotify on public.clsdemo_plans;
create trigger clsdemo_plans_tnotify after insert or update on public.clsdemo_plans
  for each row execute function public.clsdemo_plans_tnotify();

-- what changed: stamps
create or replace function public.clsdemo_plans_stamp()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if coalesce(old.data->>'time', '') is distinct from coalesce(new.data->>'time', '')
     or coalesce(old.data->'times', '{}'::jsonb) is distinct from coalesce(new.data->'times', '{}'::jsonb)
     or (public.clsdemo_b_days(old.data->'days') #>> '{}') is distinct from (public.clsdemo_b_days(new.data->'days') #>> '{}')
     or coalesce(old.data->>'duration', '') is distinct from coalesce(new.data->>'duration', '') then
    new.data := new.data || jsonb_build_object('timeChangedAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
                                               'timeWas', coalesce(old.data->>'time', ''));
  end if;
  return new;
end $function$;
drop trigger if exists clsdemo_plans_stamp on public.clsdemo_plans;
create trigger clsdemo_plans_stamp before update on public.clsdemo_plans
  for each row execute function public.clsdemo_plans_stamp();

create or replace function public.clsdemo_classes_stamp()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if coalesce(old.data->>'Study Material', '') is distinct from coalesce(new.data->>'Study Material', '') then
    new.data := new.data || jsonb_build_object('SM Changed At', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  end if;
  return new;
end $function$;
drop trigger if exists clsdemo_classes_stamp on public.clsdemo_classes;
create trigger clsdemo_classes_stamp before update on public.clsdemo_classes
  for each row execute function public.clsdemo_classes_stamp();

create or replace function public.clsdemo_batches_stamp()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare at text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
begin
  if coalesce(old.data->>'Study Material', '') is distinct from coalesce(new.data->>'Study Material', '') then
    new.data := new.data || jsonb_build_object('SM Changed At', at);
  end if;
  if coalesce(old.data->>'Class Time', '') is distinct from coalesce(new.data->>'Class Time', '')
     or (public.clsdemo_b_days(old.data->'Days') #>> '{}') is distinct from (public.clsdemo_b_days(new.data->'Days') #>> '{}')
     or coalesce(old.data->>'Minutes', '') is distinct from coalesce(new.data->>'Minutes', '') then
    new.data := new.data || jsonb_build_object('Time Changed At', at, 'Time Was', coalesce(old.data->>'Class Time', ''));
  end if;
  return new;
end $function$;
drop trigger if exists clsdemo_batches_stamp on public.clsdemo_batches;
create trigger clsdemo_batches_stamp before update on public.clsdemo_batches
  for each row execute function public.clsdemo_batches_stamp();

-- the student's sheet reads them
create or replace function public.clsdemo_sheet_more(c public.clsdemo_classes)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare
  t   date := public.clsdemo_s_today();
  pid text;
  pl  jsonb;
begin
  if c.id is null then return '{}'::jsonb; end if;
  pid := public.clsdemo_sheet_state(c)->>'planId';
  if coalesce(pid, '') = '' then return jsonb_build_object('smChangedAt', coalesce(c.data->>'SM Changed At', '')); end if;
  select x.data into pl from public.clsdemo_e_plans() x where x.id = pid limit 1;
  if pl is null then return jsonb_build_object('smChangedAt', coalesce(c.data->>'SM Changed At', '')); end if;
  return jsonb_build_object(
    'time',    coalesce(pl->>'time', ''),
    'times',   case when jsonb_typeof(pl->'times') = 'object' then pl->'times' else '{}'::jsonb end,
    'minutes', coalesce(nullif(pl->>'duration', '')::int, 0),
    'days',    case when jsonb_typeof(pl->'days') = 'array' then pl->'days' else '[]'::jsonb end,
    'teacher', case when coalesce(pl->>'teacherId', '') = '' then '' else coalesce(public.clsdemo_cx_tname(pl->>'teacherId'), '') end,
    'covers',  coalesce((select jsonb_agg(jsonb_build_object('date', to_char(s.sdate, 'YYYY-MM-DD'),
                                                             'name', coalesce(public.clsdemo_cx_tname(s.sub_id), '')) order by s.sdate)
                           from public.clsdemo_tsubs s
                          where s.plan_id = pid and s.status = 'planned' and s.sdate between t and t + 14), '[]'::jsonb),
    'timeChangedAt', coalesce(pl->>'timeChangedAt', ''),
    'timeWas',       coalesce(pl->>'timeWas', ''),
    'smChangedAt',   coalesce(c.data->>'SM Changed At', ''));
end $f$;
revoke all on function public.clsdemo_sheet_more(public.clsdemo_classes) from public, anon, authenticated;

create or replace function public.clsdemo_b_more(b jsonb) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'teacherName', coalesce(public.clsdemo_cx_tname(coalesce(b->>'Teacher ID', '')), ''),
    'covers', coalesce((
      select jsonb_agg(jsonb_build_object('date', to_char(s.sdate, 'YYYY-MM-DD'), 'name', coalesce(public.clsdemo_cx_tname(s.sub_id), '')) order by s.sdate)
        from public.clsdemo_bsubs s
       where s.batch_id = b->>'Batch ID' and s.status = 'planned'
         and s.sdate between public.clsdemo_ba_today() and public.clsdemo_ba_today() + 14), '[]'::jsonb),
    'offDays', coalesce((
      select jsonb_agg(jsonb_build_object('date', to_char(t.day, 'YYYY-MM-DD'), 'status', t.status) order by t.day)
        from public.clsdemo_batt t
       where t.batch_id = b->>'Batch ID' and t.status in ('off', 'absent')
         and t.day between public.clsdemo_ba_today() and public.clsdemo_ba_today() + 60), '[]'::jsonb),
    'timeChangedAt', coalesce(b->>'Time Changed At', ''),
    'timeWas',       coalesce(b->>'Time Was', ''),
    'smChangedAt',   coalesce(b->>'SM Changed At', ''))
$$;
revoke all on function public.clsdemo_b_more(jsonb) from public, anon, authenticated;

-- 3. a cover is not arranged on a day the attendance already marks
do $m$
declare d text; n int;
begin
  select pg_get_functiondef('public.clsdemo_tsubadmin(jsonb)'::regprocedure) into d;
  if position('already marked in the attendance' in d) = 0 then
    n := length(d);
    d := replace(d, $x$    if sid = coalesce(pl.data->>'teacherId', '') then return clsdemo_t_err('That is the class''s own teacher'); end if;$x$,
      $x$    if sid = coalesce(pl.data->>'teacherId', '') then return clsdemo_t_err('That is the class''s own teacher'); end if;
    if exists (select 1 from public.clsdemo_att a where a.id = pl.id || '-' || to_char(d, 'YYYYMMDD') and not a.deleted
                  and coalesce(a.data->>'mark', '') in ('P', 'E', 'A', 'L')) then
      return clsdemo_t_err('This day is already marked in the attendance (' ||
        coalesce((select nullif(a.data->>'status', '') from public.clsdemo_att a where a.id = pl.id || '-' || to_char(d, 'YYYYMMDD')), 'marked') ||
        '). Change the attendance first, then arrange the cover.');
    end if;$x$);
    if length(d) = n then raise exception 'clsdemo_tsubadmin: the place for the attendance check was not found'; end if;
    execute d;
  end if;
end $m$;

-- the covering teacher's "Class done" also works on a day marked Teacher Absent
do $m$
declare d text; n int;
begin
  select pg_get_functiondef('public.clsdemo_tsubdone(text, bigint, boolean)'::regprocedure) into d;
  if position($x$<> 'T'$x$ in d) = 0 then
    n := length(d);
    d := replace(d, $x$and coalesce(cur->>'mark', '') <> 'N'$x$, $x$and coalesce(cur->>'mark', '') <> 'N' and coalesce(cur->>'mark', '') <> 'T'$x$);
    if length(d) = n then raise exception 'clsdemo_tsubdone: the place was not found'; end if;
    execute d;
  end if;
end $m$;
