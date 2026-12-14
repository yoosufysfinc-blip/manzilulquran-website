-- =====================================================================
-- clsdemo-batch-v2.sql  ·  DEMO admin class sheet only (prefix clsdemo_)
-- Batch classes, phase 1. The live Admin class sheet (cls_) is not touched.
--   1 · helpers: class days, due day cycle, access till (the latest change wins)
--   2 · batch admin actions (batch_list/get/save/enrol/renew/undo/status/find)
--   3 · batch students sign in with WhatsApp number + date of birth
--   4 · the student / teacher batch page: schedule, access, statuses
--   5 · history: batch changes, joins/pauses/leaves, renewals, class schedule changes
--   6 · one admission series for individual and batch students
--   7 · teacher numbers MQT001, MQT002 … (the demo teachers are renumbered once)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1 · HELPERS
-- ---------------------------------------------------------------------
-- class days as ["Mon","Wed",…] in week order; takes an array or "Mon, Wed"
create or replace function public.clsdemo_b_days(v jsonb) returns jsonb
language sql immutable set search_path to 'public' as $$
  select coalesce(jsonb_agg(d order by array_position(array['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], d)), '[]'::jsonb)
    from (select distinct initcap(left(cls_util_trim(x), 3)) as d
            from jsonb_array_elements_text(case when jsonb_typeof(v) = 'array' then v
                   else to_jsonb(regexp_split_to_array(coalesce(v #>> '{}', ''), '\s*,\s*')) end) x) q
   where d in ('Mon','Tue','Wed','Thu','Fri','Sat','Sun')
$$;

-- the days with no class, as the calendar engine names them
create or replace function public.clsdemo_b_weekoff(p_days jsonb) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_agg(u.f order by u.o), '[]'::jsonb)
    from unnest(array['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
                array['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']) with ordinality as u(s, f, o)
   where not (coalesce(p_days, '[]'::jsonb) ? u.s)
$$;

create or replace function public.clsdemo_b_due(v jsonb) returns integer
language sql immutable set search_path to 'public' as $$
  select greatest(1, least(28, coalesce(nullif(cls_util_int(v), 0), 1)))
$$;

-- the first day of the fee cycle a day falls in (the batch due day, 1–28)
create or replace function public.clsdemo_b_cycle(p_due integer, p_day date) returns date
language sql immutable as $$
  select case when extract(day from p_day)::int >= greatest(1, least(28, coalesce(p_due, 1)))
              then make_date(extract(year from p_day)::int, extract(month from p_day)::int, greatest(1, least(28, coalesce(p_due, 1))))
              else (make_date(extract(year from p_day)::int, extract(month from p_day)::int, greatest(1, least(28, coalesce(p_due, 1)))) - interval '1 month')::date end
$$;

-- a student's status on a batch: Active, Paused or Left (old rows: the Active tick)
create or replace function public.clsdemo_b_rstatus(r jsonb) returns text
language sql immutable set search_path to 'public' as $$
  select case when coalesce(r->>'Status', '') in ('Active', 'Paused', 'Left') then r->>'Status'
              when cls_util_true(r->'Active') then 'Active' else 'Paused' end
$$;

-- access till: the latest change for the student wins (an undo removes a change)
create or replace function public.clsdemo_bt_till(p_bid text, p_sid text) returns text
language sql stable set search_path to 'public' as $$
  select coalesce((select cls_util_date(a.data->'Paid Until') from public.clsdemo_batch_access a
                    where not a.deleted and a.data->>'Batch ID' = p_bid and upper(a.data->>'Student ID') = upper(p_sid)
                      and cls_util_date(a.data->'Paid Until') <> ''
                    order by coalesce(nullif(a.data->>'At', ''), a.updated_at, '') desc, a.id desc limit 1), '')
$$;

create or replace function public.clsdemo_bt_last(p_bid text, p_sid text) returns text
language sql stable set search_path to 'public' as $$
  select a.id from public.clsdemo_batch_access a
   where not a.deleted and a.data->>'Batch ID' = p_bid and upper(a.data->>'Student ID') = upper(p_sid)
     and cls_util_date(a.data->'Paid Until') <> ''
   order by coalesce(nullif(a.data->>'At', ''), a.updated_at, '') desc, a.id desc limit 1
$$;

-- older callers ask for this name
create or replace function public.clsdemo_paid_until(p_bid text, p_sid text) returns text
language sql stable set search_path to 'public' as $$
  select clsdemo_bt_till(p_bid, p_sid)
$$;

-- ok (more than 5 days), due (0–5 days), grace, locked, none (no access yet), paused, left
create or replace function public.clsdemo_bt_state(b jsonb, p_sid text, p_status text) returns jsonb
language plpgsql stable set search_path to 'public' as $$
declare
  till text := clsdemo_bt_till(b->>'Batch ID', p_sid);
  g    int  := greatest(0, cls_util_int(b->'Grace Days'));
  lft  int;
begin
  lft := case when till <> '' then cls_util_days_until(till) end;
  return jsonb_build_object('till', till, 'daysLeft', lft, 'state',
    case when p_status = 'Left' then 'left'
         when p_status = 'Paused' then 'paused'
         when till = '' or lft is null then 'none'
         when lft > 5 then 'ok'
         when lft >= 0 then 'due'
         when lft >= -g then 'grace'
         else 'locked' end);
end $$;

create or replace function public.clsdemo_b_counts(b jsonb) returns jsonb
language sql stable set search_path to 'public' as $$
  select jsonb_build_object('total', count(*) filter (where st <> 'left'), 'ok', count(*) filter (where st = 'ok'),
    'due', count(*) filter (where st = 'due'), 'grace', count(*) filter (where st = 'grace'),
    'locked', count(*) filter (where st = 'locked'), 'none', count(*) filter (where st = 'none'),
    'paused', count(*) filter (where st = 'paused'), 'left', count(*) filter (where st = 'left'))
  from (select clsdemo_bt_state(b, r.data->>'Student ID', clsdemo_b_rstatus(r.data))->>'state' as st
          from public.clsdemo_batch_roster r where not r.deleted and r.data->>'Batch ID' = b->>'Batch ID') q
$$;

create or replace function public.clsdemo_b_json(b jsonb) returns jsonb
language sql stable set search_path to 'public' as $$
  select jsonb_build_object(
    'batchId', b->>'Batch ID', 'name', coalesce(b->>'Name', ''), 'course', coalesce(b->>'Course', ''), 'language', coalesce(b->>'Language', ''),
    'teacherId', coalesce(b->>'Teacher ID', ''),
    'teacherName', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = b->>'Teacher ID' and not t.deleted), ''),
    'days', clsdemo_b_days(b->'Days'), 'time', coalesce(b->>'Class Time', ''), 'minutes', coalesce(nullif(cls_util_int(b->'Minutes'), 0), 60),
    'startDate', cls_util_date(b->'Start Date'), 'dueDay', clsdemo_b_due(b->'Due Day'), 'calTill', cls_util_date(b->'Cal Till'),
    'meetLink', coalesce(b->>'Meet Link', ''), 'whatsapp', coalesce(b->>'WhatsApp Group Link', ''),
    'studyMaterial', coalesce(b->>'Study Material', ''), 'subjects', cls_util_list(b->'Subjects'),
    'graceDays', greatest(0, cls_util_int(b->'Grace Days')), 'capacity', greatest(0, cls_util_int(b->'Capacity')),
    'status', coalesce(nullif(b->>'Status', ''), 'Active'), 'notes', coalesce(b->>'Notes', ''),
    'shareToken', coalesce(b->>'Share Token', ''), 'teacherToken', coalesce(b->>'Teacher Token', ''),
    'model', cls_util_int(b->'Model'), 'created', coalesce(b->>'Created Date', ''))
$$;

-- the batch timetable as calendar sheets for the class page: this fee cycle and the next ones
-- up to "Cal Till" (at most three), every class day with the batch's one Meet link
create or replace function public.clsdemo_b_cals(b jsonb) returns jsonb
language plpgsql stable set search_path to 'public' as $$
declare
  sd  date := cls_util_asdate(cls_util_date(b->'Start Date'));
  ct  date := cls_util_asdate(cls_util_date(b->'Cal Till'));
  due int  := clsdemo_b_due(b->'Due Day');
  td  date := cls_util_asdate(cls_util_today());
  off jsonb := clsdemo_b_weekoff(clsdemo_b_days(b->'Days'));
  lk  text := cls_util_trim(b->>'Meet Link');
  cs  date; a date; z date; i int := 0;
  out jsonb := '[]'::jsonb;
begin
  if sd is null or ct is null or ct < sd then return out; end if;
  cs := clsdemo_b_cycle(due, greatest(sd, td));
  while i < 3 loop
    a := greatest(cs, sd);
    exit when a > ct;
    z := least((cs + interval '1 month')::date - 1, ct);
    if z >= a then
      out := out || jsonb_build_object('name', to_char(a, 'FMDD Mon') || ' – ' || to_char(z, 'FMDD Mon'),
        'startDate', to_char(a, 'YYYY-MM-DD'), 'days', z - a + 1, 'weeklyOff', off,
        'links', case when lk ~* '^https?://' then jsonb_build_array(lk) else '[]'::jsonb end, 'active', true);
      i := i + 1;
    end if;
    cs := (cs + interval '1 month')::date;
  end loop;
  return out;
end $$;

-- ---------------------------------------------------------------------
-- 2 · BATCH ADMIN ACTIONS (through clsdemo_admin)
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_b_list(d jsonb) returns jsonb
language sql stable set search_path to 'public' as $$
  select jsonb_build_object('result', 'success', 'today', cls_util_today(),
    'batches', coalesce((select jsonb_agg(clsdemo_b_json(x.data) || jsonb_build_object('counts', clsdemo_b_counts(x.data))
                                order by (coalesce(nullif(x.data->>'Status', ''), 'Active') = 'Ended'), coalesce(x.data->>'Class Time', ''), x.id)
                           from public.clsdemo_batches x where not x.deleted), '[]'::jsonb),
    'teachers', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', coalesce(t.data->>'name', t.id),
                                'languages', coalesce(t.data->'languages', '[]'::jsonb)) order by t.data->>'name')
                           from public.clsdemo_teachers t
                          where not t.deleted and coalesce(nullif(t.data->>'status', ''), 'Active') = 'Active'
                            and coalesce(t.data->>'kind', 'teacher') <> 'staff'), '[]'::jsonb))
$$;

create or replace function public.clsdemo_b_get(d jsonb) returns jsonb
language plpgsql stable set search_path to 'public' as $$
declare bid text := cls_util_str(d->'batchId'); b jsonb;
begin
  select x.data into b from public.clsdemo_batches x where x.id = bid and not x.deleted;
  if b is null then return cls_util_err('Batch not found'); end if;
  return jsonb_build_object('result', 'success', 'today', cls_util_today(),
    'batch', clsdemo_b_json(b) || jsonb_build_object('counts', clsdemo_b_counts(b)),
    'students', coalesce((select jsonb_agg(q.j order by q.st = 'Left', lower(q.nm)) from (
      select clsdemo_b_rstatus(r.data) as st, coalesce(nullif(s.data->>'name', ''), r.data->>'Student Name', '') as nm,
        jsonb_build_object('rowId', r.id, 'studentId', r.data->>'Student ID',
          'name', coalesce(nullif(s.data->>'name', ''), r.data->>'Student Name', ''),
          'whatsapp', coalesce(nullif(s.data->>'whatsapp', ''), s.data->>'phone', ''), 'cc', coalesce(nullif(s.data->>'whatsappCC', ''), '91'),
          'dob', coalesce(s.data->>'dob', ''), 'guardian', coalesce(s.data->>'guardian', ''), 'gender', coalesce(s.data->>'gender', ''),
          'canSignIn', (length(clsdemo_t_digits(coalesce(nullif(s.data->>'whatsapp', ''), s.data->>'phone', ''))) >= 9 and cls_util_dob(s.data->>'dob') <> ''),
          'status', clsdemo_b_rstatus(r.data), 'joined', coalesce(nullif(r.data->>'Joined', ''), left(coalesce(r.data->>'Created Date', ''), 10)),
          'leftOn', coalesce(r.data->>'Left On', ''),
          'devices', (select count(*) from public.clsdemo_batch_sessions z where z.batch_id = bid and z.student_id = r.data->>'Student ID' and not z.deleted),
          'access', coalesce((select jsonb_agg(jsonb_build_object('rowId', a.id, 'till', cls_util_date(a.data->'Paid Until'),
                      'from', coalesce(a.data->>'From', ''), 'months', cls_util_int(a.data->'Months'), 'kind', coalesce(a.data->>'Kind', ''),
                      'at', coalesce(nullif(a.data->>'At', ''), a.updated_at, ''), 'by', coalesce(a.data->>'By', ''),
                      'note', coalesce(a.data->>'Note', '')) order by a.k desc)
                    from (select a2.*, coalesce(nullif(a2.data->>'At', ''), a2.updated_at, '') || a2.id as k from public.clsdemo_batch_access a2
                           where not a2.deleted and a2.data->>'Batch ID' = bid and upper(a2.data->>'Student ID') = upper(r.data->>'Student ID')
                             and cls_util_date(a2.data->'Paid Until') <> ''
                           order by coalesce(nullif(a2.data->>'At', ''), a2.updated_at, '') desc, a2.id desc limit 12) a), '[]'::jsonb))
        || clsdemo_bt_state(b, r.data->>'Student ID', clsdemo_b_rstatus(r.data)) as j
      from public.clsdemo_batch_roster r
      left join public.clsdemo_students s on s.id = r.data->>'Student ID' and not s.deleted
      where not r.deleted and r.data->>'Batch ID' = bid) q), '[]'::jsonb));
end $$;

-- create (no batchId) or change a batch; a field not sent keeps what is stored
create or replace function public.clsdemo_b_save(d jsonb) returns jsonb
language plpgsql set search_path to 'public' as $$
declare
  bid   text := cls_util_str(d->'batchId');
  ts    text := cls_util_iso();
  cur   jsonb := '{}'::jsonb;
  nm text; crs text; lng text; tid text; dys jsonb; tm text; mins int; sdt text; due int; meet text; ctill text;
  wa text; sm text; grace int; cap int; stt text; nts text; subj jsonb;
  dat jsonb; nid text;
begin
  if bid <> '' then
    select x.data into cur from public.clsdemo_batches x where x.id = bid and not x.deleted;
    if cur is null then return cls_util_err('Batch not found'); end if;
  end if;
  nm    := regexp_replace(case when d ? 'name' then cls_util_s(d->'name') else coalesce(cur->>'Name', '') end, '\s+', ' ', 'g');
  crs   := case when d ? 'course' then cls_util_s(d->'course') else coalesce(cur->>'Course', '') end;
  lng   := case when d ? 'language' then cls_util_s(d->'language') else coalesce(cur->>'Language', '') end;
  tid   := upper(case when d ? 'teacherId' then cls_util_s(d->'teacherId') else coalesce(cur->>'Teacher ID', '') end);
  dys   := clsdemo_b_days(case when d ? 'days' then d->'days' else cur->'Days' end);
  tm    := cls_util_normtime(case when d ? 'time' then d->'time' else cur->'Class Time' end);
  mins  := case when d ? 'minutes' then cls_util_int(d->'minutes') else coalesce(nullif(cls_util_int(cur->'Minutes'), 0), 60) end;
  sdt   := case when d ? 'startDate' then cls_util_date(d->'startDate') else cls_util_date(cur->'Start Date') end;
  if sdt = '' then sdt := cls_util_today(); end if;
  if cls_util_asdate(sdt) is null then return cls_util_err('The start date is not right'); end if;
  due   := case when d ? 'dueDay' then cls_util_int(d->'dueDay') when cur ? 'Due Day' then cls_util_int(cur->'Due Day')
              else least(28, extract(day from cls_util_asdate(sdt))::int) end;
  meet  := case when d ? 'meetLink' then cls_util_s(d->'meetLink') else coalesce(cur->>'Meet Link', '') end;
  ctill := case when d ? 'calTill' then cls_util_date(d->'calTill') else cls_util_date(cur->'Cal Till') end;
  wa    := case when d ? 'whatsapp' then cls_util_s(d->'whatsapp') else coalesce(cur->>'WhatsApp Group Link', '') end;
  sm    := case when d ? 'studyMaterial' then cls_util_s(d->'studyMaterial') else coalesce(cur->>'Study Material', '') end;
  grace := case when d ? 'graceDays' then cls_util_int(d->'graceDays') when cur ? 'Grace Days' then cls_util_int(cur->'Grace Days') else 3 end;
  cap   := case when d ? 'capacity' then cls_util_int(d->'capacity') else greatest(0, cls_util_int(cur->'Capacity')) end;
  stt   := initcap(case when d ? 'status' then cls_util_s(d->'status') else coalesce(nullif(cur->>'Status', ''), 'Active') end);
  nts   := case when d ? 'notes' then cls_util_s(d->'notes') else coalesce(cur->>'Notes', '') end;
  subj  := case when d ? 'subjects' then cls_util_subjects(d->'subjects') else cls_util_list(cur->'Subjects') end;

  if length(nm) < 2 then return cls_util_err('Give the batch a name'); end if;
  if crs = '' then return cls_util_err('Choose the course'); end if;
  if tid <> '' and not exists (select 1 from public.clsdemo_teachers t where t.id = tid and not t.deleted) then
    return cls_util_err('That teacher is not on the list');
  end if;
  if jsonb_array_length(dys) = 0 then return cls_util_err('Choose the class days'); end if;
  if tm = '' then return cls_util_err('Set the class time'); end if;
  if mins < 15 or mins > 240 then return cls_util_err('A class is 15 to 240 minutes'); end if;
  if due < 1 or due > 28 then return cls_util_err('The due day is 1 to 28'); end if;
  if meet <> '' and meet !~* '^https?://\S+$' then return cls_util_err('The Meet link should start with https://'); end if;
  if wa <> '' and wa !~* '^https?://\S+$' then return cls_util_err('The WhatsApp group link should start with https://'); end if;
  if ctill = '' then ctill := to_char(cls_util_asdate(sdt) + 89, 'YYYY-MM-DD'); end if;
  if cls_util_asdate(ctill) is null or ctill < sdt then return cls_util_err('The calendar must end after the start date'); end if;
  if cls_util_asdate(ctill) > cls_util_asdate(cls_util_today()) + 550 then return cls_util_err('The calendar can run at most a year and a half ahead'); end if;
  if grace < 0 or grace > 10 then return cls_util_err('Grace days are 0 to 10'); end if;
  if cap < 0 or cap > 500 then return cls_util_err('Places are 0 (no limit) to 500'); end if;
  if stt not in ('Active', 'Paused', 'Ended') then return cls_util_err('The status is Active, Paused or Ended'); end if;

  dat := jsonb_build_object('Name', nm, 'Course', crs, 'Language', lng, 'Teacher ID', tid, 'Days', dys, 'Class Time', tm, 'Minutes', mins,
    'Start Date', sdt, 'Due Day', due, 'Meet Link', meet, 'Cal Till', ctill, 'WhatsApp Group Link', wa, 'Study Material', sm,
    'Grace Days', grace, 'Capacity', cap, 'Status', stt, 'Notes', nts, 'Subjects', subj::text, 'Model', 2,
    'Last Updated', ts, 'Updated At', ts);

  if bid = '' then
    perform pg_advisory_xact_lock(hashtext('clsdemo_batches'));
    select 'BCH-' || lpad((coalesce(max(cls_util_idnum(id)), 0) + 1)::text, 4, '0') into nid
      from public.clsdemo_batches where id ~ '^BCH-\d+';
    dat := dat || jsonb_build_object('Batch ID', nid, 'Share Token', cls_util_mktoken(), 'Teacher Token', cls_util_mktoken(),
      'Session Start', '', 'Session Days', '', 'Session No', 0, 'Created Date', ts, 'Created By', clsdemo_who(), 'Deleted', false);
    insert into public.clsdemo_batches (id, data, deleted, updated_at, synced_at) values (nid, dat, false, ts, now());
    return jsonb_build_object('result', 'success', 'batchId', nid, 'created', true, 'batch', clsdemo_b_json(dat));
  end if;
  update public.clsdemo_batches set data = data || dat, updated_at = ts, synced_at = now()
   where id = bid and not deleted returning data into dat;
  return jsonb_build_object('result', 'success', 'batchId', bid, 'batch', clsdemo_b_json(dat));
end $$;

-- one access change (first access, renewal or a set date), with its history line
create or replace function public.clsdemo_bt_add(p_bid text, p_sid text, p_from text, p_till text, p_months integer, p_kind text, p_note text)
returns text language plpgsql set search_path to 'public' as $$
declare
  rid text := cls_util_rowid('bac');
  ts  text := cls_util_iso();
  at  text := to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
  nm  text;
begin
  insert into public.clsdemo_batch_access (id, mq_id, data, deleted, updated_at, synced_at) values (rid, p_sid,
    jsonb_build_object('Row ID', rid, 'Batch ID', p_bid, 'Student ID', p_sid, 'Paid Until', p_till, 'From', coalesce(p_from, ''),
      'Months', coalesce(p_months, 0), 'Kind', p_kind, 'Allowed', true, 'Month', '', 'Session No', '',
      'Note', left(coalesce(p_note, ''), 200), 'By', clsdemo_who(), 'At', at,
      'Last Updated', ts, 'Updated At', ts, 'Deleted', false), false, ts, now());
  select coalesce(s.data->>'name', '') into nm from public.clsdemo_students s where s.id = p_sid;
  perform clsdemo_logit('batch', p_bid, case p_kind when 'first' then 'access given' when 'set' then 'access date set' else 'renewed' end,
    jsonb_build_object('studentId', p_sid, 'name', coalesce(nm, ''), 'till', p_till, 'from', coalesce(p_from, ''), 'months', coalesce(p_months, 0)));
  return rid;
end $$;

-- put a student on a batch: an existing student (studentId) or a new one (student{…}, same MQ series)
create or replace function public.clsdemo_b_enrol(d jsonb) returns jsonb
language plpgsql set search_path to 'public' as $$
declare
  bid  text := cls_util_str(d->'batchId');
  sid  text := upper(cls_util_str(d->'studentId'));
  till text := cls_util_date(d->'till');
  td   text := cls_util_today();
  ts   text := cls_util_iso();
  b jsonb; ns jsonb; rid text; rdat jsonb; nm text; n int; cap int; arid text;
begin
  select x.data into b from public.clsdemo_batches x where x.id = bid and not x.deleted;
  if b is null then return cls_util_err('Batch not found'); end if;
  if coalesce(nullif(b->>'Status', ''), 'Active') = 'Ended' then return cls_util_err('This batch has ended'); end if;
  if till <> '' and (cls_util_asdate(till) is null or cls_util_asdate(till) < cls_util_asdate(td) - 1
                     or cls_util_asdate(till) > cls_util_asdate(td) + 400) then
    return cls_util_err('The access date is not right');
  end if;
  if sid = '' then
    if jsonb_typeof(d->'student') is distinct from 'object' then return cls_util_err('Choose a student, or type a new student''s details'); end if;
    ns := clsdemo_new_student(d->'student');
    if ns->>'result' is distinct from 'success' then return ns; end if;
    sid := upper(ns->>'studentId');
  elsif not exists (select 1 from public.clsdemo_students s where s.id = sid and not s.deleted) then
    return cls_util_err('No student with the number ' || sid);
  end if;
  perform pg_advisory_xact_lock(hashtext('clsdemo_batch_roster:' || bid));
  select x.id, x.data into rid, rdat from public.clsdemo_batch_roster x
   where not x.deleted and x.data->>'Batch ID' = bid and upper(x.data->>'Student ID') = sid limit 1;
  if rid is not null and clsdemo_b_rstatus(rdat) <> 'Left' then
    if ns is not null and ns->>'again' = 'true' then
      return jsonb_build_object('result', 'success', 'studentId', sid, 'rowId', rid, 'again', true);
    end if;
    return cls_util_err('This student is already on the batch');
  end if;
  cap := greatest(0, cls_util_int(b->'Capacity'));
  if cap > 0 then
    select count(*) into n from public.clsdemo_batch_roster x
     where not x.deleted and x.data->>'Batch ID' = bid and clsdemo_b_rstatus(x.data) <> 'Left';
    if n >= cap then return cls_util_err('The batch is full (' || cap || ' places). Add places in Details first.'); end if;
  end if;
  select coalesce(s.data->>'name', '') into nm from public.clsdemo_students s where s.id = sid;
  if rid is not null then
    update public.clsdemo_batch_roster set data = data || jsonb_build_object('Status', 'Active', 'Active', true, 'Joined', td,
        'Left On', '', 'Student Name', nm, 'Last Updated', ts, 'Updated At', ts), updated_at = ts, synced_at = now()
     where id = rid;
  else
    rid := cls_util_rowid('brs');
    insert into public.clsdemo_batch_roster (id, mq_id, data, deleted, updated_at, synced_at) values (rid, sid,
      jsonb_build_object('Row ID', rid, 'Batch ID', bid, 'Student ID', sid, 'Student Name', nm, 'mqId', sid,
        'Status', 'Active', 'Active', true, 'Joined', td, 'Left On', '',
        'Created Date', ts, 'Last Updated', ts, 'Updated At', ts, 'Deleted', false), false, ts, now());
  end if;
  if till <> '' then
    arid := clsdemo_bt_add(bid, sid, cls_util_date(d->'from'), till, greatest(0, least(12, cls_util_int(d->'months'))), 'first', cls_util_s(d->'note'));
  end if;
  return jsonb_build_object('result', 'success', 'studentId', sid, 'rowId', rid, 'accessRow', arid,
                            'newStudent', ns is not null, 'name', nm);
end $$;

-- renew the students sent (only those): each item {studentId, till, from, months, expect}
-- "expect" is the access till the page showed; if it has changed since, that student is skipped
create or replace function public.clsdemo_b_renew(d jsonb) returns jsonb
language plpgsql set search_path to 'public' as $$
declare
  bid text := cls_util_str(d->'batchId');
  td  date := cls_util_asdate(cls_util_today());
  b jsonb; it jsonb; sid text; till text; frm text; mon int; cur text; st text; rid text;
  done jsonb := '[]'::jsonb; skipped jsonb := '[]'::jsonb;
begin
  select x.data into b from public.clsdemo_batches x where x.id = bid and not x.deleted;
  if b is null then return cls_util_err('Batch not found'); end if;
  if jsonb_typeof(d->'items') is distinct from 'array' or jsonb_array_length(d->'items') = 0 then return cls_util_err('Choose who to renew'); end if;
  if jsonb_array_length(d->'items') > 200 then return cls_util_err('Renew at most 200 at a time'); end if;
  perform pg_advisory_xact_lock(hashtext('clsdemo_batch_access:' || bid));
  for it in select * from jsonb_array_elements(d->'items') loop
    sid  := upper(cls_util_str(it->'studentId'));
    till := cls_util_date(it->'till');
    frm  := cls_util_date(it->'from');
    mon  := greatest(0, least(12, cls_util_int(it->'months')));
    st   := null;
    select clsdemo_b_rstatus(r.data) into st from public.clsdemo_batch_roster r
     where not r.deleted and r.data->>'Batch ID' = bid and upper(r.data->>'Student ID') = sid limit 1;
    if st is null or st = 'Left' then skipped := skipped || jsonb_build_object('studentId', sid, 'why', 'not on the batch'); continue; end if;
    if cls_util_asdate(till) is null or cls_util_asdate(till) < td - 120 or cls_util_asdate(till) > td + 400
       or (frm <> '' and (cls_util_asdate(frm) is null or frm > till)) then
      skipped := skipped || jsonb_build_object('studentId', sid, 'why', 'date'); continue;
    end if;
    cur := clsdemo_bt_till(bid, sid);
    if it ? 'expect' and cls_util_str(it->'expect') <> cur then
      skipped := skipped || jsonb_build_object('studentId', sid, 'why', 'changed', 'till', cur); continue;
    end if;
    rid := clsdemo_bt_add(bid, sid, frm, till, mon, case when mon > 0 then 'renew' else 'set' end, cls_util_s(d->'note'));
    done := done || jsonb_build_object('studentId', sid, 'rowId', rid, 'till', till, 'prev', cur);
  end loop;
  return jsonb_build_object('result', 'success', 'done', done, 'skipped', skipped);
end $$;

-- undo access changes: only a student's newest change can be undone
create or replace function public.clsdemo_b_undo(d jsonb) returns jsonb
language plpgsql set search_path to 'public' as $$
declare
  bid text := cls_util_str(d->'batchId');
  ts  text := cls_util_iso();
  x text; adat jsonb; sid text; nm text;
  done jsonb := '[]'::jsonb; skipped jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(d->'rowIds') is distinct from 'array' then return cls_util_err('Nothing to undo'); end if;
  perform pg_advisory_xact_lock(hashtext('clsdemo_batch_access:' || bid));
  for x in select jsonb_array_elements_text(d->'rowIds') loop
    adat := null;
    select a.data into adat from public.clsdemo_batch_access a where a.id = x and not a.deleted and a.data->>'Batch ID' = bid;
    if adat is null then skipped := skipped || jsonb_build_object('rowId', x, 'why', 'gone'); continue; end if;
    sid := adat->>'Student ID';
    if clsdemo_bt_last(bid, sid) is distinct from x then
      skipped := skipped || jsonb_build_object('rowId', x, 'studentId', sid, 'why', 'newer'); continue;
    end if;
    update public.clsdemo_batch_access set deleted = true,
           data = data || jsonb_build_object('Deleted', true, 'Undone By', clsdemo_who(), 'Undone At', ts), updated_at = ts, synced_at = now()
     where id = x;
    select coalesce(s.data->>'name', '') into nm from public.clsdemo_students s where s.id = sid;
    perform clsdemo_logit('batch', bid, 'renewal undone',
      jsonb_build_object('studentId', sid, 'name', coalesce(nm, ''), 'was', cls_util_date(adat->'Paid Until'), 'till', clsdemo_bt_till(bid, sid)));
    done := done || jsonb_build_object('rowId', x, 'studentId', sid, 'till', clsdemo_bt_till(bid, sid));
  end loop;
  return jsonb_build_object('result', 'success', 'done', done, 'skipped', skipped);
end $$;

-- a student on the batch: Active, Paused (keeps the place, no class) or Left
create or replace function public.clsdemo_b_status(d jsonb) returns jsonb
language plpgsql set search_path to 'public' as $$
declare
  bid text := cls_util_str(d->'batchId');
  sid text := upper(cls_util_str(d->'studentId'));
  st  text := initcap(cls_util_s(d->'status'));
  ts  text := cls_util_iso();
  rid text; rdat jsonb; was text; cap int; n int;
begin
  if st not in ('Active', 'Paused', 'Left') then return cls_util_err('The status is Active, Paused or Left'); end if;
  select x.id, x.data into rid, rdat from public.clsdemo_batch_roster x
   where not x.deleted and x.data->>'Batch ID' = bid and upper(x.data->>'Student ID') = sid limit 1;
  if rid is null then return cls_util_err('This student is not on the batch'); end if;
  was := clsdemo_b_rstatus(rdat);
  if was = st then return jsonb_build_object('result', 'success', 'same', true); end if;
  if was = 'Left' then
    select greatest(0, cls_util_int(x.data->'Capacity')) into cap from public.clsdemo_batches x where x.id = bid;
    if coalesce(cap, 0) > 0 then
      select count(*) into n from public.clsdemo_batch_roster x
       where not x.deleted and x.data->>'Batch ID' = bid and clsdemo_b_rstatus(x.data) <> 'Left';
      if n >= cap then return cls_util_err('The batch is full (' || cap || ' places). Add places in Details first.'); end if;
    end if;
  end if;
  update public.clsdemo_batch_roster set data = data || jsonb_build_object('Status', st, 'Active', st = 'Active',
      'Left On', case when st = 'Left' then cls_util_today() else '' end,
      'Joined', case when was = 'Left' then cls_util_today() else coalesce(rdat->>'Joined', '') end,
      'Last Updated', ts, 'Updated At', ts), updated_at = ts, synced_at = now()
   where id = rid;
  if st = 'Left' then
    update public.clsdemo_batch_sessions set deleted = true where batch_id = bid and student_id = sid and not deleted;
  end if;
  return jsonb_build_object('result', 'success');
end $$;

-- find students to put on a batch (name, number or WhatsApp digits)
create or replace function public.clsdemo_b_find(d jsonb) returns jsonb
language plpgsql stable set search_path to 'public' as $$
declare
  q   text := lower(cls_util_s(d->'q'));
  dg  text := clsdemo_t_digits(cls_util_s(d->'q'));
  bid text := cls_util_str(d->'batchId');
begin
  if length(q) < 2 then return jsonb_build_object('result', 'success', 'rows', '[]'::jsonb); end if;
  return jsonb_build_object('result', 'success', 'rows', coalesce((select jsonb_agg(z.j order by z.o, z.nm) from (
    select coalesce(s.data->>'name', '') as nm,
           case when lower(s.id) = q then 0 when lower(coalesce(s.data->>'name', '')) like q || '%' then 1 else 2 end as o,
           jsonb_build_object('id', s.id, 'name', coalesce(s.data->>'name', ''),
             'whatsapp', coalesce(nullif(s.data->>'whatsapp', ''), s.data->>'phone', ''), 'cc', coalesce(nullif(s.data->>'whatsappCC', ''), '91'),
             'dob', coalesce(s.data->>'dob', ''), 'status', coalesce(nullif(s.data->>'status', ''), 'Active'),
             'onBatch', exists (select 1 from public.clsdemo_batch_roster r where not r.deleted and r.data->>'Batch ID' = bid
                                   and upper(r.data->>'Student ID') = s.id and clsdemo_b_rstatus(r.data) <> 'Left'),
             'batches', coalesce((select jsonb_agg(coalesce(bb.data->>'Name', bb.id)) from public.clsdemo_batch_roster r
                                   join public.clsdemo_batches bb on bb.id = r.data->>'Batch ID' and not bb.deleted
                                  where not r.deleted and upper(r.data->>'Student ID') = s.id and clsdemo_b_rstatus(r.data) <> 'Left'), '[]'::jsonb),
             'classes', (select count(*) from public.clsdemo_plans p where not p.deleted and upper(p.data->>'studentId') = s.id
                            and coalesce(nullif(p.data->>'status', ''), 'Active') = 'Active')) as j
      from public.clsdemo_students s
     where not s.deleted
       and (lower(s.id) like q || '%' or lower(coalesce(s.data->>'name', '')) like '%' || q || '%'
            or (length(dg) >= 4 and clsdemo_t_digits(coalesce(nullif(s.data->>'whatsapp', ''), s.data->>'phone', '')) like '%' || dg || '%'))
     order by 2, 1 limit 20) z), '[]'::jsonb));
end $$;

-- the admin entry point: every action as before, and the batch actions
CREATE OR REPLACE FUNCTION public.clsdemo_admin(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare a text := lower(coalesce(p->>'action', ''));
begin
  if not cls_util_is_admin('clsdemo_') then
    return cls_util_err('Not signed in as an admin');
  end if;
  case a
    when 'listclasses'         then return clsdemo_a_listclasses(p);
    when 'getclassadmin'       then return clsdemo_a_getclassadmin(p);
    when 'listnotices'         then return clsdemo_a_listnotices(p);
    when 'listbatches'         then return clsdemo_a_listbatches(p);
    when 'getbatchadmin'       then return clsdemo_a_getbatchadmin(p);
    when 'getfeestatus'        then return clsdemo_a_getfeestatus(p);
    when 'listcourses'         then return clsdemo_list_courses();
    when 'createclass'         then return clsdemo_a_createclass(p);
    when 'updateclass'         then return clsdemo_a_updateclass(p);
    when 'deleteclass'         then return clsdemo_a_deleteclass(p);
    when 'resettoken'          then return clsdemo_a_resettoken(p);
    when 'setclasstime'        then return clsdemo_a_setclasstime(p);
    when 'setclasstimes'       then return clsdemo_a_setclasstimes(p);
    when 'savecourse'          then return clsdemo_a_savecourse(p);
    when 'deactivatecourse'    then return clsdemo_a_deactivatecourse(p);
    when 'savenotice'          then return clsdemo_a_savenotice(p);
    when 'togglenotice'        then return clsdemo_a_togglenotice(p);
    when 'deletenotice'        then return clsdemo_a_deletenotice(p);
    when 'createcalendar'      then return clsdemo_a_createcalendar(p);
    when 'updatecalendar'      then return clsdemo_a_updatecalendar(p);
    when 'deletecalendar'      then return clsdemo_a_deletecalendar(p);
    when 'togglecalendar'      then return clsdemo_a_togglecalendar(p);
    when 'movecalendar'        then return clsdemo_a_movecalendar(p);
    when 'savebatch'           then return clsdemo_a_savebatch(p);
    when 'deletebatch'         then return clsdemo_a_deletebatch(p);
    when 'resetbatchtoken'     then return clsdemo_a_resetbatchtoken(p);
    when 'resetteachertoken'   then return clsdemo_a_resetteachertoken(p);
    when 'setbatchtime'        then return clsdemo_a_setbatchtime(p);
    when 'setbatchsession'     then return clsdemo_a_setbatchsession(p);
    when 'saverosterstudent'   then return clsdemo_a_saverosterstudent(p);
    when 'removerosterstudent' then return clsdemo_a_removerosterstudent(p);
    when 'setaccess'           then return clsdemo_a_setaccess(p);
    when 'resetdevices'        then return clsdemo_a_resetdevices(p);
    when 'batch_list'          then return clsdemo_b_list(p);
    when 'batch_get'           then return clsdemo_b_get(p);
    when 'batch_save'          then return clsdemo_b_save(p);
    when 'batch_enrol'         then return clsdemo_b_enrol(p);
    when 'batch_renew'         then return clsdemo_b_renew(p);
    when 'batch_undo'          then return clsdemo_b_undo(p);
    when 'batch_status'        then return clsdemo_b_status(p);
    when 'batch_find'          then return clsdemo_b_find(p);
    else return cls_util_err('Unknown action: ' || a);
  end case;
exception when others then
  return cls_util_err('Save failed: ' || sqlerrm);
end $function$;

-- ---------------------------------------------------------------------
-- 3 · ACCESS RULE + STUDENT SIGN-IN (WhatsApp number + date of birth)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.clsdemo_access_state(b jsonb, p_sid text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
      declare
        bid    text    := b->>'Batch ID';
        mon    text    := cls_util_month();
        st     text    := cls_util_date(b->'Session Start');
        dys    integer := cls_util_int(b->'Session Days');
        num    integer := cls_util_int(b->'Session No');
        grace  integer := greatest(0, cls_util_int(b->'Grace Days'));
        ses    jsonb;
        ends   text;
        lft    integer;
        paid   boolean;
        untl   text;
      begin
        -- THE BATCH SESSION DECIDES (older batches)
        if st <> '' and dys >= 1 and num >= 1 then
          ends := cls_util_session_end(st, dys);
          ses  := jsonb_build_object('no', num, 'start', st, 'days', dys, 'end', ends);
          lft  := cls_util_days_until(ends);
          select cls_util_true(a.data->'Allowed') into paid
            from public.clsdemo_batch_access a
           where not a.deleted
             and a.data->>'Batch ID' = bid
             and a.data->>'Student ID' = p_sid
             and cls_util_int(a.data->'Session No') = num
           order by a.updated_at desc nulls last
           limit 1;
          paid := coalesce(paid, false);

          if paid and lft is not null and lft >= 0 then
            return jsonb_build_object('ok', true, 'grace', false, 'month', mon, 'session', ses,
                                      'until', ends, 'daysLeft', lft, 'start', st);
          end if;
          if paid and grace > 0 and lft is not null and lft >= -grace then
            return jsonb_build_object('ok', true, 'grace', true, 'month', mon, 'session', ses,
                                      'until', ends, 'daysLeft', lft, 'graceDays', grace, 'start', st);
          end if;
          return jsonb_build_object('ok', false, 'grace', false, 'month', mon, 'session', ses,
                                    'until', ends, 'daysLeft', lft, 'paid', paid, 'start', st);
        end if;

        -- the student's access till (the latest change wins) …
        untl := clsdemo_bt_till(bid, p_sid);
        if untl <> '' then
          lft := cls_util_days_until(untl);
          if lft is not null and lft >= 0 then
            return jsonb_build_object('ok', true, 'grace', false, 'month', mon, 'until', untl, 'daysLeft', lft);
          end if;
          if grace > 0 and lft is not null and lft >= -grace then
            return jsonb_build_object('ok', true, 'grace', true, 'month', mon, 'until', untl,
                                      'daysLeft', lft, 'graceDays', grace);
          end if;
          return jsonb_build_object('ok', false, 'grace', false, 'month', mon, 'until', untl, 'daysLeft', lft);
        end if;

        -- a batch made in the new form has no monthly tick: no access date yet, no access
        if cls_util_int(b->'Model') >= 2 then
          return jsonb_build_object('ok', false, 'grace', false, 'month', mon, 'until', '', 'daysLeft', null);
        end if;

        -- … then the legacy monthly tick
        select cls_util_true(a.data->'Allowed') into paid
          from public.clsdemo_batch_access a
         where not a.deleted and a.data->>'Batch ID' = bid and a.data->>'Student ID' = p_sid
           and left(coalesce(a.data->>'Month', ''), 7) = mon
         order by a.updated_at desc nulls last limit 1;
        if coalesce(paid, false) then
          return jsonb_build_object('ok', true, 'grace', false, 'month', mon);
        end if;
        if grace > 0 and cls_util_dom() <= grace then
          paid := null;
          select cls_util_true(a.data->'Allowed') into paid
            from public.clsdemo_batch_access a
           where not a.deleted and a.data->>'Batch ID' = bid and a.data->>'Student ID' = p_sid
             and left(coalesce(a.data->>'Month', ''), 7) = cls_util_prev_month()
           order by a.updated_at desc nulls last limit 1;
          if coalesce(paid, false) then
            return jsonb_build_object('ok', true, 'grace', true, 'month', mon, 'graceDays', grace);
          end if;
        end if;
        return jsonb_build_object('ok', false, 'grace', false, 'month', mon);
      end
      $function$;

create or replace function public.clsdemo_batch_signin(p_token text default '', p_phone text default '', p_dob text default '', p_device text default '')
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  max_tries constant integer  := 5;
  lock_for  constant interval := interval '30 minutes';
  max_dev   constant integer  := 2;
  idle_for  constant interval := interval '7 days';
  tok   text := cls_util_trim(p_token);
  dg    text := clsdemo_t_digits(p_phone);
  dob   text := cls_util_dob(p_dob);
  dev   text := left(cls_util_trim(p_device), 80);
  b jsonb; bid text; bs text; k text; fails integer; rd jsonb; sid text; st jsonb; sess text; live integer;
begin
  if tok = '' then return jsonb_build_object('result', 'error', 'error', 'invalid_link'); end if;
  if length(dg) < 9 or dob = '' then return jsonb_build_object('result', 'error', 'error', 'missing_details'); end if;
  if dev = '' then return jsonb_build_object('result', 'error', 'error', 'missing_device'); end if;
  select data into b from public.clsdemo_batches where not deleted and data->>'Share Token' = tok limit 1;
  if b is null then return jsonb_build_object('result', 'error', 'error', 'invalid_link'); end if;
  bs := coalesce(nullif(b->>'Status', ''), 'Active');
  if bs = 'Ended' then return jsonb_build_object('result', 'error', 'error', 'batch_ended'); end if;
  if bs <> 'Active' then return jsonb_build_object('result', 'error', 'error', 'batch_paused'); end if;
  bid := b->>'Batch ID';
  k := 'tel:' || right(dg, 10);
  select n into fails from public.clsdemo_login_fails where batch_id = bid and email = k and last_at > now() - lock_for;
  if coalesce(fails, 0) >= max_tries then return jsonb_build_object('result', 'error', 'error', 'locked_out', 'minutes', 30); end if;

  select x.data into rd
    from public.clsdemo_batch_roster x
    join public.clsdemo_students s on s.id = x.data->>'Student ID' and not s.deleted
   where not x.deleted and x.data->>'Batch ID' = bid and clsdemo_b_rstatus(x.data) <> 'Left'
     and clsdemo_s_samephone(dg, coalesce(nullif(s.data->>'whatsapp', ''), s.data->>'phone', ''))
     and cls_util_dob(s.data->>'dob') = dob
   order by (clsdemo_b_rstatus(x.data) = 'Active') desc
   limit 1;
  if rd is null then
    insert into public.clsdemo_login_fails as f (batch_id, email, n, last_at) values (bid, k, 1, now())
    on conflict (batch_id, email) do update
      set n = case when f.last_at > now() - lock_for then f.n + 1 else 1 end, last_at = now()
    returning n into fails;
    return jsonb_build_object('result', 'error', 'error', 'no_match', 'attemptsLeft', greatest(0, max_tries - fails));
  end if;
  delete from public.clsdemo_login_fails where batch_id = bid and email = k;
  if clsdemo_b_rstatus(rd) = 'Paused' then
    return jsonb_build_object('result', 'error', 'error', 'paused', 'batchName', b->'Name');
  end if;
  sid := rd->>'Student ID';
  st := clsdemo_access_state(b, sid);
  if not (st->>'ok')::boolean then
    return jsonb_build_object('result', 'error', 'error', case when coalesce(st->>'until', '') = '' then 'no_access' else 'access_ended' end,
                              'until', coalesce(st->>'until', ''), 'batchName', b->'Name');
  end if;

  -- two phones or browsers per student; one idle for a week makes room
  perform pg_advisory_xact_lock(hashtext('clsdemo_batch_sessions' || bid || '|' || sid));
  select session_token into sess from public.clsdemo_batch_sessions
   where batch_id = bid and student_id = sid and not deleted and device_id = dev limit 1;
  if sess is not null then
    update public.clsdemo_batch_sessions set last_seen = now() where session_token = sess;
  else
    update public.clsdemo_batch_sessions set deleted = true
     where batch_id = bid and student_id = sid and not deleted and last_seen < now() - idle_for;
    select count(*) into live from public.clsdemo_batch_sessions where batch_id = bid and student_id = sid and not deleted;
    if live >= max_dev then return jsonb_build_object('result', 'error', 'error', 'too_many_devices', 'max', max_dev); end if;
    sess := cls_util_token();
    insert into public.clsdemo_batch_sessions (session_token, batch_id, student_id, device_id, month) values (sess, bid, sid, dev, 'v2');
  end if;
  return jsonb_build_object('result', 'success', 'session', sess, 'data', clsdemo_public_batch(b, rd, st));
end $$;

-- ---------------------------------------------------------------------
-- 4 · THE STUDENT / TEACHER BATCH PAGE
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.clsdemo_public_batch(b jsonb, s jsonb, st jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'mode',          'batch',
    'batchName',     cls_util_or(b->'Name', '""'),
    'shareToken',    cls_util_or(b->'Share Token', '""'),
    'studentName',   coalesce(to_jsonb(nullif((select x.data->>'name' from public.clsdemo_students x where x.id = s->>'Student ID' and not x.deleted), '')),
                              cls_util_or(s->'Student Name', '""')),
    'studentId',     cls_util_or(s->'Student ID', '""'),
    'course',        cls_util_or(b->'Course', '""'),
    'language',      coalesce(b->'Language', '""'),
    'subjects',      cls_util_list(b->'Subjects'),
    'whatsapp',      cls_util_or(b->'WhatsApp Group Link', '""'),
    'status',        cls_util_or(b->'Status', '"Active"'),
    'studyMaterial', cls_util_or(b->'Study Material', '""'),
    'classTime',     coalesce(b->'Class Time', '""'),
    'minutes',       coalesce(nullif(cls_util_int(b->'Minutes'), 0), 60),
    'days',          clsdemo_b_days(b->'Days'),
    'month',         st->'month',
    'grace',         coalesce(st->'grace', 'false'),
    'graceDays',     coalesce(st->'graceDays', '0'),
    'paidUntil',     cls_util_or(st->'until', '""'),
    'sessionStart',  cls_util_or(st->'start', '""'),
    'sessionNo',     coalesce(st->'session'->'no', '0'),
    'sessionDays',   coalesce(st->'session'->'days', '0'),
    'daysLeft',      coalesce(st->'daysLeft', 'null'),
    'notices',       clsdemo_notices_for(s->>'Student ID', b->>'Course'),
    'calendars',     case when cls_util_int(b->'Model') >= 2 then clsdemo_b_cals(b) else clsdemo_calendars_for(b->>'Batch ID') end)
$function$;

CREATE OR REPLACE FUNCTION public.clsdemo_get_batch(p_token text DEFAULT ''::text, p_session text DEFAULT ''::text, p_teacher text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  tok  text := cls_util_trim(p_token);
  sess text := cls_util_trim(p_session);
  ttok text := cls_util_trim(p_teacher);
  b    jsonb;
  r    public.clsdemo_batch_sessions%ROWTYPE;
  s    jsonb;
  st   jsonb;
  nm   jsonb;
  bs   text;
begin
  -- THE TEACHER DOOR: no sign-in, no access check, no roster
  if ttok <> '' then
    select data into b from public.clsdemo_batches
     where not deleted and coalesce(data->>'Teacher Token', '') = ttok limit 1;
    if b is null then return jsonb_build_object('result', 'error', 'error', 'invalid_link'); end if;
    bs := coalesce(nullif(b->>'Status', ''), 'Active');
    if bs = 'Ended' then return jsonb_build_object('result', 'error', 'error', 'batch_ended'); end if;
    if bs <> 'Active' then return jsonb_build_object('result', 'error', 'error', 'batch_paused'); end if;
    return jsonb_build_object('result', 'success', 'data', jsonb_build_object(
      'mode',          'teacher',
      'batchName',     cls_util_or(b->'Name', '""'),
      'shareToken',    cls_util_or(b->'Share Token', '""'),
      'studentName',   cls_util_or(b->'Name', '""'),
      'studentId',     cls_util_or(b->'Batch ID', '""'),
      'course',        cls_util_or(b->'Course', '""'),
      'subjects',      cls_util_list(b->'Subjects'),
      'whatsapp',      cls_util_or(b->'WhatsApp Group Link', '""'),
      'status',        cls_util_or(b->'Status', '"Active"'),
      'studyMaterial', cls_util_or(b->'Study Material', '""'),
      'classTime',     coalesce(b->'Class Time', '""'),
      'minutes',       coalesce(nullif(cls_util_int(b->'Minutes'), 0), 60),
      'days',          clsdemo_b_days(b->'Days'),
      'teacher',       true,
      'notices',       clsdemo_notices_for('', b->>'Course'),
      'calendars',     case when cls_util_int(b->'Model') >= 2 then clsdemo_b_cals(b) else clsdemo_calendars_for(b->>'Batch ID') end));
  end if;

  select data into b from public.clsdemo_batches
   where not deleted and data->>'Share Token' = tok limit 1;
  if b is null then return jsonb_build_object('result', 'error', 'error', 'invalid_link'); end if;
  bs := coalesce(nullif(b->>'Status', ''), 'Active');
  if bs = 'Ended' then return jsonb_build_object('result', 'error', 'error', 'batch_ended'); end if;
  if bs <> 'Active' then return jsonb_build_object('result', 'error', 'error', 'batch_paused'); end if;
  nm := cls_util_or(b->'Name', '""');

  if sess = '' then
    return jsonb_build_object('result', 'needs_login', 'batchName', nm);
  end if;

  select * into r from public.clsdemo_batch_sessions where session_token = sess and not deleted;
  if not found or r.batch_id <> (b->>'Batch ID') then
    return jsonb_build_object('result', 'needs_login', 'batchName', nm);
  end if;

  -- a session older than 60 days is dropped
  if cls_util_days_until(to_char((r.created_at at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD')) < -60 then
    update public.clsdemo_batch_sessions set deleted = true where session_token = sess;
    return jsonb_build_object('result', 'needs_login', 'batchName', nm, 'reason', 'session_old');
  end if;

  select data into s from public.clsdemo_batch_roster
   where not deleted and data->>'Batch ID' = r.batch_id and data->>'Student ID' = r.student_id
   limit 1;
  if s is null or clsdemo_b_rstatus(s) = 'Left' then
    update public.clsdemo_batch_sessions set deleted = true where session_token = sess;
    return jsonb_build_object('result', 'needs_login', 'batchName', nm);
  end if;
  if clsdemo_b_rstatus(s) = 'Paused' then
    return jsonb_build_object('result', 'error', 'error', 'paused', 'batchName', nm);
  end if;

  st := clsdemo_access_state(b, s->>'Student ID');
  if not (st->>'ok')::boolean then
    if cls_util_int(b->'Model') >= 2 then
      -- the sign-in stays: once the academy renews, the same link opens again
      return jsonb_build_object('result', 'error', 'error', case when coalesce(st->>'until', '') = '' then 'no_access' else 'access_ended' end,
                                'until', coalesce(st->>'until', ''), 'batchName', nm);
    end if;
    return jsonb_build_object('result', 'error', 'error', 'not_paid', 'month', st->'month');
  end if;

  update public.clsdemo_batch_sessions set last_seen = now() where session_token = sess;
  return jsonb_build_object('result', 'success', 'data', clsdemo_public_batch(b, s, st));
end $function$;

-- ---------------------------------------------------------------------
-- 5 · HISTORY
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_btrack() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  keys text[] := array['Name','Course','Language','Days','Class Time','Minutes','Start Date','Due Day','Cal Till','Capacity',
                       'Grace Days','Meet Link','WhatsApp Group Link','Study Material','Subjects'];
  ch jsonb := '{}'::jsonb; k text; o jsonb; n jsonb; lbl jsonb; ot text; nt text; os text; ns text;
begin
  lbl := jsonb_build_object('name', coalesce(new.data->>'Name', ''));
  if tg_op = 'INSERT' then
    perform clsdemo_logit('batch', new.id, 'added', lbl || jsonb_build_object('teacherId', coalesce(new.data->>'Teacher ID', ''),
                                                                              'course', coalesce(new.data->>'Course', '')));
    return null;
  end if;
  if new.deleted and not coalesce(old.deleted, false) then perform clsdemo_logit('batch', new.id, 'removed', lbl); return null; end if;
  if new.deleted then return null; end if;
  ot := coalesce(old.data->>'Teacher ID', ''); nt := coalesce(new.data->>'Teacher ID', '');
  if ot <> nt then
    perform clsdemo_logit('batch', new.id, case when ot = '' then 'teacher added' when nt = '' then 'teacher removed' else 'teacher changed' end,
      lbl || jsonb_build_object('from', ot, 'to', nt, 'teacherId', nt, 'on', cls_util_today()));
  end if;
  os := coalesce(nullif(old.data->>'Status', ''), 'Active'); ns := coalesce(nullif(new.data->>'Status', ''), 'Active');
  if os <> ns then perform clsdemo_logit('batch', new.id, 'status', lbl || jsonb_build_object('from', os, 'to', ns)); end if;
  foreach k in array keys loop
    if k = 'Days' then o := clsdemo_b_days(old.data->k); n := clsdemo_b_days(new.data->k);
    else o := coalesce(old.data->k, '""'::jsonb); n := coalesce(new.data->k, '""'::jsonb); end if;
    if (o #>> '{}') is distinct from (n #>> '{}') then
      ch := ch || jsonb_build_object(k, case when k in ('Meet Link', 'WhatsApp Group Link', 'Study Material') then jsonb_build_object('changed', true)
                                             else jsonb_build_object('from', o, 'to', n) end);
    end if;
  end loop;
  if ch <> '{}'::jsonb then perform clsdemo_logit('batch', new.id, 'changed', lbl || jsonb_build_object('changes', ch)); end if;
  return null;
end $$;
drop trigger if exists clsdemo_batches_track on public.clsdemo_batches;
create trigger clsdemo_batches_track after insert or update on public.clsdemo_batches
  for each row execute function public.clsdemo_btrack();

create or replace function public.clsdemo_rtrack() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare os text; ns text; lbl jsonb;
begin
  lbl := jsonb_build_object('studentId', coalesce(new.data->>'Student ID', ''), 'name', coalesce(new.data->>'Student Name', ''));
  if tg_op = 'INSERT' then
    if not new.deleted then perform clsdemo_logit('batch', new.data->>'Batch ID', 'joined', lbl); end if;
    return null;
  end if;
  if new.deleted and not coalesce(old.deleted, false) then
    perform clsdemo_logit('batch', new.data->>'Batch ID', 'removed from batch', lbl); return null;
  end if;
  if new.deleted then return null; end if;
  os := clsdemo_b_rstatus(old.data); ns := clsdemo_b_rstatus(new.data);
  if os <> ns then
    perform clsdemo_logit('batch', new.data->>'Batch ID',
      case when ns = 'Left' then 'left' when ns = 'Paused' then 'paused' when os = 'Left' then 'joined again' else 'active again' end,
      lbl || jsonb_build_object('from', os, 'to', ns));
  end if;
  return null;
end $$;
drop trigger if exists clsdemo_roster_track on public.clsdemo_batch_roster;
create trigger clsdemo_roster_track after insert or update on public.clsdemo_batch_roster
  for each row execute function public.clsdemo_rtrack();

-- the class (individual) history as before, and now its schedule changes too
CREATE OR REPLACE FUNCTION public.clsdemo_track()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  k     text := case tg_table_name when 'clsdemo_students' then 'student' when 'clsdemo_teachers' then 'teacher' else 'class' end;
  td    text := public.clsdemo_ist_today();
  at    text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  os    text;
  ns    text;
  dday  text;
  ot    text;
  nt    text;
  frm   text;
  sl    jsonb;
  tl    jsonb;
  lbl   jsonb;
  ch    jsonb;
  key   text;
begin
  if tg_op = 'INSERT' then
    perform public.clsdemo_logit(k, new.id, 'added', jsonb_build_object('name', coalesce(new.data->>'name', ''),
      'studentId', coalesce(new.data->>'studentId', ''), 'teacherId', coalesce(new.data->>'teacherId', ''), 'course', coalesce(new.data->>'course', '')));
    return new;
  end if;
  lbl := jsonb_build_object('name', coalesce(new.data->>'name', ''), 'studentId', coalesce(new.data->>'studentId', ''), 'course', coalesce(new.data->>'course', ''));
  if new.deleted and not old.deleted then
    perform public.clsdemo_logit(k, new.id, 'removed', lbl);
    return new;
  end if;
  os := coalesce(nullif(old.data->>'status', ''), 'Active');
  ns := coalesce(nullif(new.data->>'status', ''), 'Active');
  sl := coalesce(case when jsonb_typeof(new.data->'statusLog') = 'array' then new.data->'statusLog' end, '[]'::jsonb);
  if os = 'Active' and ns <> 'Active' then
    dday := coalesce(nullif(case when k = 'class' then new.data->>'endDate' end, ''), nullif(new.data->>'inactiveAt', ''), td);
    if dday !~ '^\d{4}-\d{2}-\d{2}$' then dday := td; end if;
    new.data := new.data || jsonb_build_object('inactiveAt', dday,
      'statusLog', sl || jsonb_build_array(jsonb_build_object('status', ns, 'on', dday, 'at', at, 'by', public.clsdemo_who(),
        'reason', coalesce(nullif(new.data->>'stopReason', ''), new.data->>'inactiveReason', ''))));
    perform public.clsdemo_logit(k, new.id, 'inactive', lbl || jsonb_build_object('on', dday, 'status', ns,
      'reason', coalesce(nullif(new.data->>'stopReason', ''), new.data->>'inactiveReason', '')));
  elsif os <> 'Active' and ns = 'Active' then
    new.data := (new.data - 'inactiveAt' - 'inactiveReason') || jsonb_build_object('activeAgainAt', td,
      'statusLog', sl || jsonb_build_array(jsonb_build_object('status', 'Active', 'on', td, 'at', at, 'by', public.clsdemo_who())));
    perform public.clsdemo_logit(k, new.id, 'active again', lbl || jsonb_build_object('on', td));
  end if;
  if k = 'class' then
    ot := coalesce(old.data->>'teacherId', '');
    nt := coalesce(new.data->>'teacherId', '');
    if ot <> nt then
      -- the day it changed: the one sent with it, or today
      frm := coalesce(new.data->>'teacherChangedFrom', '');
      if frm !~ '^\d{4}-\d{2}-\d{2}$' or frm = coalesce(old.data->>'teacherChangedFrom', '') then frm := td; end if;
      if ot = '' then
        new.data := new.data || jsonb_build_object('teacherSetAt', frm);
        perform public.clsdemo_logit(k, new.id, 'teacher added', lbl || jsonb_build_object('teacherId', nt, 'on', frm));
      else
        tl := coalesce(case when jsonb_typeof(new.data->'teacherLog') = 'array' then new.data->'teacherLog' end, '[]'::jsonb);
        -- the attendance page writes the earlier teacher itself; anything else gets it here
        if not exists (select 1 from jsonb_array_elements(tl) x where x->>'teacherId' = ot and coalesce(x->>'until', '') >= to_char((frm::date - 1), 'YYYY-MM-DD')) then
          tl := tl || jsonb_build_array(jsonb_build_object('teacherId', ot, 'until', to_char((frm::date - 1), 'YYYY-MM-DD')));
        end if;
        new.data := new.data || jsonb_build_object('teacherLog', tl, 'teacherChangedFrom', frm);
        perform public.clsdemo_logit(k, new.id, 'teacher changed', lbl || jsonb_build_object('from', ot, 'to', nt, 'on', frm));
      end if;
    end if;
    -- class days, time, length, course, language
    ch := '{}'::jsonb;
    if (public.clsdemo_b_days(old.data->'days') #>> '{}') is distinct from (public.clsdemo_b_days(new.data->'days') #>> '{}') then
      ch := ch || jsonb_build_object('days', jsonb_build_object('from', public.clsdemo_b_days(old.data->'days'), 'to', public.clsdemo_b_days(new.data->'days')));
    end if;
    foreach key in array array['time', 'duration', 'course', 'language'] loop
      if coalesce(old.data->>key, '') <> coalesce(new.data->>key, '') then
        ch := ch || jsonb_build_object(key, jsonb_build_object('from', coalesce(old.data->>key, ''), 'to', coalesce(new.data->>key, '')));
      end if;
    end loop;
    if ch <> '{}'::jsonb then
      perform public.clsdemo_logit(k, new.id, 'schedule changed', lbl || jsonb_build_object('changes', ch, 'on', td));
    end if;
  end if;
  return new;
end $function$;

-- ---------------------------------------------------------------------
-- 6 · ONE ADMISSION SERIES (individual and batch students; teachers are MQT…)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.clsdemo_next_student()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select 'MQ' || lpad((greatest(4149, coalesce(max(substring(s.id from '^MQ(\d+)$')::int), 0)) + 1)::text, 4, '0')
    from public.clsdemo_students s where s.id ~ '^MQ\d+$' and substring(s.id from '^MQ(\d+)$')::int >= 4150
$function$;

-- ---------------------------------------------------------------------
-- 7 · TEACHER NUMBERS: MQT001, MQT002 …
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.clsdemo_new_teacher(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  req   text := coalesce(p->>'reqId', '');
  nm    text := regexp_replace(trim(coalesce(p->>'name', '')), '\s+', ' ', 'g');
  wa    text := regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g');
  cc    text := regexp_replace(coalesce(nullif(p->>'whatsappCC', ''), '91'), '\D', '', 'g');
  em    text := trim(coalesce(p->>'email', ''));
  gd    text := coalesce(p->>'gender', '');
  dob   text := trim(coalesce(p->>'dob', ''));
  plc   text := regexp_replace(trim(coalesce(p->>'place', '')), '\s+', ' ', 'g');
  adr   text := trim(coalesce(p->>'address', ''));
  qual  text := trim(coalesce(p->>'qualification', ''));
  expy  text := trim(coalesce(p->>'experience', ''));
  langs text[] := array['Malayalam','English','Tamil','Urdu','Kannada','Hindi','Arabic'];
  pick  jsonb;
  who   text := coalesce(nullif(p->>'by', ''), nullif(public.clsdemo_t_claims()->>'email', ''), 'Class sheet');
  at    text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  tid   text;
  dat   jsonb;
  n     integer;
  i     integer;
  ok    boolean := false;
  ex    record;
  dups  jsonb;
begin
  if not public.clsdemo_t_is_admin() then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  if req <> '' then
    select t.id, t.data into ex from public.clsdemo_teachers t where t.data->>'reqId' = req limit 1;
    if found then return jsonb_build_object('result', 'success', 'teacherId', ex.id, 'teacher', jsonb_build_object('id', ex.id) || ex.data, 'again', true); end if;
  end if;
  if length(nm) < 2 then return public.clsdemo_t_err('Type the teacher''s name'); end if;
  if wa <> '' and length(wa) < 7 then return public.clsdemo_t_err('The WhatsApp number is too short'); end if;
  if em <> '' and em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return public.clsdemo_t_err('The email does not look right'); end if;
  if gd not in ('', 'Male', 'Female') then return public.clsdemo_t_err('Choose Male or Female'); end if;
  if dob <> '' and (dob !~ '^\d{4}-\d{2}-\d{2}$' or dob > public.clsdemo_ist_today()) then return public.clsdemo_t_err('The date of birth is not right'); end if;
  if expy <> '' and expy !~ '^\d{1,2}$' then return public.clsdemo_t_err('Experience is in years (a number)'); end if;
  select coalesce(jsonb_agg(l order by array_position(langs, l)), '[]'::jsonb) into pick
    from (select distinct x as l from jsonb_array_elements_text(case when jsonb_typeof(p->'languages') = 'array' then p->'languages' else '[]'::jsonb end) x where x = any(langs)) q;
  -- the same number (or the same name) is already a teacher: ask first
  if coalesce(p->>'confirmNew', '') <> 'true' then
    select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.data->>'name', 'phone', coalesce(nullif(t.data->>'whatsapp', ''), t.data->>'phone', ''),
             'status', coalesce(t.data->>'status', 'Active'), 'why', case when wa <> '' and length(wa) >= 9 and right(regexp_replace(coalesce(nullif(t.data->>'whatsapp', ''), t.data->>'phone', ''), '\D', '', 'g'), 9) = right(wa, 9) then 'Same number' else 'Same name' end)), '[]'::jsonb)
      into dups
      from public.clsdemo_teachers t
     where not coalesce(t.deleted, false) and coalesce(t.data->>'kind', 'teacher') <> 'staff'
       and ((wa <> '' and length(wa) >= 9 and right(regexp_replace(coalesce(nullif(t.data->>'whatsapp', ''), t.data->>'phone', ''), '\D', '', 'g'), 9) = right(wa, 9))
            or lower(regexp_replace(trim(t.data->>'name'), '\s+', ' ', 'g')) = lower(nm));
    if jsonb_array_length(dups) > 0 then return jsonb_build_object('result', 'duplicate', 'matches', dups); end if;
  end if;
  -- the demo class sheet's own teacher numbers: MQT001, MQT002 …
  perform pg_advisory_xact_lock(hashtext('clsdemo_teachers:new_id'));
  for i in 1..8 loop
    select coalesce(max(substring(t.id from '^MQT(\d+)$')::int), 0) + 1 into n
      from public.clsdemo_teachers t where t.id ~ '^MQT\d+$';
    tid := 'MQT' || case when n < 1000 then lpad(n::text, 3, '0') else n::text end;
    dat := jsonb_build_object('id', tid, 'name', nm, 'whatsapp', wa, 'whatsappCC', cc, 'phone', wa, 'email', em, 'gender', gd, 'languages', pick,
      'dob', dob, 'place', plc, 'address', adr, 'qualification', qual, 'experience', expy,
      'detailsPending', (dob = '' or plc = '' or gd = '' or qual = ''),
      'notes', trim(coalesce(p->>'notes', '')), 'kind', 'teacher', 'role', '', 'status', 'Active', 'joiningDate', public.clsdemo_ist_today(),
      'sheet', 'demo', 'reqId', req, 'addedBy', who, 'addedVia', 'class-sheet', 'addedAt', at,
      'history', jsonb_build_array(jsonb_build_object('at', at, 'by', who, 'via', 'class-sheet', 'what', 'added teacher', 'changes', '{}'::jsonb)));
    insert into public.clsdemo_teachers (id, data, deleted) values (tid, dat, false) on conflict (id) do nothing;
    if found then ok := true; exit; end if;
  end loop;
  if not ok then return public.clsdemo_t_err('Could not give the teacher a new number — try again'); end if;
  return jsonb_build_object('result', 'success', 'teacherId', tid, 'teacher', dat);
end $function$;

-- the demo teachers MQ8086 … get MQT numbers once, in the same order, everywhere they appear
create table public.clsdemo_tmap(old text primary key, new text not null unique);
insert into public.clsdemo_tmap(old, new)
  select t.id, 'MQT' || lpad(((select coalesce(max(substring(x.id from '^MQT(\d+)$')::int), 0) from public.clsdemo_teachers x where x.id ~ '^MQT\d+$')
                              + row_number() over (order by substring(t.id from '^MQ(\d+)$')::int))::text, 3, '0')
    from public.clsdemo_teachers t
   where t.id ~ '^MQ\d+$' and substring(t.id from '^MQ(\d+)$')::int >= 8086;

create function public.clsdemo_tmp_remap(t text) returns text language plpgsql stable set search_path to 'public' as $$
declare m record;
begin
  if t is null then return null; end if;
  for m in select old, new from public.clsdemo_tmap loop
    t := regexp_replace(t, '\m' || m.old || '\M', m.new, 'g');
  end loop;
  return t;
end $$;
create function public.clsdemo_tmp_pat() returns text language sql stable set search_path to 'public' as $$
  select '\m(' || string_agg(old, '|') || ')\M' from public.clsdemo_tmap
$$;

alter table public.clsdemo_teachers disable trigger clsdemo_teachers_track;
alter table public.clsdemo_plans disable trigger clsdemo_plans_track;

update public.clsdemo_teachers t set id = m.new, data = clsdemo_tmp_remap(t.data::text)::jsonb
  from public.clsdemo_tmap m where t.id = m.old;
update public.clsdemo_plans      set data = clsdemo_tmp_remap(data::text)::jsonb, updated_at = now() where data::text ~ clsdemo_tmp_pat();
update public.clsdemo_att        set data = clsdemo_tmp_remap(data::text)::jsonb, updated_at = now() where data::text ~ clsdemo_tmp_pat();
update public.clsdemo_log        set ref = clsdemo_tmp_remap(ref), data = clsdemo_tmp_remap(data::text)::jsonb
 where coalesce(ref, '') ~ clsdemo_tmp_pat() or data::text ~ clsdemo_tmp_pat();
update public.clsdemo_tavail     set teacher_id = clsdemo_tmp_remap(teacher_id), data = clsdemo_tmp_remap(data::text)::jsonb
 where teacher_id ~ clsdemo_tmp_pat() or coalesce(data::text, '') ~ clsdemo_tmp_pat();
update public.clsdemo_tnotes     set teacher_id = clsdemo_tmp_remap(teacher_id), leave = clsdemo_tmp_remap(leave::text)::jsonb
 where coalesce(teacher_id, '') ~ clsdemo_tmp_pat() or coalesce(leave::text, '') ~ clsdemo_tmp_pat();
update public.clsdemo_tprofiles  set teacher_id = clsdemo_tmp_remap(teacher_id) where teacher_id ~ clsdemo_tmp_pat();
update public.clsdemo_tseen      set teacher_id = clsdemo_tmp_remap(teacher_id) where teacher_id ~ clsdemo_tmp_pat();
update public.clsdemo_tsessions  set teacher_id = clsdemo_tmp_remap(teacher_id) where coalesce(teacher_id, '') ~ clsdemo_tmp_pat();
update public.clsdemo_tsubs      set teacher_id = clsdemo_tmp_remap(teacher_id), sub_id = clsdemo_tmp_remap(sub_id)
 where coalesce(teacher_id, '') ~ clsdemo_tmp_pat() or coalesce(sub_id, '') ~ clsdemo_tmp_pat();
update public.clsdemo_chat       set teacher_id = clsdemo_tmp_remap(teacher_id) where coalesce(teacher_id, '') ~ clsdemo_tmp_pat();
update public.clsdemo_batches    set data = clsdemo_tmp_remap(data::text)::jsonb where data::text ~ clsdemo_tmp_pat();
update public.clsdemo_classes    set data = clsdemo_tmp_remap(data::text)::jsonb where data::text ~ clsdemo_tmp_pat();

alter table public.clsdemo_teachers enable trigger clsdemo_teachers_track;
alter table public.clsdemo_plans enable trigger clsdemo_plans_track;

insert into public.clsdemo_log (kind, ref, what, by_, data)
  select 'teacher', m.new, 'renumbered', 'Class sheet',
         jsonb_build_object('from', m.old, 'to', m.new, 'teacherId', m.new,
                            'name', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = m.new), ''))
    from public.clsdemo_tmap m;

drop function public.clsdemo_tmp_pat();
drop function public.clsdemo_tmp_remap(text);
drop table public.clsdemo_tmap;

-- ---------------------------------------------------------------------
-- WHO MAY CALL WHAT: the batch actions only through clsdemo_admin; the sign-in is public
-- ---------------------------------------------------------------------
revoke execute on function public.clsdemo_b_list(jsonb), public.clsdemo_b_get(jsonb), public.clsdemo_b_save(jsonb),
  public.clsdemo_b_enrol(jsonb), public.clsdemo_b_renew(jsonb), public.clsdemo_b_undo(jsonb), public.clsdemo_b_status(jsonb),
  public.clsdemo_b_find(jsonb), public.clsdemo_bt_add(text, text, text, text, integer, text, text),
  public.clsdemo_bt_till(text, text), public.clsdemo_bt_last(text, text), public.clsdemo_bt_state(jsonb, text, text),
  public.clsdemo_b_counts(jsonb), public.clsdemo_b_json(jsonb), public.clsdemo_b_cals(jsonb),
  public.clsdemo_btrack(), public.clsdemo_rtrack()
  from public, anon, authenticated;
grant execute on function public.clsdemo_batch_signin(text, text, text, text) to anon, authenticated;
