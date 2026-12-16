-- =====================================================================
--  clsdemo-phase4-v1.sql  ·  DEMO admin class sheet (prefix clsdemo_)  ·  2026-12-15
--
--  PHASE 4 — sign-in devices, time changes per day, live updates for teachers, the chat's class description
--
--  C1  A student's class sheet (with sign-in) opens on at most 3 devices. The same device signs in again freely;
--      a 4th gets 'too_many_devices' ("contact the academy"). A device not used for 7 days frees its place by
--      itself, the same as batches. The admin's "Sign out everywhere" (clsdemo_sadmin 'signout') frees them all.
--  C2  Each weekday's time change is kept: plans.data.timeChanges = { Sat: {was:"07:00", now:"07:30", at}, … }.
--      The sheet gets the ones of the last 10 days (clsdemo_sheet_more → timeChanges) and shows each day with its
--      earlier time.
--  C3  timeChanges starts now: changes made before this file never show a "Changed" tag.
--  D2  A live line per teacher (realtime topic mqt-…, secret, given only to that teacher by clsdemo_tme as 'rt'):
--      attendance, study material and links, class changes, covers, notices and leave answers, chat on/off,
--      calendars, batch attendance — the teacher page reads again by itself, at once. The signal carries ids only.
--  D3  A class chat's description: days a week, the day names, the time (and other times on some days), minutes,
--      course and one Meet link — worked out each time the chat opens, so it always follows the class
--      (cx_fetch → convo.desc). Batch chats the same, from the batch.
--  E3  An admin stays an admin: clsdemo_staff_a 'kind' can make a person an Admin (the page does it only for a
--      new person, from a 2-second hold on "New teacher"), never an Admin a Teacher again.
--
--  Safe to run again. Nothing is deleted. Needs clsdemo-phase3-v1.sql.
-- =====================================================================

do $$
begin
  if to_regprocedure('public.clsdemo_logq(text,text,text,jsonb,text)') is null then
    raise exception 'Run clsdemo-phase3-v1.sql first';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- C1 · at most 3 devices on a student's class sheet
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_slogin(p_token text, p_phone text, p_dob text, p_device text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  max_dev  constant integer  := 3;
  idle_for constant interval := interval '7 days';
  c     public.clsdemo_classes;
  s     public.clsdemo_ssignin;
  fails int;
  tok   text;
  dev   text := left(btrim(coalesce(p_device, '')), 80);
  live  int;
begin
  c := clsdemo_s_class(p_token);
  if c.id is null then return clsdemo_t_err('invalid_token'); end if;
  if coalesce(c.data->>'Status', 'Active') <> 'Active' then return clsdemo_t_err('not_active'); end if;
  s := clsdemo_s_need(c.id);
  if s.class_id is null then
    return clsdemo_sopen(p_token, '') || jsonb_build_object('session', '');   -- no sign-in on this sheet
  end if;
  if btrim(coalesce(p_phone, '')) = '' or coalesce(p_dob, '') = '' then return clsdemo_t_err('missing_details'); end if;

  delete from public.clsdemo_sfails where at < now() - interval '1 day';
  select count(*) into fails from public.clsdemo_sfails where class_id = c.id and at > now() - interval '15 minutes';
  if fails >= 5 then return clsdemo_t_err('locked_out'); end if;

  if not clsdemo_s_samephone(p_phone, s.phone) or clsdemo_s_date(p_dob) is distinct from s.dob then
    insert into public.clsdemo_sfails (class_id, device) values (c.id, dev);
    return jsonb_build_object('result', 'error', 'error', 'no_match', 'attemptsLeft', greatest(0, 4 - fails));
  end if;
  delete from public.clsdemo_sfails where class_id = c.id;

  perform pg_advisory_xact_lock(hashtext('clsdemo_ssessions:' || c.id));
  -- old sign-ins: another epoch (signed out everywhere), or a device not used for 7 days
  delete from public.clsdemo_ssessions x where x.class_id = c.id and (x.epoch <> s.epoch or coalesce(x.last_seen, x.created_at) < now() - idle_for);
  -- the same device signs in again: its old sign-in is replaced, not counted
  if dev <> '' then delete from public.clsdemo_ssessions x where x.class_id = c.id and x.device = dev; end if;
  select count(*) into live from public.clsdemo_ssessions x where x.class_id = c.id and x.epoch = s.epoch;
  if live >= max_dev then
    return jsonb_build_object('result', 'error', 'error', 'too_many_devices', 'max', max_dev);
  end if;
  tok := clsdemo_t_tok();
  insert into public.clsdemo_ssessions (token, class_id, epoch, device) values (tok, c.id, s.epoch, dev);
  return clsdemo_sopen(p_token, tok) || jsonb_build_object('session', tok);
end $$;

-- ---------------------------------------------------------------------
-- C2 / C3 · each weekday's time change (from now on)
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_plans_stamp()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  W  text[] := array['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  ts text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  od jsonb := public.clsdemo_b_days(old.data->'days');
  nd jsonb := public.clsdemo_b_days(new.data->'days');
  tc jsonb; k text; ow text; nw text; x record;
begin
  if coalesce(old.data->>'time', '') is distinct from coalesce(new.data->>'time', '')
     or coalesce(old.data->'times', '{}'::jsonb) is distinct from coalesce(new.data->'times', '{}'::jsonb)
     or (od #>> '{}') is distinct from (nd #>> '{}')
     or coalesce(old.data->>'duration', '') is distinct from coalesce(new.data->>'duration', '') then
    new.data := new.data || jsonb_build_object('timeChangedAt', ts, 'timeWas', coalesce(old.data->>'time', ''));
    -- each class day whose time is not what it was (a new class day: was = '')
    tc := coalesce(case when jsonb_typeof(new.data->'timeChanges') = 'object' then new.data->'timeChanges' end,
                   case when jsonb_typeof(old.data->'timeChanges') = 'object' then old.data->'timeChanges' end, '{}'::jsonb);
    foreach k in array W loop
      ow := case when jsonb_typeof(od) = 'array' and od ? k then coalesce(nullif(old.data->'times'->>k, ''), old.data->>'time', '') else '' end;
      nw := case when jsonb_typeof(nd) = 'array' and nd ? k then coalesce(nullif(new.data->'times'->>k, ''), new.data->>'time', '') else '' end;
      if nw = '' then tc := tc - k;                                  -- no class that day now
      elsif ow <> nw then tc := tc || jsonb_build_object(k, jsonb_build_object('was', ow, 'now', nw, 'at', ts));
      end if;
    end loop;
    -- keep 30 days
    for x in select key, value from jsonb_each(tc) loop
      if coalesce(x.value->>'at', '') < to_char((now() - interval '30 days') at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') then tc := tc - x.key; end if;
    end loop;
    new.data := new.data || jsonb_build_object('timeChanges', tc);
  end if;
  return new;
end $$;

-- the sheet: + timeChanges (the last 10 days)
create or replace function public.clsdemo_sheet_more(c clsdemo_classes)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  t   date := public.clsdemo_s_today();
  pid text;
  pl  jsonb;
  cut text := to_char((now() - interval '10 days') at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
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
    'teacher', case when public.clsdemo_p_tnow(pl) = '' or not public.clsdemo_t_on(public.clsdemo_p_tnow(pl)) then ''
                    else coalesce(public.clsdemo_cx_tname(public.clsdemo_p_tnow(pl)), '') end,
    'teacherOff', public.clsdemo_p_tnow(pl) <> '' and not public.clsdemo_t_on(public.clsdemo_p_tnow(pl)),
    'teacherNext', case when coalesce(pl->>'teacherChangedFrom', '') > to_char(t, 'YYYY-MM-DD') and public.clsdemo_t_on(pl->>'teacherId')
                        then jsonb_build_object('name', public.clsdemo_cx_tname(pl->>'teacherId'), 'from', pl->>'teacherChangedFrom') end,
    'covers',  coalesce((select jsonb_agg(jsonb_build_object('date', to_char(s.sdate, 'YYYY-MM-DD'),
                                                             'name', coalesce(public.clsdemo_cx_tname(s.sub_id), ''), 'link', coalesce(s.link, '')) order by s.sdate)
                           from public.clsdemo_tsubs s
                          where s.plan_id = pid and s.status = 'planned' and s.sdate between t and t + 14), '[]'::jsonb),
    'timeChangedAt', coalesce(pl->>'timeChangedAt', ''),
    'timeWas',       coalesce(pl->>'timeWas', ''),
    'timeChanges',   coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(case when jsonb_typeof(pl->'timeChanges') = 'object' then pl->'timeChanges' else '{}'::jsonb end) e
                                where coalesce(e.value->>'at', '') >= cut), '{}'::jsonb),
    'smChangedAt',   coalesce(c.data->>'SM Changed At', ''));
end $$;

-- ---------------------------------------------------------------------
-- D2 · a live line for each teacher
-- ---------------------------------------------------------------------
create table if not exists public.clsdemo_trt (
  teacher_id text primary key,
  rt         text not null default public.clsdemo_cx_rand(18),
  created_at timestamptz not null default now()
);
alter table public.clsdemo_trt enable row level security;
revoke all on public.clsdemo_trt from anon, authenticated;

create or replace function public.clsdemo_t_rt(p_tid text)
returns text language plpgsql security definer set search_path = public as $$
declare v text;
begin
  if coalesce(p_tid, '') = '' then return null; end if;
  select rt into v from public.clsdemo_trt where teacher_id = p_tid;
  if v is null then
    insert into public.clsdemo_trt (teacher_id) values (p_tid) on conflict (teacher_id) do nothing;
    select rt into v from public.clsdemo_trt where teacher_id = p_tid;
  end if;
  return v;
end $$;
revoke execute on function public.clsdemo_t_rt(text) from anon, authenticated, public;

-- a quiet signal: ids only; never stops the change it follows
create or replace function public.clsdemo_t_ping(p_tids text[], p_ev text, p_payload jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare t text;
begin
  for t in select distinct x from unnest(p_tids) x where coalesce(x, '') <> '' loop
    perform public.clsdemo_cx_rt('mqt-' || public.clsdemo_t_rt(t), p_ev, coalesce(p_payload, '{}'::jsonb));
  end loop;
exception when others then
  null;
end $$;
revoke execute on function public.clsdemo_t_ping(text[], text, jsonb) from anon, authenticated, public;

create or replace function public.clsdemo_live_t()
returns trigger language plpgsql security definer set search_path = public as $$
declare pl jsonb; pid text; ids text[] := '{}'; ev text; pay jsonb := '{}'::jsonb;
begin
  if tg_table_name = 'clsdemo_att' then
    pid := new.data->>'planId';
    select x.data into pl from public.clsdemo_plans x where x.id = pid;
    ids := array[nullif(new.data->>'teacherId', ''), public.clsdemo_p_tnow(pl), nullif(new.data->>'coverBy', ''), nullif(new.data->>'takenBy', '')];
    ev := 'att'; pay := jsonb_build_object('p', pid, 'd', new.data->>'date');
  elsif tg_table_name = 'clsdemo_classes' then
    if tg_op = 'UPDATE' and coalesce(new.data->>'Study Material', '') = coalesce(old.data->>'Study Material', '')
       and coalesce(new.data->>'Hifz Link', '') = coalesce(old.data->>'Hifz Link', '')
       and coalesce(new.data->>'Status', '') = coalesce(old.data->>'Status', '') then return null; end if;
    select array_agg(public.clsdemo_p_tnow(x.data)) into ids from public.clsdemo_plans x
     where not coalesce(x.deleted, false) and upper(x.data->>'studentId') = upper(coalesce(new.mq_id, ''));
    ev := 'sm'; pay := jsonb_build_object('c', new.id);
  elsif tg_table_name = 'clsdemo_plans' then
    ids := array[nullif(new.data->>'teacherId', ''), public.clsdemo_p_tnow(new.data)]
        || case when tg_op = 'UPDATE' then array[nullif(old.data->>'teacherId', ''), public.clsdemo_p_tnow(old.data)] else '{}'::text[] end;
    ev := 'plan'; pay := jsonb_build_object('p', new.id);
  elsif tg_table_name = 'clsdemo_tsubs' then
    ids := array[new.teacher_id, new.sub_id] || case when tg_op = 'UPDATE' then array[old.sub_id] else '{}'::text[] end;
    ev := 'sub'; pay := jsonb_build_object('p', new.plan_id);
  elsif tg_table_name = 'clsdemo_tnotes' then
    if tg_op = 'INSERT' and new.from_role = 't' then return null; end if;
    ids := array[new.teacher_id]; ev := 'note';
  elsif tg_table_name = 'clsdemo_chatflags' then
    select x.data into pl from public.clsdemo_plans x where x.id = new.plan_id;
    ids := array[public.clsdemo_p_tnow(pl)]; ev := 'chat'; pay := jsonb_build_object('p', new.plan_id);
  elsif tg_table_name = 'clsdemo_calendars' then
    select array_agg(public.clsdemo_p_tnow(x.data)) into ids from public.clsdemo_plans x
      join public.clsdemo_classes c on c.id = new.data->>'Class ID' and upper(c.mq_id) = upper(x.data->>'studentId')
     where not coalesce(x.deleted, false);
    ev := 'cal';
  elsif tg_table_name = 'clsdemo_batt' then
    ids := array[new.teacher_id, new.taken_by]; ev := 'batt'; pay := jsonb_build_object('b', new.batch_id);
  elsif tg_table_name = 'clsdemo_batches' then
    ids := array[new.data->>'Teacher ID'] || case when tg_op = 'UPDATE' then array[old.data->>'Teacher ID'] else '{}'::text[] end;
    ev := 'batch'; pay := jsonb_build_object('b', new.data->>'Batch ID');
  else
    return null;
  end if;
  perform public.clsdemo_t_ping(ids, ev, pay);
  return null;
exception when others then
  return null;
end $$;

drop trigger if exists clsdemo_att_zlive on public.clsdemo_att;
create trigger clsdemo_att_zlive after insert or update on public.clsdemo_att for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_classes_zlive on public.clsdemo_classes;
create trigger clsdemo_classes_zlive after update on public.clsdemo_classes for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_plans_zlive on public.clsdemo_plans;
create trigger clsdemo_plans_zlive after insert or update on public.clsdemo_plans for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_tsubs_zlive on public.clsdemo_tsubs;
create trigger clsdemo_tsubs_zlive after insert or update on public.clsdemo_tsubs for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_tnotes_zlive on public.clsdemo_tnotes;
create trigger clsdemo_tnotes_zlive after insert or update on public.clsdemo_tnotes for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_chatflags_zlive on public.clsdemo_chatflags;
create trigger clsdemo_chatflags_zlive after insert or update on public.clsdemo_chatflags for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_calendars_zlive on public.clsdemo_calendars;
create trigger clsdemo_calendars_zlive after insert or update on public.clsdemo_calendars for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_batt_zlive on public.clsdemo_batt;
create trigger clsdemo_batt_zlive after insert or update on public.clsdemo_batt for each row execute function public.clsdemo_live_t();
drop trigger if exists clsdemo_batches_zlive on public.clsdemo_batches;
create trigger clsdemo_batches_zlive after update on public.clsdemo_batches for each row execute function public.clsdemo_live_t();

-- the teacher page gets its own live line
create or replace function public.clsdemo_tme(p_session text, p_month text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid text := public.clsdemo_t_session(p_session); out jsonb;
begin
  if tid is not null then
    begin perform public.clsdemo_hold_sync(tid); exception when others then null; end;
  end if;
  out := public.clsdemo_tme_base(p_session, p_month);
  if tid is not null and out->>'result' = 'success' then
    out := out || jsonb_build_object('rt', 'mqt-' || public.clsdemo_t_rt(tid));
  end if;
  return out;
end $$;

-- ---------------------------------------------------------------------
-- D3 · a chat's class description (days, time, course, one Meet link)
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_desc(cv clsdemo_chat_convo)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  pl jsonb; b jsonb; c public.clsdemo_classes; g jsonb; cal jsonb; lk text;
  td date := public.clsdemo_s_today(); st date; n int; lks jsonb; offd jsonb; i int; idx int; d date;
  dys jsonb;
begin
  if cv.kind = 'class' then
    select x.data into pl from public.clsdemo_plans x where x.id = cv.ref and not coalesce(x.deleted, false);
    if pl is null then return null; end if;
    c := public.clsdemo_plan_sheet(cv.ref);
    if c.id is not null then
      g := (public.clsdemo_get_class(c.data->>'Share Token'))::jsonb;
      -- the calendar of today (else the next one); its link for today or its next class day
      for cal in select e from jsonb_array_elements(coalesce(g->'data'->'calendars', g->'calendars', '[]'::jsonb)) e
                 order by left(e->>'startDate', 10) loop
        if lower(coalesce(cal->>'active', 'true')) not in ('true', 't', '1') then continue; end if;
        begin st := left(cal->>'startDate', 10)::date; exception when others then continue; end;
        n := coalesce(nullif(cal->>'days', '')::int, 0); lks := coalesce(cal->'links', '[]'::jsonb); offd := coalesce(cal->'weeklyOff', '[]'::jsonb);
        if st is null or n < 1 or jsonb_typeof(lks) <> 'array' or jsonb_array_length(lks) = 0 or st + n - 1 < td then continue; end if;
        idx := 0;
        for i in 0 .. n - 1 loop
          d := st + i;
          if offd ? to_char(d, 'FMDay') then continue; end if;
          if d >= td then lk := lks->>(idx % jsonb_array_length(lks)); exit; end if;
          idx := idx + 1;
        end loop;
        exit when lk is not null;
      end loop;
    end if;
    return jsonb_strip_nulls(jsonb_build_object('k', 'class',
      'days', case when jsonb_typeof(pl->'days') = 'array' then pl->'days' else '[]'::jsonb end,
      'time', nullif(pl->>'time', ''), 'times', case when jsonb_typeof(pl->'times') = 'object' and pl->'times' <> '{}'::jsonb then pl->'times' end,
      'minutes', case when coalesce(pl->>'duration', '') ~ '^\d{1,3}$' then (pl->>'duration')::int end,
      'course', nullif(pl->>'course', ''),
      'link', case when coalesce(lk, '') ~* '^https://' then lk end));
  elsif cv.kind = 'batch' then
    select x.data into b from public.clsdemo_batches x where x.data->>'Batch ID' = cv.ref and not x.deleted limit 1;
    if b is null then return null; end if;
    begin dys := (b->>'Days')::jsonb; exception when others then dys := null; end;
    if jsonb_typeof(b->'Days') = 'array' then dys := b->'Days'; end if;
    return jsonb_strip_nulls(jsonb_build_object('k', 'batch',
      'days', case when jsonb_typeof(dys) = 'array' then dys else '[]'::jsonb end,
      'time', nullif(b->>'Class Time', ''),
      'minutes', case when coalesce(b->>'Minutes', '') ~ '^\d{1,3}$' then (b->>'Minutes')::int end,
      'course', nullif(b->>'Course', ''),
      'link', case when coalesce(b->>'Meet Link', '') ~* '^https://' then b->>'Meet Link' end));
  end if;
  return null;
exception when others then
  return null;
end $$;
revoke execute on function public.clsdemo_cx_desc(clsdemo_chat_convo) from anon, authenticated, public;

-- cx_fetch: + convo.desc on the first read of a chat (not on each new-message read)
create or replace function public.clsdemo_cx_fetch(p_who text, p_role text, cv clsdemo_chat_convo, m jsonb, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cut timestamptz := greatest(now() - interval '30 days', coalesce(nullif(m->>'since', '')::timestamptz, now() - interval '30 days'));
  v_after bigint := nullif(p->>'after', '')::bigint;
  v_before bigint := nullif(p->>'before', '')::bigint;
  v_lim integer := least(greatest(coalesce(nullif(p->>'limit', '')::integer, 40), 1), 100);
  v_ids bigint[]; v_max bigint; v_more boolean := false; v_msgs jsonb; v_people text[]; v_rc jsonb; v_seen jsonb;
  sg jsonb := public.clsdemo_cx_signer();
  adm boolean := p_role = 'a';
begin
  if coalesce(v_after, 0) > 0 then
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and id > v_after and created_at >= cut
         and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who) and not (p_role = 't' and coalesce(meta->>'nt', '') = 'true')
      order by id limit 300) s;
  elsif coalesce(v_before, 0) > 0 then
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and id < v_before and created_at >= cut
         and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who) and not (p_role = 't' and coalesce(meta->>'nt', '') = 'true')
      order by id desc limit v_lim) s;
  else
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and created_at >= cut
         and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who) and not (p_role = 't' and coalesce(meta->>'nt', '') = 'true')
      order by id desc limit v_lim) s;
  end if;
  v_ids := coalesce(v_ids, '{}');
  if coalesce(v_after, 0) = 0 and array_length(v_ids, 1) is not null then
    v_more := exists (select 1 from public.clsdemo_chat_msg where convo = cv.id and id < v_ids[1] and created_at >= cut
                        and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who) and not (p_role = 't' and coalesce(meta->>'nt', '') = 'true'));
  end if;

  select coalesce(jsonb_agg(public.clsdemo_cx_mj(x, q, f, sg, p_role) order by x.id), '[]'::jsonb) into v_msgs
    from public.clsdemo_chat_msg x
    left join public.clsdemo_chat_msg q on q.id = x.reply_to and q.convo = x.convo
    left join public.clsdemo_chat_file f on f.id = x.file
   where x.id = any(v_ids);

  select max(id) into v_max from public.clsdemo_chat_msg where convo = cv.id;
  if v_max is not null then
    perform public.clsdemo_cx_mark(cv.id, cv.rt, p_who,
      case when coalesce((p->>'read')::boolean, false) then v_max else 0 end, v_max);
  end if;

  v_people := array_remove(public.clsdemo_cx_people(m), p_who);
  select coalesce(jsonb_object_agg(w, jsonb_build_array(coalesce(r.read_id, 0), coalesce(r.dlv_id, 0))), '{}'::jsonb) into v_rc
    from unnest(v_people) w
    left join public.clsdemo_chat_read r on r.convo = cv.id and r.who = w;
  if cv.kind = 'class' then
    select coalesce(jsonb_object_agg(l.who, public.clsdemo_cx_ms(l.at)), '{}'::jsonb) into v_seen
      from public.clsdemo_chat_lastseen l where l.who = any(v_people);
  end if;

  return jsonb_build_object('result', 'success', 'msgs', v_msgs, 'more', v_more,
    'rc', v_rc, 'seen', coalesce(v_seen, '{}'::jsonb),
    'convo', jsonb_build_object('c', cv.id, 'k', cv.kind, 'ref', cv.ref, 'rt', 'mqc-' || cv.rt,
      'ti', m->>'ti', 'su', m->>'su', 'on', case when cv.kind = 'class' then true else cv.chat_on end,
      'as', cv.all_send, 'cs', public.clsdemo_cx_cansend(p_role, cv),
      'hold', case when adm or (p_role = 't' and cv.kind = 'class') then public.clsdemo_cx_holdinfo(cv) end)
      || case when coalesce(v_after, 0) = 0 and coalesce(v_before, 0) = 0 then jsonb_build_object('desc', public.clsdemo_cx_desc(cv)) else '{}'::jsonb end,
    'files', sg is not null);
end $$;

-- ---------------------------------------------------------------------
-- E3 · an admin stays an admin (phase 3's clsdemo_staff_a, with that one rule added)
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
    if coalesce(cur->>'kind', 'teacher') = 'admin' then return public.clsdemo_t_err('An admin stays an admin'); end if;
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

-- =====================================================================
--  UNDO (if ever needed): drop the *_zlive triggers; re-run clsdemo_slogin, clsdemo_plans_stamp, clsdemo_tme,
--  clsdemo_sheet_more and clsdemo_cx_fetch from the earlier files (phase-1 / phase-2 / sheet-v2), and clsdemo_staff_a from
--  clsdemo-phase3-v1.sql. clsdemo_trt can stay.
-- =====================================================================
