-- =====================================================================
--  clsdemo-phase1-v1.sql  ·  DEMO admin class sheet (prefix clsdemo_)  ·  2026-12-15
--
--  PHASE 1 — core logic (attendance ↔ cover, chat, teacher status, holds, holidays)
--
--  D1  CHAT that was switched on but did not show: a class chat no longer needs the class's teacher
--      to have a usable teacher profile. The admin and the student always get the chat once it is on;
--      the teacher joins it only when their profile is usable (active, chat allowed). Before, a class
--      whose teacher had no profile (or was inactive) lost the chat for everyone.
--  A1  BATCH: one or the other per day. "Held" (or "No class") in the batch attendance cancels every
--      planned cover of that day (not only "From attendance" ones; the cover teacher is told by the
--      existing notice trigger), and a cover cannot be planned for a day already marked held / no class,
--      or marked Sub with another teacher (trigger clsdemo_bsubs_guard — the cover window and the batch
--      sheet both go through it).
--  A2  INDIVIDUAL: Student Absent no longer cancels a planned cover. The cover stays; when the cover
--      teacher ticks Class done the day stays "Student Absent" and records coverBy / coverAt
--      ("absent, cover teacher present"). Such a day can be counted as a Sub for the cover teacher by the
--      admin (tsubadmin 'count', att.data.coverCount) — not counted unless the admin says so.
--      A cover may be arranged for a day marked A (P / E / L still block).
--  A3  tsubadmin 'day': the attendance marks of one day, so the cover window shows them when the date
--      is picked (before Save).
--  B1  INACTIVE TEACHER: the student's sheet, the batch page and the chat show no teacher name for a
--      teacher who is inactive (teacherOff: true → "Teacher being arranged"). The teacher's own page
--      already closes (clsdemo_t_usable).
--  B3  HOLD NOTICES: when a student's class goes on hold (paused, or the calendar ended) the teacher gets
--      a notice "On hold · …"; when it continues, "Class continues · …". Checked when the teacher page
--      loads (clsdemo_tme now runs clsdemo_hold_sync first; the old body is clsdemo_tme_base, unchanged).
--      The teacher also sees the hold line in that student's chat (cx_fetch 'hold' for the teacher).
--  B7  HOLIDAYS apply to batches too. A holiday may keep some classes running: data.except = [plan IDs,
--      Batch IDs]. Batches (clsdemo_ba_isday), the batch page and the student sheet (sopen) follow it.
--
--  Safe to run again. Nothing is deleted. UNDO notes at the end.
-- =====================================================================

do $$
begin
  if to_regclass('public.clsdemo_plans') is null or to_regclass('public.clsdemo_bsubs') is null then
    raise exception 'This is not the demo class sheet project';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 0 · helpers
-- ---------------------------------------------------------------------
-- a teacher on the list who is Active (inactive or missing → false)
create or replace function public.clsdemo_t_on(p_tid text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_tid, '') <> '' and exists (
    select 1 from public.clsdemo_teachers t
     where t.id = p_tid and not coalesce(t.deleted, false) and coalesce(t.data->>'status', 'Active') = 'Active')
$$;

-- B7 · the holiday on day d for a class / batch (ref = plan ID or Batch ID); null when none, or when
-- that holiday keeps this class running (data.except)
create or replace function public.clsdemo_hol_on(d date, p_ref text)
returns jsonb language sql stable security definer set search_path = public as $$
  select h.data from public.clsdemo_holidays h
   where not h.deleted and d is not null
     and coalesce(h.data->>'from', '') ~ '^\d{4}-\d{2}-\d{2}$'
     and d >= (h.data->>'from')::date
     and d <= coalesce(nullif(h.data->>'to', ''), h.data->>'from')::date
     and not (coalesce(p_ref, '') <> '' and jsonb_typeof(h.data->'except') = 'array' and h.data->'except' ? p_ref)
   limit 1
$$;

-- ---------------------------------------------------------------------
-- D1 + B1 · the chat list
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_all()
returns table(kind text, ref text, chat_on boolean, sid text, sname text, tid text, tname text, course text, bname text, sids text[])
language sql stable security definer set search_path = public as $$
  select 'class'::text, p.id, true,
         p.data->>'studentId', public.clsdemo_cx_sname(p.data->>'studentId'),
         case when public.clsdemo_cx_tok(p.data->>'teacherId') then p.data->>'teacherId' end,                 -- phase 1: the teacher joins only when usable
         case when public.clsdemo_t_on(p.data->>'teacherId') then public.clsdemo_cx_tname(p.data->>'teacherId') else '' end,
         coalesce(p.data->>'course', ''), ''::text,
         array[p.data->>'studentId']
    from public.clsdemo_plans p
    join public.clsdemo_chatflags f on f.plan_id = p.id and f.chat_on
   where not coalesce(p.deleted, false)
     and coalesce(p.data->>'status', 'Active') = 'Active'
     and coalesce(p.data->>'studentId', '') <> ''
  union all
  select 'batch'::text, b.data->>'Batch ID', coalesce(cv.chat_on, false),
         null::text, null::text,
         case when public.clsdemo_cx_tok(b.data->>'Teacher ID') then b.data->>'Teacher ID' end,
         case when public.clsdemo_t_on(b.data->>'Teacher ID') then public.clsdemo_cx_tname(b.data->>'Teacher ID') else '' end,
         coalesce(b.data->>'Course', ''),
         coalesce(nullif(trim(b.data->>'Name'), ''), b.data->>'Batch ID'),
         coalesce((select array_agg(r.data->>'Student ID' order by r.data->>'Student Name')
                     from public.clsdemo_batch_roster r
                    where not r.deleted and r.data->>'Batch ID' = b.data->>'Batch ID'
                      and public.clsdemo_b_rstatus(r.data) = 'Active'), '{}'::text[])
    from public.clsdemo_batches b
    left join public.clsdemo_chat_convo cv on cv.kind = 'batch' and cv.ref = b.data->>'Batch ID'
   where not b.deleted and coalesce(nullif(b.data->>'Status', ''), 'Active') = 'Active'
$$;

create or replace function public.clsdemo_cx_list(p_role text, p_tid text default null, p_sid text default null, p_kind text default null, p_ref text default null)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'k', a.kind, 'ref', a.ref, 'on', a.chat_on, 'tid', a.tid, 'sids', to_jsonb(a.sids),
           'ti', case
                   when a.kind = 'batch' and p_role = 's' then a.bname
                   when a.kind = 'batch' then a.ref
                   when p_role = 's' then coalesce(nullif(a.tname, ''), 'ManzilulQuran')       -- phase 1: no teacher → the academy
                   else a.sname end,
           'su', case
                   when a.kind = 'batch' and p_role = 's' then concat_ws(' · ', nullif(a.tname, ''), 'Batch group')
                   when a.kind = 'batch' and p_role = 'a' then concat_ws(' · ', coalesce(nullif(a.tname, ''), 'No teacher'), nullif(a.bname, ''))
                   when a.kind = 'batch' then a.bname
                   when p_role = 'a' then concat_ws(' · ', nullif(a.course, ''), coalesce(nullif(a.tname, ''), 'No teacher'))
                   else a.course end)), '[]'::jsonb)
    from public.clsdemo_cx_all() a
   where case p_role
           when 'a' then true
           when 't' then a.tid = p_tid and a.chat_on
           else p_sid = any(a.sids) and a.chat_on end
     and (p_kind is null or a.kind = p_kind)
     and (p_ref is null or a.ref = p_ref)
$$;

-- B3 · the hold line also for the teacher of a class chat
create or replace function public.clsdemo_cx_fetch(p_who text, p_role text, cv clsdemo_chat_convo, m jsonb, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cut timestamptz := greatest(now() - interval '30 days', coalesce(nullif(m->>'since', '')::timestamptz, now() - interval '30 days')); /* cover v2 */
  v_after bigint := nullif(p->>'after', '')::bigint;
  v_before bigint := nullif(p->>'before', '')::bigint;
  v_lim integer := least(greatest(coalesce(nullif(p->>'limit', '')::integer, 40), 1), 100);
  v_ids bigint[]; v_max bigint; v_more boolean := false; v_msgs jsonb; v_people text[]; v_rc jsonb; v_seen jsonb;
  sg jsonb := public.clsdemo_cx_signer();
  adm boolean := p_role = 'a';
begin
  -- Phase C: an admin-only message (meta.ao) is seen by the admin and its sender only
  if coalesce(v_after, 0) > 0 then
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and id > v_after and created_at >= cut
         and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who)
      order by id limit 300) s;
  elsif coalesce(v_before, 0) > 0 then
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and id < v_before and created_at >= cut
         and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who)
      order by id desc limit v_lim) s;
  else
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and created_at >= cut
         and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who)
      order by id desc limit v_lim) s;
  end if;
  v_ids := coalesce(v_ids, '{}');
  if coalesce(v_after, 0) = 0 and array_length(v_ids, 1) is not null then
    v_more := exists (select 1 from public.clsdemo_chat_msg where convo = cv.id and id < v_ids[1] and created_at >= cut
                        and (adm or coalesce(meta->>'ao', '') <> 'true' or sender = p_who));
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
      'hold', case when adm or (p_role = 't' and cv.kind = 'class') then public.clsdemo_cx_holdinfo(cv) end),   -- Phase E · phase 1: the teacher too
    'files', sg is not null);
end $$;

-- ---------------------------------------------------------------------
-- A2 · individual: Student Absent keeps the cover
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_att_cover_sync()
returns trigger language plpgsql security definer set search_path = public as $$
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
    if was is distinct from sub and dt >= public.clsdemo_s_today() - 1
       and not (coalesce(new.data->>'via', '') = 'teacher-cover' and coalesce(new.data->>'takenBy', '') = sub) then
      select * into s from public.clsdemo_tsubs x where x.plan_id = pid and x.sdate = dt and x.status = 'planned' limit 1;
      if s.id is not null then
        perform public.clsdemo_sub_notice_r(sub, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(dt, 'YYYY-MM-DD')),
          'Cover class · ' || public.clsdemo_sub_line(s) || ' — marked by the office in the attendance.');
      end if;
    end if;
  elsif not coalesce(new.deleted, false) and coalesce(new.data->>'mark', '') in ('P', 'E', 'L') then      -- phase 1: A keeps the cover
    for s in update public.clsdemo_tsubs x set status = 'cancelled', updated_at = now()
               where x.plan_id = pid and x.sdate = dt and x.status = 'planned' returning * loop
      perform public.clsdemo_sub_notice_r(s.sub_id, null,
        'Cover cancelled · ' || public.clsdemo_sub_line(s) || ' — the office marked this day in the attendance (' || coalesce(nullif(new.data->>'status', ''), 'marked') || ').');
    end loop;
  elsif not coalesce(new.deleted, false) and coalesce(new.data->>'mark', '') = 'A' then
    null;                                                                                                 -- phase 1: the cover stays (absent, cover teacher may still come)
  else
    update public.clsdemo_tsubs set status = 'cancelled', updated_at = now()
     where plan_id = pid and sdate = dt and status = 'planned' and note = 'From attendance';
  end if;
  return null;
end $$;

create or replace function public.clsdemo_sub_json(s clsdemo_tsubs, p_full boolean)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', s.id, 'planId', s.plan_id, 'date', s.sdate, 'status', s.status, 'note', s.note,
    'teacherId', s.teacher_id, 'subId', s.sub_id,
    'teacher', coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = s.teacher_id), s.teacher_id),
    'sub',     coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = s.sub_id), s.sub_id),
    'studentId', case when p_full then pl.data->>'studentId' else null end,
    'student', case when p_full then coalesce(st.data->>'name', pl.data->>'studentId') else clsdemo_s_first(st.data->>'name') end,
    'course', coalesce(pl.data->>'course', ''), 'time', coalesce(public.clsdemo_time_on(pl.data, s.sdate), ''), 'duration', coalesce(pl.data->>'duration', ''),
    'marked', (select jsonb_build_object('status', c.data->>'status', 'takenBy', coalesce(c.data->>'takenBy', ''),
                                         'mark', coalesce(c.data->>'mark', ''),                                          -- phase 1
                                         'coverBy', coalesce(c.data->>'coverBy', ''), 'coverCount', coalesce((c.data->>'coverCount')::boolean, false))
                 from clsdemo_e_classes() c where c.data->>'planId' = s.plan_id and c.data->>'date' = to_char(s.sdate, 'YYYY-MM-DD') limit 1))
    from (select 1) one
    left join clsdemo_e_plans() pl on pl.id = s.plan_id
    left join clsdemo_e_students() st on st.id = pl.data->>'studentId'
$$;

create or replace function public.clsdemo_tsubdone(p_session text, p_id bigint, p_undo boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  tid text := public.clsdemo_t_session(p_session);
  s   public.clsdemo_tsubs;
  pl  jsonb;
  td  date := public.clsdemo_s_today();
  aid text;
  cur jsonb;
  at  text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if tid is null then return public.clsdemo_t_err('signed_out'); end if;
  select * into s from public.clsdemo_tsubs x where x.id = p_id and x.sub_id = tid and x.status = 'planned';
  if s.id is null then return public.clsdemo_t_err('no_cover'); end if;
  if s.sdate > td then return public.clsdemo_t_err('not_yet'); end if;
  if s.sdate < td - 1 then return public.clsdemo_t_err('too_late'); end if;
  select a.data into pl from public.clsdemo_plans a where a.id = s.plan_id and not a.deleted;
  if pl is null then return public.clsdemo_t_err('no_class'); end if;
  aid := s.plan_id || '-' || to_char(s.sdate, 'YYYYMMDD');
  select a.data into cur from public.clsdemo_att a where a.id = aid and not a.deleted;
  if p_undo then
    -- phase 1: an absent day keeps its A; only the cover note goes
    if cur is not null and coalesce(cur->>'mark', '') = 'A' and coalesce(cur->>'coverBy', '') = tid then
      if s.sdate <> td then return public.clsdemo_t_err('too_late'); end if;
      update public.clsdemo_att set data = data - 'coverBy' - 'coverAt' - 'coverVia' - 'coverCount', updated_at = now() where id = aid;
      return jsonb_build_object('result', 'success', 'done', false);
    end if;
    if cur is null or coalesce(cur->>'via', '') <> 'teacher-cover' or coalesce(cur->>'takenBy', '') <> tid then
      return public.clsdemo_t_err('not_yours');
    end if;
    if s.sdate <> td then return public.clsdemo_t_err('too_late'); end if;
    update public.clsdemo_att set deleted = true, updated_at = now() where id = aid;
    return jsonb_build_object('result', 'success', 'done', false);
  end if;
  -- phase 1: the student was marked absent — the day stays A, the cover teacher is recorded as present
  if cur is not null and coalesce(cur->>'mark', '') = 'A' then
    update public.clsdemo_att set data = data || jsonb_build_object('coverBy', tid, 'coverAt', at, 'coverVia', 'teacher-cover'), updated_at = now()
     where id = aid;
    return jsonb_build_object('result', 'success', 'done', true, 'absent', true, 'sub', public.clsdemo_sub_json(s, false));
  end if;
  if cur is not null and coalesce(cur->>'mark', '') <> '' and coalesce(cur->>'mark', '') <> 'N' and coalesce(cur->>'mark', '') <> 'T'
     and not (coalesce(cur->>'mark', '') = 'S' and coalesce(cur->>'takenBy', '') = tid) then
    return jsonb_build_object('result', 'error', 'error', 'already_marked', 'status', cur->>'status');
  end if;
  insert into public.clsdemo_att (id, data, deleted, updated_at)
  values (aid, coalesce(cur, '{}'::jsonb) || jsonb_build_object(
            'id', aid, 'planId', s.plan_id, 'date', to_char(s.sdate, 'YYYY-MM-DD'), 'mark', 'S', 'status', 'Substitute',
            'takenBy', tid, 'teacherId', coalesce(pl->>'teacherId', s.teacher_id), 'studentId', coalesce(pl->>'studentId', ''),
            'duration', coalesce(nullif(pl->>'duration', '')::int, 45), 'via', 'teacher-cover',
            'markedAt', at, 'markedBy', 't:' || tid), false, now())
  on conflict (id) do update set data = excluded.data, deleted = false, updated_at = now();
  return jsonb_build_object('result', 'success', 'done', true, 'sub', public.clsdemo_sub_json(s, false));
end $$;

-- ---------------------------------------------------------------------
-- A2 + A3 · the admin's covers: A no longer blocks · 'day' marks · 'count'
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_tsubadmin(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a    text := coalesce(p->>'action', '');
  pl   record;
  s    public.clsdemo_tsubs;
  d    date;
  sid  text := coalesce(p->>'subId', '');
  ntf  boolean := coalesce((p->>'notify')::boolean, true);
  subn text;
  aid  text;
begin
  if not clsdemo_t_is_admin() then return clsdemo_t_err('Not signed in as an admin'); end if;

  if a = 'list' then
    return jsonb_build_object('result', 'success', 'subs', coalesce((
      select jsonb_agg(clsdemo_sub_json(x, true) order by x.sdate, x.id) from public.clsdemo_tsubs x
       where x.sdate between coalesce(clsdemo_s_date(p->>'from'), clsdemo_s_today() - 30) and coalesce(clsdemo_s_date(p->>'to'), clsdemo_s_today() + 60)), '[]'::jsonb));
  end if;

  -- phase 1 · A3: the marks of one day — { planId: { mark, status, takenBy, coverBy } }
  if a = 'day' then
    d := clsdemo_s_date(p->>'date');
    if d is null then return clsdemo_t_err('Pick the date'); end if;
    return jsonb_build_object('result', 'success', 'date', to_char(d, 'YYYY-MM-DD'), 'marks', coalesce((
      select jsonb_object_agg(c.data->>'planId', jsonb_build_object('mark', coalesce(c.data->>'mark', ''), 'status', coalesce(c.data->>'status', ''),
               'takenBy', coalesce(c.data->>'takenBy', ''), 'coverBy', coalesce(c.data->>'coverBy', '')))
        from public.clsdemo_att c
       where not c.deleted and c.data->>'date' = to_char(d, 'YYYY-MM-DD') and coalesce(c.data->>'planId', '') <> ''
         and coalesce(c.data->>'mark', '') <> ''), '{}'::jsonb));
  end if;

  -- phase 1 · A2: count (or stop counting) an absent day with the cover teacher present as a Sub for them
  if a = 'count' then
    select * into s from public.clsdemo_tsubs x where x.id = nullif(p->>'id', '')::bigint;
    if s.id is null then return clsdemo_t_err('No such cover'); end if;
    aid := s.plan_id || '-' || to_char(s.sdate, 'YYYYMMDD');
    if not exists (select 1 from public.clsdemo_att c where c.id = aid and not c.deleted and coalesce(c.data->>'mark', '') = 'A') then
      return clsdemo_t_err('That day is not marked Student Absent');
    end if;
    update public.clsdemo_att set data = data || jsonb_build_object('coverCount', coalesce((p->>'on')::boolean, false),
        'coverBy', coalesce(nullif(data->>'coverBy', ''), s.sub_id)), updated_at = now()
     where id = aid;
    return jsonb_build_object('result', 'success', 'sub', clsdemo_sub_json(s, true));
  end if;

  if a = 'save' then
    d := clsdemo_s_date(p->>'date');
    if d is null then return clsdemo_t_err('Pick the date'); end if;
    if d < clsdemo_s_today() - 7 then return clsdemo_t_err('That day is too far back'); end if;
    select x.id, x.data into pl from clsdemo_e_plans() x where x.id = coalesce(p->>'planId', '') and clsdemo_p_running(x.data, d);
    if pl.id is null then return clsdemo_t_err('No such active class on that day'); end if;
    if clsdemo_p_pause_on(pl.data, d) is not null then return clsdemo_t_err('The class is paused that day'); end if;
    if sid = '' or not exists (select 1 from clsdemo_e_teachers() t where t.id = sid) then return clsdemo_t_err('Pick the covering teacher'); end if;
    if sid = coalesce(pl.data->>'teacherId', '') then return clsdemo_t_err('That is the class''s own teacher'); end if;
    if exists (select 1 from public.clsdemo_att a where a.id = pl.id || '-' || to_char(d, 'YYYYMMDD') and not a.deleted
                  and coalesce(a.data->>'mark', '') in ('P', 'E', 'L')) then                                    -- phase 1: A does not block
      return clsdemo_t_err('This day is already marked in the attendance (' ||
        coalesce((select nullif(a.data->>'status', '') from public.clsdemo_att a where a.id = pl.id || '-' || to_char(d, 'YYYYMMDD')), 'marked') ||
        '). Change the attendance first, then arrange the cover.');
    end if;
    select * into s from public.clsdemo_tsubs x where x.plan_id = pl.id and x.sdate = d and x.status = 'planned';
    if s.id is not null and s.sub_id <> sid and ntf then
      perform clsdemo_sub_notice(s.sub_id, 'Cover cancelled · ' || clsdemo_sub_line(s) || '. Another teacher takes this class.');
    end if;
    if s.id is null then
      insert into public.clsdemo_tsubs (plan_id, sdate, teacher_id, sub_id, note)
      values (pl.id, d, coalesce(pl.data->>'teacherId', ''), sid, left(coalesce(p->>'note', ''), 300)) returning * into s;
    else
      update public.clsdemo_tsubs x set sub_id = sid, note = left(coalesce(p->>'note', ''), 300), teacher_id = coalesce(pl.data->>'teacherId', ''), updated_at = now()
       where x.id = s.id returning * into s;
    end if;
    if ntf then
      subn := coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = sid), sid);
      perform clsdemo_sub_notice_r(sid, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(s.sdate, 'YYYY-MM-DD')), 'Cover class · ' || clsdemo_sub_line(s) ||
        '. It is in your Today on that day; Join works on that day only.' || case when s.note <> '' then ' Note: ' || s.note else '' end);
      if s.teacher_id <> '' then
        perform clsdemo_sub_notice_r(s.teacher_id, jsonb_build_object('k', 'student', 'planId', s.plan_id), 'Your class ' || clsdemo_sub_line(s) || ' is covered by ' || subn || '.');
      end if;
    end if;
    return jsonb_build_object('result', 'success', 'sub', clsdemo_sub_json(s, true),
      'subHasProfile', exists (select 1 from public.clsdemo_tprofiles pr where pr.teacher_id = sid and pr.active));
  end if;

  if a = 'cancel' then
    update public.clsdemo_tsubs x set status = 'cancelled', updated_at = now()
     where x.id = nullif(p->>'id', '')::bigint and x.status = 'planned' returning * into s;
    if s.id is null then return clsdemo_t_err('No such cover'); end if;
    if ntf then
      perform clsdemo_sub_notice(s.sub_id, 'Cover cancelled · ' || clsdemo_sub_line(s) || '.');
      if s.teacher_id <> '' then perform clsdemo_sub_notice(s.teacher_id, 'Cover cancelled for your class ' || clsdemo_sub_line(s) || '.'); end if;
    end if;
    return jsonb_build_object('result', 'success');
  end if;
  return clsdemo_t_err('Unknown action: ' || a);
end $$;

-- ---------------------------------------------------------------------
-- A1 · batch: one or the other per day
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_ba_subsync(p_bid text, d date, p_status text, p_sub text, p_teacher text, p_by text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_status = 'sub' and coalesce(p_sub, '') <> '' then
    update public.clsdemo_bsubs set sub_id = p_sub, updated_at = now()
     where batch_id = p_bid and sdate = d and status = 'planned' and sub_id is distinct from p_sub;
    if not exists (select 1 from public.clsdemo_bsubs where batch_id = p_bid and sdate = d and status = 'planned') then
      insert into public.clsdemo_bsubs (batch_id, sdate, teacher_id, sub_id, note, created_by)
      values (p_bid, d, coalesce(p_teacher, ''), p_sub, 'From attendance', p_by);
    end if;
  elsif p_status in ('held', 'off') then
    -- phase 1: the own teacher took the class (or there was no class) — every planned cover of that day goes
    update public.clsdemo_bsubs set status = 'cancelled', updated_at = now()
     where batch_id = p_bid and sdate = d and status = 'planned';
  else
    update public.clsdemo_bsubs set status = 'cancelled', updated_at = now()
     where batch_id = p_bid and sdate = d and status = 'planned' and note = 'From attendance';
  end if;
end $$;

create or replace function public.clsdemo_bsubs_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare st text; tk text;
begin
  if new.status <> 'planned' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'planned' and old.sub_id is not distinct from new.sub_id and old.sdate = new.sdate then return new; end if;
  select t.status, coalesce(t.taken_by, '') into st, tk from public.clsdemo_batt t where t.batch_id = new.batch_id and t.day = new.sdate;
  if st = 'held' then
    raise exception 'This day is already marked in the batch attendance (held by the batch''s own teacher). Change the batch attendance first, then arrange the cover.';
  elsif st = 'off' then
    raise exception 'This day is marked "No class" in the batch attendance. Change the batch attendance first, then arrange the cover.';
  elsif st = 'sub' and tk <> '' and tk <> coalesce(new.sub_id, '') then
    raise exception 'This day is already marked Sub (%) in the batch attendance. Change it there first.', coalesce(public.clsdemo_cx_tname(tk), tk);
  end if;
  return new;
end $$;
drop trigger if exists clsdemo_bsubs_guard on public.clsdemo_bsubs;
create trigger clsdemo_bsubs_guard before insert or update on public.clsdemo_bsubs
  for each row execute function public.clsdemo_bsubs_guard();

-- ---------------------------------------------------------------------
-- B7 · holidays: batches too, with the classes a holiday keeps running
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_ba_isday(b jsonb, d date)
returns boolean language sql stable security definer set search_path = public as $$
  select b is not null and d is not null
     and coalesce(nullif(b->>'Status', ''), 'Active') <> 'Ended'
     and (coalesce(b->>'Start Date', '') !~ '^\d{4}-\d{2}-\d{2}$' or d >= (b->>'Start Date')::date)
     and exists (select 1 from jsonb_array_elements_text(coalesce(public.clsdemo_b_days(b->'Days'), '[]'::jsonb)) x
                  where x = to_char(d, 'Dy'))
     and public.clsdemo_hol_on(d, b->>'Batch ID') is null                                                   -- phase 1
$$;

-- the batch page: + academy holidays (that day off for this batch) · no teacher name for an inactive teacher
create or replace function public.clsdemo_b_more(b jsonb)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'teacherName', case when public.clsdemo_t_on(b->>'Teacher ID') then coalesce(public.clsdemo_cx_tname(coalesce(b->>'Teacher ID', '')), '') else '' end,
    'teacherOff', coalesce(b->>'Teacher ID', '') <> '' and not public.clsdemo_t_on(b->>'Teacher ID'),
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
    'holidays', coalesce((
      select jsonb_agg(jsonb_build_object('from', h.data->>'from', 'to', coalesce(nullif(h.data->>'to', ''), h.data->>'from'),
                                          'name', coalesce(nullif(h.data->>'name', ''), 'Holiday')) order by h.data->>'from')
        from public.clsdemo_holidays h
       where not h.deleted and coalesce(h.data->>'from', '') ~ '^\d{4}-\d{2}-\d{2}$'
         and coalesce(nullif(h.data->>'to', ''), h.data->>'from') >= to_char(public.clsdemo_ba_today() - 120, 'YYYY-MM-DD')
         and h.data->>'from' <= to_char(public.clsdemo_ba_today() + 240, 'YYYY-MM-DD')
         and not (jsonb_typeof(h.data->'except') = 'array' and h.data->'except' ? (b->>'Batch ID'))), '[]'::jsonb),
    'timeChangedAt', coalesce(b->>'Time Changed At', ''),
    'timeWas',       coalesce(b->>'Time Was', ''),
    'smChangedAt',   coalesce(b->>'SM Changed At', ''))
$$;

-- the student's sheet: no teacher name for an inactive teacher (teacherOff → "Teacher being arranged")
create or replace function public.clsdemo_sheet_more(c clsdemo_classes)
returns jsonb language plpgsql stable security definer set search_path = public as $$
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
    'teacher', case when coalesce(pl->>'teacherId', '') = '' or not public.clsdemo_t_on(pl->>'teacherId') then ''
                    else coalesce(public.clsdemo_cx_tname(pl->>'teacherId'), '') end,
    'teacherOff', coalesce(pl->>'teacherId', '') <> '' and not public.clsdemo_t_on(pl->>'teacherId'),            -- phase 1
    'covers',  coalesce((select jsonb_agg(jsonb_build_object('date', to_char(s.sdate, 'YYYY-MM-DD'),
                                                             'name', coalesce(public.clsdemo_cx_tname(s.sub_id), '')) order by s.sdate)
                           from public.clsdemo_tsubs s
                          where s.plan_id = pid and s.status = 'planned' and s.sdate between t and t + 14), '[]'::jsonb),
    'timeChangedAt', coalesce(pl->>'timeChangedAt', ''),
    'timeWas',       coalesce(pl->>'timeWas', ''),
    'smChangedAt',   coalesce(c.data->>'SM Changed At', ''));
end $$;

-- the student's sheet: holidays without the ones that keep this class running
create or replace function public.clsdemo_sopen(p_token text, p_session text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c    public.clsdemo_classes;
  s    public.clsdemo_ssignin;
  out  jsonb;
  need boolean := false;
  pid  text;
begin
  c := clsdemo_s_class(p_token);
  if c.id is not null and clsdemo_auto_end(c) then c := clsdemo_s_class(p_token); end if;   -- the class stopped: the sheet turns off
  if c.id is not null then
    s := clsdemo_s_need(c.id);
    if s.class_id is not null then
      if coalesce(c.data->>'Status', 'Active') <> 'Active' then
        if exists (select 1 from public.clsdemo_ssessions where class_id = c.id) then
          update public.clsdemo_ssignin set epoch = epoch + 1, updated_at = now() where class_id = c.id;
          delete from public.clsdemo_ssessions where class_id = c.id;
        end if;
      elsif not clsdemo_t_is_admin() then
        need := true;
        if not clsdemo_s_ok(c.id, s.epoch, p_session) then
          return jsonb_build_object('result', 'login',
            'name',   split_part(btrim(coalesce(c.data->>'Student Name', '')), ' ', 1),
            'course', coalesce(c.data->>'Course', ''));
        end if;
        update public.clsdemo_ssessions set last_seen = now()
         where token = p_session and last_seen < now() - interval '1 hour';
      end if;
    end if;
    -- Phase C: inactive = closed for the student (the admin's own view still opens it)
    if coalesce(c.data->>'Status', 'Active') <> 'Active' and not coalesce(clsdemo_t_is_admin(), false) then
      return jsonb_build_object('result', 'error', 'error', 'inactive',
        'name', split_part(btrim(coalesce(c.data->>'Student Name', '')), ' ', 1));
    end if;
  end if;

  out := (public.clsdemo_get_class(p_token))::jsonb;
  if jsonb_typeof(out) = 'object' then
    out := out || jsonb_build_object('signin', need);
    if c.id is not null and out->>'result' = 'success' then
      pid := coalesce(clsdemo_sheet_state(c)->>'planId', '');
      out := out || jsonb_build_object('plan', clsdemo_sheet_state(c) || public.clsdemo_sheet_more(c),
        'holidays', coalesce((select jsonb_agg(jsonb_build_object('from', h.data->>'from', 'to', coalesce(nullif(h.data->>'to', ''), h.data->>'from'),
                                                                  'name', coalesce(nullif(h.data->>'name', ''), 'Holiday')) order by h.data->>'from')
                                from public.clsdemo_e_holidays() h
                               where coalesce(h.data->>'from', '') ~ '^\d{4}-\d{2}-\d{2}$'
                                 and coalesce(nullif(h.data->>'to', ''), h.data->>'from') >= to_char(clsdemo_s_today() - 120, 'YYYY-MM-DD')
                                 and h.data->>'from' <= to_char(clsdemo_s_today() + 240, 'YYYY-MM-DD')
                                 and not (pid <> '' and jsonb_typeof(h.data->'except') = 'array' and h.data->'except' ? pid)), '[]'::jsonb));   -- phase 1
    end if;
  end if;
  return out;
end $$;

-- the admin's Holidays window (Demo admin class sheet → Settings → Holidays): list · save · remove.
-- A holiday is { id, name, from, to, except: [plan IDs / Batch IDs that still have class] }. The attendance reads
-- the same table (clsdemo_holidays), so it follows on its next sync.
create or replace function public.clsdemo_holiday_a(p jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a text := coalesce(p->>'action', 'list'); hid text := coalesce(p->>'id', ''); nm text; f text; t text; ex jsonb; nid text; cur jsonb;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  if a = 'list' then
    return jsonb_build_object('result', 'success', 'today', to_char(public.clsdemo_s_today(), 'YYYY-MM-DD'), 'holidays', coalesce((
      select jsonb_agg(jsonb_build_object('id', h.id, 'name', coalesce(h.data->>'name', 'Holiday'), 'from', h.data->>'from',
               'to', coalesce(nullif(h.data->>'to', ''), h.data->>'from'),
               'except', case when jsonb_typeof(h.data->'except') = 'array' then h.data->'except' else '[]'::jsonb end) order by h.data->>'from' desc)
        from public.clsdemo_holidays h where not h.deleted), '[]'::jsonb));
  end if;
  if a = 'save' then
    nm := regexp_replace(trim(coalesce(p->>'name', '')), '\s+', ' ', 'g');
    f := coalesce(p->>'from', ''); t := coalesce(nullif(p->>'to', ''), f);
    ex := case when jsonb_typeof(p->'except') = 'array' then p->'except' else null end;
    if hid <> '' then
      select h.data into cur from public.clsdemo_holidays h where h.id = hid and not h.deleted;
      if cur is null then return public.clsdemo_t_err('That holiday was not found'); end if;
      if nm = '' then nm := coalesce(cur->>'name', 'Holiday'); end if;
      if f = '' then f := cur->>'from'; t := coalesce(nullif(p->>'to', ''), cur->>'to', f); end if;
      if ex is null then ex := case when jsonb_typeof(cur->'except') = 'array' then cur->'except' else '[]'::jsonb end; end if;
    end if;
    if length(nm) < 2 then return public.clsdemo_t_err('Give the holiday a name'); end if;
    if f !~ '^\d{4}-\d{2}-\d{2}$' or t !~ '^\d{4}-\d{2}-\d{2}$' then return public.clsdemo_t_err('Choose the days'); end if;
    if t < f then return public.clsdemo_t_err('The last day is before the first day'); end if;
    if t::date > f::date + 60 then return public.clsdemo_t_err('A holiday is at most two months long'); end if;
    ex := coalesce((select jsonb_agg(distinct x) from jsonb_array_elements_text(coalesce(ex, '[]'::jsonb)) x where x ~ '^(IPL\d+|BCH-\d+)$'), '[]'::jsonb);
    if hid = '' then
      perform pg_advisory_xact_lock(hashtext('clsdemo_holidays'));
      select 'HOL' || lpad((coalesce(max(nullif(regexp_replace(id, '\D', '', 'g'), '')::int), 0) + 1)::text, 4, '0') into nid
        from public.clsdemo_holidays where id ~ '^HOL\d+$';
      insert into public.clsdemo_holidays (id, data, deleted)
      values (nid, jsonb_build_object('id', nid, 'name', nm, 'from', f, 'to', t, 'except', ex, 'addedVia', 'class-sheet',
                                      'addedAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')), false);
      hid := nid;
    else
      update public.clsdemo_holidays set data = data || jsonb_build_object('name', nm, 'from', f, 'to', t, 'except', ex) where id = hid;
    end if;
    return jsonb_build_object('result', 'success', 'id', hid);
  end if;
  if a = 'remove' then
    update public.clsdemo_holidays set deleted = true where id = hid and not deleted;
    if not found then return public.clsdemo_t_err('That holiday was not found'); end if;
    return jsonb_build_object('result', 'success');
  end if;
  return public.clsdemo_t_err('Unknown action: ' || a);
end $$;
revoke execute on function public.clsdemo_holiday_a(jsonb) from anon, public;
grant execute on function public.clsdemo_holiday_a(jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- B3 · hold notices to the teacher
-- ---------------------------------------------------------------------
create table if not exists public.clsdemo_holdmark (
  plan_id    text primary key,
  teacher_id text not null default '',
  why        text not null,
  since      text not null default '',
  noted_at   timestamptz not null default now()
);
alter table public.clsdemo_holdmark enable row level security;
revoke all on public.clsdemo_holdmark from anon, authenticated;

-- a class on hold today: { why: 'paused', from, until } · { why: 'ended', until } · null
create or replace function public.clsdemo_p_hold(p_id text, pl jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t date := public.clsdemo_s_today(); pz jsonb; e text;
begin
  if pl is null then return null; end if;
  pz := public.clsdemo_p_pause_on(pl, t);
  if pz is not null then return jsonb_build_object('why', 'paused', 'from', coalesce(pz->>'from', ''), 'until', coalesce(pz->>'until', '')); end if;
  select max(to_char(cls_util_date(k.data->'Start Date')::date + greatest(coalesce(cls_util_int(k.data->'Days'), 1), 1) - 1, 'YYYY-MM-DD')) into e
    from public.clsdemo_calendars k
    join public.clsdemo_classes c on c.id = k.data->>'Class ID'
   where not k.deleted and not coalesce(c.deleted, false) and cls_util_true(k.data->'Active')
     and c.mq_id = pl->>'studentId' and coalesce(c.data->>'Course', '') = coalesce(pl->>'course', '')
     and cls_util_date(k.data->'Start Date') ~ '^\d{4}-\d{2}-\d{2}$';
  if e is not null and e < to_char(t, 'YYYY-MM-DD') then return jsonb_build_object('why', 'ended', 'until', e); end if;
  return null;
end $$;

-- compares each running class of the teacher with what the teacher was last told; a change → a notice
create or replace function public.clsdemo_hold_sync(p_tid text)
returns integer language plpgsql security definer set search_path = public as $$
declare r record; h jsonb; mk public.clsdemo_holdmark; n integer := 0; nm text; dd text; line text;
begin
  if coalesce(p_tid, '') = '' then return 0; end if;
  for r in select pl.id, pl.data from public.clsdemo_e_plans() pl
            where not coalesce(pl.deleted, false) and pl.data->>'teacherId' = p_tid
              and clsdemo_p_running(pl.data, clsdemo_s_today()) loop
    h := public.clsdemo_p_hold(r.id, r.data);
    select * into mk from public.clsdemo_holdmark where plan_id = r.id;
    nm := coalesce((select st.data->>'name' from public.clsdemo_e_students() st where st.id = r.data->>'studentId'), r.data->>'studentId');
    if h is not null and (mk.plan_id is null or mk.why <> h->>'why' or mk.teacher_id <> p_tid) then
      dd := case when h->>'why' = 'paused' then coalesce(h->>'from', '') else coalesce(h->>'until', '') end;
      line := case when h->>'why' = 'paused'
                   then 'class paused' || case when dd ~ '^\d{4}-\d{2}-\d{2}$' then ' from ' || to_char(dd::date, 'DD Mon') else '' end
                        || case when coalesce(h->>'until', '') ~ '^\d{4}-\d{2}-\d{2}$' then ', back ' || to_char((h->>'until')::date + 1, 'DD Mon') else '' end
                   else 'calendar ended' || case when dd ~ '^\d{4}-\d{2}-\d{2}$' then ' on ' || to_char(dd::date, 'DD Mon') else '' end end;
      perform public.clsdemo_sub_notice_r(p_tid, jsonb_build_object('k', 'student', 'planId', r.id, 'hold', h->>'why'),
        'On hold · ' || nm || ' — ' || line || '. No class for now; what the student sends in the chat reaches the office only, until the class continues.');
      insert into public.clsdemo_holdmark (plan_id, teacher_id, why, since, noted_at) values (r.id, p_tid, h->>'why', dd, now())
      on conflict (plan_id) do update set teacher_id = excluded.teacher_id, why = excluded.why, since = excluded.since, noted_at = now();
      n := n + 1;
    elsif h is null and mk.plan_id is not null then
      if mk.teacher_id = p_tid then
        perform public.clsdemo_sub_notice_r(p_tid, jsonb_build_object('k', 'student', 'planId', r.id, 'hold', 'over'),
          'Class continues · ' || nm || ' — classes go on as before. The chat is open to you again.');
        n := n + 1;
      end if;
      delete from public.clsdemo_holdmark where plan_id = r.id;
    end if;
  end loop;
  return n;
end $$;

-- the teacher page runs the check first; the old body is unchanged (renamed once)
do $$
begin
  if to_regprocedure('public.clsdemo_tme_base(text,text)') is null then
    alter function public.clsdemo_tme(text, text) rename to clsdemo_tme_base;
  end if;
end $$;
revoke execute on function public.clsdemo_tme_base(text, text) from anon, authenticated, public;

create or replace function public.clsdemo_tme(p_session text, p_month text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid text := public.clsdemo_t_session(p_session);
begin
  if tid is not null then
    begin perform public.clsdemo_hold_sync(tid); exception when others then null; end;   -- a notice must never stop the page
  end if;
  return public.clsdemo_tme_base(p_session, p_month);
end $$;
grant execute on function public.clsdemo_tme(text, text) to anon, authenticated;

-- =====================================================================
--  UNDO (if ever needed):
--   · drop trigger clsdemo_bsubs_guard on clsdemo_bsubs;
--   · drop function clsdemo_tme(text,text); alter function clsdemo_tme_base(text,text) rename to clsdemo_tme;
--     grant execute on function clsdemo_tme(text,text) to anon, authenticated;
--   · the other functions: re-run their previous versions from 20261211_07_clsdemo-sheet-v2.sql and the
--     earlier files in this folder (cx_all / cx_list / cx_fetch from chat-v2 + phase-b..e, tsubadmin /
--     tsubdone / att_cover_sync / sub_json from cover-v2 + sheet-v2, ba_subsync / ba_isday from batch-att,
--     b_more from batch-view-v1, sheet_more / sopen from sheet-more-v1 + sheet-v2).
-- =====================================================================
