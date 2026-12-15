-- =====================================================================
--  clsdemo-phase3-v1.sql  ·  DEMO admin class sheet (prefix clsdemo_)  ·  2026-12-15
--
--  PHASE 3 — history and reports, the admin's check list, the office WhatsApp, admins in the teachers list,
--            the parents' teacher-change request
--
--  F1  MORE IN THE HISTORY (clsdemo_log): pauses (from, until, reason), covers (planned / changed / cancelled, with
--      the note), batch covers, holidays, teachers' leave (asked / approved / declined, with the reason and note),
--      new calendars, class chat on / off, parents' requests and what the office did with them, a person's sector.
--      Every logger is quiet: if writing the history fails, the change itself still goes through.
--      clsdemo_log_note(p): the note typed with a teacher change goes onto that history line.
--  F1–F4  clsdemo_log_list(p) also takes a date range (from, to), several kinds, and up to 2000 rows, and finds a
--      person's lines when they covered (subId).
--  G   clsdemo_check_a(p): yesterday's classes and batches with no mark, past covers with no mark, parents'
--      requests waiting, leave waiting.
--  E1  The office WhatsApp number: each teacher may have their own (clsdemo_staff_a 'wa'); clsdemo_tcfg gives
--      the teacher page that one first, else the one in Settings.
--  E3  clsdemo_staff_a 'kind': a person in the teachers list is a Teacher or an Admin (data.kind). An admin has
--      the same ID series (MQT…), profile and cover logic as a teacher.
--  C6  PARENTS' REQUEST (clsdemo_preq): from the student's class sheet, a parent asks for another teacher
--      (why, the teacher they would like, the times that suit, a note). One open request at a time, three in
--      30 days. clsdemo_preq_s (the sheet: get / send), clsdemo_preq_a (the office: list / set).
--
--  Safe to run again. Nothing is deleted. Needs clsdemo-phase2-v1.sql.
-- =====================================================================

do $$
begin
  if to_regprocedure('public.clsdemo_p_tnow(jsonb,date)') is null then
    raise exception 'Run clsdemo-phase2-v1.sql first';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- the history: one quiet writer (a failed history line never stops the change)
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_logq(k text, r text, w text, d jsonb, b text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.clsdemo_log (kind, ref, what, by_, data)
  values (k, coalesce(r, ''), w, coalesce(nullif(b, ''), public.clsdemo_who()), coalesce(jsonb_strip_nulls(d), '{}'::jsonb));
exception when others then
  null;
end $$;
revoke execute on function public.clsdemo_logq(text, text, text, jsonb, text) from anon, authenticated, public;

-- F1 · pauses of a class (plans.data.pauses: [{from, until, reason, at, by}])
create or replace function public.clsdemo_log_plans()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  op jsonb := case when jsonb_typeof(old.data->'pauses') = 'array' then old.data->'pauses' else '[]'::jsonb end;
  np jsonb := case when jsonb_typeof(new.data->'pauses') = 'array' then new.data->'pauses' else '[]'::jsonb end;
  lbl jsonb;
  x jsonb; y jsonb;
begin
  if op = np then return null; end if;
  lbl := jsonb_build_object('studentId', coalesce(new.data->>'studentId', ''), 'course', coalesce(new.data->>'course', ''));
  for x in select e from jsonb_array_elements(np) e loop
    select e into y from jsonb_array_elements(op) e
     where coalesce(e->>'at', '') = coalesce(x->>'at', '') and coalesce(e->>'from', '') = coalesce(x->>'from', '') limit 1;
    if y is null then
      perform public.clsdemo_logq('class', new.id, 'paused', lbl || jsonb_build_object('start', x->>'from', 'end', nullif(x->>'until', ''),
        'reason', nullif(x->>'reason', ''), 'on', x->>'from'));
    elsif coalesce(y->>'until', '') <> coalesce(x->>'until', '') or coalesce(y->>'reason', '') <> coalesce(x->>'reason', '') then
      perform public.clsdemo_logq('class', new.id, 'pause changed', lbl || jsonb_build_object('start', x->>'from', 'end', nullif(x->>'until', ''),
        'was', nullif(y->>'until', ''), 'reason', nullif(x->>'reason', '')));
    end if;
  end loop;
  for y in select e from jsonb_array_elements(op) e loop
    if not exists (select 1 from jsonb_array_elements(np) e
                    where coalesce(e->>'at', '') = coalesce(y->>'at', '') and coalesce(e->>'from', '') = coalesce(y->>'from', '')) then
      perform public.clsdemo_logq('class', new.id, 'pause removed', lbl || jsonb_build_object('start', y->>'from', 'end', nullif(y->>'until', ''),
        'reason', nullif(y->>'reason', '')));
    end if;
  end loop;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists clsdemo_plans_zlog on public.clsdemo_plans;
create trigger clsdemo_plans_zlog after update on public.clsdemo_plans
  for each row execute function public.clsdemo_log_plans();

-- F1 · class covers
create or replace function public.clsdemo_log_tsubs()
returns trigger language plpgsql security definer set search_path = public as $$
declare pl jsonb; d jsonb;
begin
  select x.data into pl from public.clsdemo_plans x where x.id = new.plan_id;
  d := jsonb_build_object('studentId', coalesce(pl->>'studentId', ''), 'course', coalesce(pl->>'course', ''),
    'date', to_char(new.sdate, 'YYYY-MM-DD'), 'on', to_char(new.sdate, 'YYYY-MM-DD'),
    'teacherId', new.teacher_id, 'subId', new.sub_id, 'note', nullif(new.note, ''),
    'extraLink', case when coalesce(new.link, '') <> '' then true end, 'ownJoinClosed', coalesce(new.block_own, true));
  if tg_op = 'INSERT' then
    perform public.clsdemo_logq('class', new.plan_id, 'cover planned', d);
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then
    perform public.clsdemo_logq('class', new.plan_id, 'cover cancelled', d);
  elsif new.status = 'planned' and (new.sub_id is distinct from old.sub_id or new.note is distinct from old.note
         or coalesce(new.link, '') is distinct from coalesce(old.link, '') or new.block_own is distinct from old.block_own) then
    perform public.clsdemo_logq('class', new.plan_id, 'cover changed', d || jsonb_build_object('was', nullif(case when new.sub_id is distinct from old.sub_id then old.sub_id end, '')));
  end if;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists clsdemo_tsubs_zlog on public.clsdemo_tsubs;
create trigger clsdemo_tsubs_zlog after insert or update on public.clsdemo_tsubs
  for each row execute function public.clsdemo_log_tsubs();

-- F1 · batch covers
create or replace function public.clsdemo_log_bsubs()
returns trigger language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  d := jsonb_build_object('date', to_char(new.sdate, 'YYYY-MM-DD'), 'on', to_char(new.sdate, 'YYYY-MM-DD'),
    'teacherId', new.teacher_id, 'subId', new.sub_id, 'note', nullif(new.note, ''),
    'name', (select coalesce(nullif(trim(b.data->>'Name'), ''), b.data->>'Batch ID') from public.clsdemo_batches b where b.data->>'Batch ID' = new.batch_id and not b.deleted limit 1));
  if tg_op = 'INSERT' then
    perform public.clsdemo_logq('batch', new.batch_id, 'cover planned', d);
  elsif new.status <> 'planned' and old.status = 'planned' then
    perform public.clsdemo_logq('batch', new.batch_id, 'cover ' || case when new.status = 'cancelled' then 'cancelled' else new.status end, d);
  elsif new.status = 'planned' and (new.sub_id is distinct from old.sub_id or new.note is distinct from old.note) then
    perform public.clsdemo_logq('batch', new.batch_id, 'cover changed', d);
  end if;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists clsdemo_bsubs_zlog on public.clsdemo_bsubs;
create trigger clsdemo_bsubs_zlog after insert or update on public.clsdemo_bsubs
  for each row execute function public.clsdemo_log_bsubs();

-- F1 · holidays
create or replace function public.clsdemo_log_hols()
returns trigger language plpgsql security definer set search_path = public as $$
declare d jsonb; w text;
begin
  d := jsonb_build_object('name', coalesce(nullif(new.data->>'name', ''), 'Holiday'), 'start', new.data->>'from',
    'end', coalesce(nullif(new.data->>'to', ''), new.data->>'from'), 'on', new.data->>'from',
    'keep', case when jsonb_typeof(new.data->'except') = 'array' and jsonb_array_length(new.data->'except') > 0 then jsonb_array_length(new.data->'except') end);
  if tg_op = 'INSERT' then w := 'holiday added';
  elsif new.deleted and not coalesce(old.deleted, false) then w := 'holiday removed';
  elsif new.data is distinct from old.data then w := 'holiday changed';
  else return null; end if;
  perform public.clsdemo_logq('holiday', new.id, w, d);
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists clsdemo_holidays_zlog on public.clsdemo_holidays;
create trigger clsdemo_holidays_zlog after insert or update on public.clsdemo_holidays
  for each row execute function public.clsdemo_log_hols();

-- F1 · a teacher's leave
create or replace function public.clsdemo_log_leave()
returns trigger language plpgsql security definer set search_path = public as $$
declare lv jsonb := new.leave; d jsonb; tn text;
begin
  if coalesce(new.kind, '') <> 'leave' or jsonb_typeof(lv) <> 'object' then return null; end if;
  tn := coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = new.teacher_id), new.teacher_id);
  d := jsonb_build_object('teacherId', new.teacher_id, 'name', tn, 'start', lv->>'from', 'end', coalesce(nullif(lv->>'to', ''), lv->>'from'),
    'on', lv->>'from', 'reason', nullif(lv->>'reason', ''), 'note', nullif(lv->>'note', ''),
    'mode', nullif(lv->>'mode', ''), 'classes', lv->'classes');
  if tg_op = 'INSERT' then
    perform public.clsdemo_logq('teacher', new.teacher_id, 'leave asked', d, case when new.from_role = 't' then tn end);
  elsif coalesce(lv->>'status', '') is distinct from coalesce(old.leave->>'status', '') and coalesce(lv->>'status', '') in ('approved', 'declined', 'cancelled') then
    perform public.clsdemo_logq('teacher', new.teacher_id, 'leave ' || (lv->>'status'), d);
  end if;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists clsdemo_tnotes_zlog on public.clsdemo_tnotes;
create trigger clsdemo_tnotes_zlog after insert or update on public.clsdemo_tnotes
  for each row execute function public.clsdemo_log_leave();

-- F1 · a new calendar on a class sheet
create or replace function public.clsdemo_log_cals()
returns trigger language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if coalesce(new.deleted, false) then return null; end if;
  select x.id, x.mq_id, x.data into c from public.clsdemo_classes x where x.id = new.data->>'Class ID' limit 1;
  perform public.clsdemo_logq('class', coalesce(c.id, new.data->>'Class ID', ''), 'calendar added', jsonb_build_object(
    'studentId', coalesce(c.mq_id, ''), 'course', coalesce(c.data->>'Course', ''), 'name', nullif(new.data->>'Name', ''),
    'start', nullif(new.data->>'Start Date', ''), 'on', nullif(left(coalesce(new.data->>'Start Date', ''), 10), ''),
    'days', case when coalesce(new.data->>'Days', '') ~ '^\d{1,3}$' then (new.data->>'Days')::int end));
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists clsdemo_calendars_zlog on public.clsdemo_calendars;
create trigger clsdemo_calendars_zlog after insert on public.clsdemo_calendars
  for each row execute function public.clsdemo_log_cals();

-- F1 · a class's chat on / off
create or replace function public.clsdemo_log_chatflag()
returns trigger language plpgsql security definer set search_path = public as $$
declare pl jsonb;
begin
  if tg_op = 'UPDATE' and new.chat_on is not distinct from old.chat_on then return null; end if;
  select x.data into pl from public.clsdemo_plans x where x.id = new.plan_id;
  perform public.clsdemo_logq('class', new.plan_id, case when new.chat_on then 'Chat turned on' else 'Chat turned off' end,
    jsonb_build_object('studentId', coalesce(pl->>'studentId', ''), 'course', coalesce(pl->>'course', '')));
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists clsdemo_chatflags_zlog on public.clsdemo_chatflags;
create trigger clsdemo_chatflags_zlog after insert or update on public.clsdemo_chatflags
  for each row execute function public.clsdemo_log_chatflag();

-- F1 · the note typed with a teacher change goes onto its history line (the last one for that class, in 15 minutes)
create or replace function public.clsdemo_log_note(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r text := coalesce(p->>'ref', ''); n text := left(btrim(coalesce(p->>'note', '')), 300); lid bigint;
begin
  if not public.clsdemo_t_is_admin() then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  if r = '' or n = '' then return jsonb_build_object('result', 'success', 'id', null); end if;
  select id into lid from public.clsdemo_log
   where ref = r and what in ('teacher changed', 'teacher added') and at > now() - interval '15 minutes'
   order by id desc limit 1;
  if lid is null then return public.clsdemo_t_err('No teacher change to add the note to'); end if;
  update public.clsdemo_log set data = data || jsonb_build_object('note', n) where id = lid;
  return jsonb_build_object('result', 'success', 'id', lid);
end $$;

-- F1–F4 · the history: a date range, several kinds, up to 2000 lines; a person's lines include the covers they took
create or replace function public.clsdemo_log_list(p jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  lim int := least(2000, greatest(1, coalesce(nullif(p->>'limit', '')::int, 200)));
  k   text := coalesce(p->>'kind', '');
  ks  text[] := case when jsonb_typeof(p->'kinds') = 'array' then array(select jsonb_array_elements_text(p->'kinds')) else null end;
  w   text := coalesce(p->>'what', '');
  r   text := upper(coalesce(p->>'ref', ''));
  f   text := case when coalesce(p->>'from', '') ~ '^\d{4}-\d{2}-\d{2}$' then p->>'from' end;
  t   text := case when coalesce(p->>'to', '') ~ '^\d{4}-\d{2}-\d{2}$' then p->>'to' end;
begin
  if not public.clsdemo_t_is_admin() then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  return jsonb_build_object('result', 'success', 'rows', coalesce((
    select jsonb_agg(l.data || jsonb_build_object('id', l.id, 'at', l.at, 'day', l.day, 'kind', l.kind, 'ref', l.ref, 'what', l.what, 'by', l.by_)
                     order by l.at desc, l.id desc)
      from (select * from public.clsdemo_log x
             where (k = '' or x.kind = k) and (ks is null or x.kind = any(ks)) and (w = '' or x.what = w)
               and (r = '' or upper(x.ref) = r or upper(coalesce(x.data->>'studentId', '')) = r or x.data->>'teacherId' = r
                    or x.data->>'subId' = r or x.data->>'from' = r or x.data->>'to' = r)
               and (f is null or x.day >= f or coalesce(x.data->>'on', '') >= f)
               and (t is null or x.day <= t or (coalesce(x.data->>'on', '') <> '' and x.data->>'on' <= t))
               and (f is null or t is null or (x.day between f and t) or (coalesce(x.data->>'on', '') between f and t))
             order by x.at desc, x.id desc limit lim) l), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------------
-- E1 / E3 · the people in the teachers list: Teacher or Admin; their own office WhatsApp number
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_staff_a(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a   text := coalesce(p->>'action', '');
  tid text := upper(btrim(coalesce(p->>'teacherId', '')));
  cur jsonb; nx jsonb; v text;
  at  text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if not public.clsdemo_t_is_admin() then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  select t.data into cur from public.clsdemo_teachers t where t.id = tid and not coalesce(t.deleted, false);
  if cur is null then return public.clsdemo_t_err('This person was not found'); end if;
  if coalesce(cur->>'kind', 'teacher') = 'staff' then return public.clsdemo_t_err('Office staff are not in the teachers list'); end if;
  if a = 'kind' then
    v := lower(coalesce(p->>'kind', ''));
    if v not in ('teacher', 'admin') then return public.clsdemo_t_err('Choose Teacher or Admin'); end if;
    if coalesce(cur->>'kind', 'teacher') = v then return jsonb_build_object('result', 'success', 'teacher', jsonb_build_object('id', tid) || cur); end if;
    nx := cur || jsonb_build_object('kind', v, 'history', coalesce(case when jsonb_typeof(cur->'history') = 'array' then cur->'history' end, '[]'::jsonb)
      || jsonb_build_array(jsonb_build_object('at', at, 'by', public.clsdemo_who(), 'via', 'class-sheet', 'what', 'sector', 'changes',
           jsonb_build_object('kind', jsonb_build_array(coalesce(cur->>'kind', 'teacher'), v)))));
    update public.clsdemo_teachers t set data = nx where t.id = tid;
    perform public.clsdemo_logq('teacher', tid, 'sector changed', jsonb_build_object('name', cur->>'name', 'was', coalesce(cur->>'kind', 'teacher'), 'now', v));
    return jsonb_build_object('result', 'success', 'teacher', jsonb_build_object('id', tid) || nx);
  end if;
  if a = 'wa' then
    v := regexp_replace(coalesce(p->>'officeWa', ''), '\D', '', 'g');
    if length(v) = 10 then v := '91' || v; end if;
    if v <> '' and length(v) not between 11 and 15 then
      return public.clsdemo_t_err('WhatsApp number: give 10 digits, or the full number with the country code');
    end if;
    if v = coalesce(cur->>'officeWa', '') then return jsonb_build_object('result', 'success', 'teacher', jsonb_build_object('id', tid) || cur); end if;
    nx := case when v = '' then cur - 'officeWa' else cur || jsonb_build_object('officeWa', v) end;
    update public.clsdemo_teachers t set data = nx where t.id = tid;
    perform public.clsdemo_logq('teacher', tid, 'office WhatsApp set', jsonb_build_object('name', cur->>'name', 'number', nullif(v, '')));
    return jsonb_build_object('result', 'success', 'teacher', jsonb_build_object('id', tid) || nx);
  end if;
  return public.clsdemo_t_err('Unknown action: ' || a);
end $$;

-- E1 · the teacher page: this teacher's own office number first, else the one in Settings
create or replace function public.clsdemo_tcfg(p_session text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid text; cur jsonb; own text;
begin
  tid := public.clsdemo_t_session(p_session);
  if tid is null then return jsonb_build_object('result', 'error', 'error', 'signed_out'); end if;
  select value into cur from public.clsdemo_settings where key = 'classDefaults';
  cur := '{"waInvite": false, "waShare": false, "officeWa": "917025070415"}'::jsonb
         || case when jsonb_typeof(cur) = 'object' then cur else '{}'::jsonb end;
  select nullif(t.data->>'officeWa', '') into own from public.clsdemo_teachers t where t.id = tid;
  return jsonb_build_object('result', 'success',
    'waInvite', coalesce((cur->>'waInvite')::boolean, false),
    'waShare',  coalesce((cur->>'waShare')::boolean, false),
    'officeWa', coalesce(own, nullif(cur->>'officeWa', ''), '917025070415'),
    'ownWa', own is not null,
    'kind', coalesce((select t.data->>'kind' from public.clsdemo_teachers t where t.id = tid), 'teacher'));
end $$;

-- ---------------------------------------------------------------------
-- C6 · parents' request for another teacher
-- ---------------------------------------------------------------------
create table if not exists public.clsdemo_preq (
  id          bigserial primary key,
  class_id    text not null,
  plan_id     text not null default '',
  student_id  text not null default '',
  kind        text not null default 'teacher',
  data        jsonb not null default '{}'::jsonb,
  status      text not null default 'open',          -- open | done | closed
  note        text not null default '',              -- the office's own note (never shown on the sheet)
  created_at  timestamptz not null default now(),
  handled_at  timestamptz,
  handled_by  text not null default ''
);
create index if not exists clsdemo_preq_class on public.clsdemo_preq (class_id, created_at desc);
alter table public.clsdemo_preq enable row level security;
revoke all on public.clsdemo_preq from anon, authenticated;

-- the sheet's own class, when the token (and the student's sign-in, if the sheet has one) is right
create or replace function public.clsdemo_s_auth(p_token text, p_session text)
returns public.clsdemo_classes language plpgsql security definer set search_path = public as $$
declare c public.clsdemo_classes; s public.clsdemo_ssignin;
begin
  c := public.clsdemo_s_class(p_token);
  if c.id is null or coalesce(c.data->>'Status', 'Active') <> 'Active' then return null; end if;
  s := public.clsdemo_s_need(c.id);
  if s.class_id is not null and not public.clsdemo_s_ok(c.id, s.epoch, coalesce(p_session, '')) then return null; end if;
  return c;
end $$;
revoke execute on function public.clsdemo_s_auth(text, text) from anon, authenticated, public;

create or replace function public.clsdemo_preq_json(q public.clsdemo_preq, p_full boolean)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', q.id, 'status', q.status, 'at', q.created_at, 'handledAt', q.handled_at,
           'reason', coalesce(q.data->>'reason', ''), 'gender', coalesce(q.data->>'gender', ''),
           'times', coalesce(q.data->>'times', ''), 'msg', coalesce(q.data->>'msg', ''), 'by', coalesce(q.data->>'by', ''))
      || case when p_full then jsonb_build_object('classId', q.class_id, 'planId', q.plan_id, 'studentId', q.student_id,
           'student', coalesce((select s.data->>'name' from public.clsdemo_students s where s.id = q.student_id), q.student_id),
           'course', coalesce((select x.data->>'course' from public.clsdemo_plans x where x.id = q.plan_id), ''),
           'teacherId', coalesce(q.data->>'teacherId', ''),
           'teacher', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = q.data->>'teacherId'), ''),
           'note', q.note, 'handledBy', q.handled_by) else '{}'::jsonb end
$$;
revoke execute on function public.clsdemo_preq_json(public.clsdemo_preq, boolean) from anon, authenticated, public;

create or replace function public.clsdemo_preq_s(p_token text, p_session text default '', p jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a   text := coalesce(p->>'action', 'get');
  c   public.clsdemo_classes;
  pid text; pl jsonb; tid text;
  q   public.clsdemo_preq;
  rs  text := left(btrim(coalesce(p->>'reason', '')), 60);
  gd  text := coalesce(p->>'gender', '');
  tm  text := left(btrim(coalesce(p->>'times', '')), 200);
  ms  text := left(btrim(coalesce(p->>'msg', '')), 600);
  who text := left(regexp_replace(btrim(coalesce(p->>'by', '')), '\s+', ' ', 'g'), 60);
begin
  c := public.clsdemo_s_auth(p_token, p_session);
  if c.id is null then return jsonb_build_object('result', 'error', 'error', 'signed_out'); end if;
  pid := coalesce(public.clsdemo_sheet_state(c)->>'planId', '');
  if a = 'get' then
    return jsonb_build_object('result', 'success', 'items', coalesce((
      select jsonb_agg(public.clsdemo_preq_json(x, false) order by x.created_at desc) from (
        select * from public.clsdemo_preq x where x.class_id = c.id and x.created_at > now() - interval '60 days'
         order by x.created_at desc limit 5) x), '[]'::jsonb));
  end if;
  if a <> 'send' then return jsonb_build_object('result', 'error', 'error', 'bad_action'); end if;
  if pid = '' then return jsonb_build_object('result', 'error', 'error', 'no_class'); end if;
  if rs not in ('Time does not suit', 'Teaching style', 'Language', 'Want a male teacher', 'Want a female teacher', 'Progress is slow', 'Other') then
    return jsonb_build_object('result', 'error', 'error', 'bad_reason');
  end if;
  if gd not in ('', 'Male', 'Female') then return jsonb_build_object('result', 'error', 'error', 'bad_gender'); end if;
  if rs = 'Other' and length(ms) < 3 then return jsonb_build_object('result', 'error', 'error', 'need_msg'); end if;
  perform pg_advisory_xact_lock(hashtext('clsdemo_preq:' || c.id));
  if exists (select 1 from public.clsdemo_preq x where x.class_id = c.id and x.status = 'open') then
    return jsonb_build_object('result', 'error', 'error', 'already');
  end if;
  if (select count(*) from public.clsdemo_preq x where x.class_id = c.id and x.created_at > now() - interval '30 days') >= 3 then
    return jsonb_build_object('result', 'error', 'error', 'too_many');
  end if;
  select x.data into pl from public.clsdemo_plans x where x.id = pid;
  tid := public.clsdemo_p_tnow(pl);
  insert into public.clsdemo_preq (class_id, plan_id, student_id, kind, data)
  values (c.id, pid, coalesce(c.mq_id, pl->>'studentId', ''), 'teacher',
          jsonb_build_object('reason', rs, 'gender', gd, 'times', tm, 'msg', ms, 'by', who, 'teacherId', tid))
  returning * into q;
  perform public.clsdemo_logq('student', q.student_id, 'parent request', jsonb_build_object('studentId', q.student_id, 'planId', pid,
    'course', coalesce(pl->>'course', ''), 'teacherId', tid, 'reason', rs, 'gender', nullif(gd, ''), 'times', nullif(tm, ''), 'note', nullif(ms, ''),
    'request', q.id), coalesce(nullif(who, ''), 'Parent') || ' (class sheet)');
  return jsonb_build_object('result', 'success', 'item', public.clsdemo_preq_json(q, false));
end $$;
grant execute on function public.clsdemo_preq_s(text, text, jsonb) to anon, authenticated;

create or replace function public.clsdemo_preq_a(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a  text := coalesce(p->>'action', 'list');
  st text := coalesce(p->>'status', '');
  q  public.clsdemo_preq;
begin
  if not public.clsdemo_t_is_admin() then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  if a = 'list' then
    return jsonb_build_object('result', 'success', 'items', coalesce((
      select jsonb_agg(public.clsdemo_preq_json(x, true) order by (x.status = 'open') desc, x.created_at desc) from (
        select * from public.clsdemo_preq x
         where (st = '' or x.status = st) and (coalesce(p->>'studentId', '') = '' or x.student_id = p->>'studentId')
         order by x.created_at desc limit 200) x), '[]'::jsonb));
  end if;
  if a = 'set' then
    if st not in ('open', 'done', 'closed') then return public.clsdemo_t_err('Choose Done or Close'); end if;
    update public.clsdemo_preq x set status = st, note = left(btrim(coalesce(p->>'note', x.note)), 600),
           handled_at = case when st = 'open' then null else now() end, handled_by = case when st = 'open' then '' else public.clsdemo_who() end
     where x.id = nullif(p->>'id', '')::bigint returning * into q;
    if q.id is null then return public.clsdemo_t_err('No such request'); end if;
    perform public.clsdemo_logq('student', q.student_id, 'request ' || case st when 'done' then 'done' when 'closed' then 'closed' else 'opened again' end,
      jsonb_build_object('studentId', q.student_id, 'planId', q.plan_id, 'note', nullif(q.note, ''), 'request', q.id));
    return jsonb_build_object('result', 'success', 'item', public.clsdemo_preq_json(q, true));
  end if;
  return public.clsdemo_t_err('Unknown action: ' || a);
end $$;

-- ---------------------------------------------------------------------
-- G · the admin's check list
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_check_a(p jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  td date := public.clsdemo_s_today();
  y  date := td - 1;
  dn text := to_char(td - 1, 'Dy');
begin
  if not public.clsdemo_t_is_admin() then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  return jsonb_build_object('result', 'success', 'today', to_char(td, 'YYYY-MM-DD'), 'day', to_char(y, 'YYYY-MM-DD'),
    -- yesterday's classes with no mark
    'unmarked', coalesce((
      select jsonb_agg(jsonb_build_object('planId', x.id, 'studentId', x.data->>'studentId',
               'student', coalesce((select s.data->>'name' from public.clsdemo_students s where s.id = x.data->>'studentId'), x.data->>'studentId'),
               'course', coalesce(x.data->>'course', ''), 'teacherId', public.clsdemo_p_tnow(x.data, y),
               'teacher', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = public.clsdemo_p_tnow(x.data, y)), ''),
               'time', coalesce(public.clsdemo_time_on(x.data, y), ''))
             order by public.clsdemo_time_on(x.data, y))
        from public.clsdemo_plans x
       where not coalesce(x.deleted, false)
         and public.clsdemo_p_running(x.data, y)
         and public.clsdemo_p_pause_on(x.data, y) is null
         and jsonb_typeof(x.data->'days') = 'array' and x.data->'days' ? dn
         and public.clsdemo_hol_on(y, x.id) is null
         and coalesce(public.clsdemo_p_tnow(x.data, y), '') <> ''
         and not exists (select 1 from public.clsdemo_att a where a.id = x.id || '-' || to_char(y, 'YYYYMMDD') and not a.deleted
                           and coalesce(a.data->>'mark', a.data->>'status', '') <> '')), '[]'::jsonb),
    -- yesterday's batch classes with no mark
    'bunmarked', coalesce((
      select jsonb_agg(jsonb_build_object('batchId', b.data->>'Batch ID', 'name', coalesce(nullif(trim(b.data->>'Name'), ''), b.data->>'Batch ID'),
               'teacherId', b.data->>'Teacher ID', 'teacher', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = b.data->>'Teacher ID'), '')))
        from public.clsdemo_batches b
       where not b.deleted and coalesce(nullif(b.data->>'Status', ''), 'Active') = 'Active'
         and public.clsdemo_ba_isday(b.data, y)
         and not exists (select 1 from public.clsdemo_batt t where t.batch_id = b.data->>'Batch ID' and t.day = y and coalesce(t.status, '') <> '')), '[]'::jsonb),
    -- covers whose day has gone with no mark (14 days back)
    'covers', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'planId', s.plan_id, 'date', to_char(s.sdate, 'YYYY-MM-DD'),
               'student', coalesce((select st.data->>'name' from public.clsdemo_students st where st.id = pl.data->>'studentId'), pl.data->>'studentId'),
               'course', coalesce(pl.data->>'course', ''), 'sub', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = s.sub_id), s.sub_id),
               'subId', s.sub_id) order by s.sdate desc)
        from public.clsdemo_tsubs s
        left join public.clsdemo_plans pl on pl.id = s.plan_id
       where s.status = 'planned' and s.sdate between td - 14 and td - 1
         and not exists (select 1 from public.clsdemo_att a where a.id = s.plan_id || '-' || to_char(s.sdate, 'YYYYMMDD') and not a.deleted
                           and coalesce(a.data->>'mark', a.data->>'status', '') <> '')), '[]'::jsonb),
    'bcovers', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'batchId', s.batch_id, 'date', to_char(s.sdate, 'YYYY-MM-DD'),
               'sub', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = s.sub_id), s.sub_id), 'subId', s.sub_id) order by s.sdate desc)
        from public.clsdemo_bsubs s
       where s.status = 'planned' and s.sdate between td - 14 and td - 1
         and not exists (select 1 from public.clsdemo_batt t where t.batch_id = s.batch_id and t.day = s.sdate and coalesce(t.status, '') <> '')), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(public.clsdemo_preq_json(x, true) order by x.created_at desc)
                            from public.clsdemo_preq x where x.status = 'open'), '[]'::jsonb),
    'leaves', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'teacherId', n.teacher_id,
                                 'teacher', coalesce((select t.data->>'name' from public.clsdemo_teachers t where t.id = n.teacher_id), n.teacher_id),
                                 'from', n.leave->>'from', 'to', coalesce(nullif(n.leave->>'to', ''), n.leave->>'from'), 'reason', coalesce(n.leave->>'reason', ''))
                               order by n.created_at desc)
                          from public.clsdemo_tnotes n
                         where n.kind = 'leave' and not coalesce(n.deleted, false) and coalesce(n.leave->>'status', '') = 'pending'), '[]'::jsonb));
end $$;

-- =====================================================================
--  UNDO (if ever needed): drop the triggers clsdemo_plans_zlog, clsdemo_tsubs_zlog, clsdemo_bsubs_zlog,
--  clsdemo_holidays_zlog, clsdemo_tnotes_zlog, clsdemo_calendars_zlog, clsdemo_chatflags_zlog; clsdemo_tcfg and
--  clsdemo_log_list: re-run them from clsdemo-tsettings-v1.sql / clsdemo-standalone-v1.sql. The new functions and
--  the clsdemo_preq table can stay (unused).
-- =====================================================================
