-- =====================================================================
--  clsdemo-phase2-v1.sql  ·  DEMO admin class sheet (prefix clsdemo_)  ·  2026-12-15
--
--  PHASE 2 — cover v3, extra meeting links, future teacher changes
--
--  A4  COVER OPTIONS (clsdemo_tsubs.link, .block_own): a cover may carry its own Meet link — the cover teacher's
--      Join (tsubjoin) and the student's Join that day use it — and "the own teacher can't join that day"
--      (default on; the own teacher's chat stays). tsubadmin 'save' takes link / blockOwn, 'opts' changes them on
--      any planned cover (also one made from the attendance). Both teachers' notices say so.
--  A6  EXTRA MEETING INVITE: the admin's class invite may carry its own link (meta.link, https only) and be hidden
--      from the class's teacher (meta.nt) — the teacher's chat never fetches it, counts it or shows it last.
--  B5  A TEACHER CHANGE FROM A LATER DAY: until that day the class stays with the old teacher (teacherLog) — their
--      teacher page, the chat, the student's sheet and new covers follow the teacher ON THE DAY
--      (clsdemo_p_tnow). The new teacher sees the student from the change day on, marked "Starts <day>" before it
--      (tme: startsOn); the old one sees "Moving on <day>" (leavingOn). tme also gives 'since' (for "NEW").
--
--  Safe to run again. Nothing is deleted. Needs clsdemo-phase1-v1.sql.
-- =====================================================================

do $$
begin
  if to_regprocedure('public.clsdemo_tme_base(text,text)') is null then
    raise exception 'Run clsdemo-phase1-v1.sql first';
  end if;
end $$;

alter table public.clsdemo_tsubs add column if not exists link text not null default '';
alter table public.clsdemo_tsubs add column if not exists block_own boolean not null default true;

-- B5 · the class's teacher on day d: a change from a later day keeps the earlier teacher (teacherLog) until then
create or replace function public.clsdemo_p_tnow(pd jsonb, d date default null)
returns text language sql stable security definer set search_path = public as $$
  select case
    when coalesce(pd->>'teacherChangedFrom', '') ~ '^\d{4}-\d{2}-\d{2}$'
     and (pd->>'teacherChangedFrom')::date > coalesce(d, public.clsdemo_s_today())
     and jsonb_typeof(pd->'teacherLog') = 'array'
    then coalesce((select e->>'teacherId' from jsonb_array_elements(pd->'teacherLog') e
                    where coalesce(e->>'until', '') ~ '^\d{4}-\d{2}-\d{2}$' and (e->>'until')::date >= coalesce(d, public.clsdemo_s_today())
                      and coalesce(e->>'teacherId', '') <> ''
                    order by (e->>'until')::date limit 1), coalesce(pd->>'teacherId', ''))
    else coalesce(pd->>'teacherId', '') end
$$;

create or replace function public.clsdemo_sub_json(s clsdemo_tsubs, p_full boolean)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', s.id, 'planId', s.plan_id, 'date', s.sdate, 'status', s.status, 'note', s.note,
    'teacherId', s.teacher_id, 'subId', s.sub_id,
    'link', case when p_full then coalesce(s.link, '') else '' end, 'blockOwn', coalesce(s.block_own, true),   -- phase 2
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
  lk   text := btrim(coalesce(p->>'link', ''));
  bo   boolean := coalesce((p->>'blockOwn')::boolean, true);
begin
  if lk <> '' and lk !~* '^https://\S+$' then return clsdemo_t_err('The extra link should start with https://'); end if;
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

  -- phase 2 · A4: a cover's extra Meet link and "own teacher can't join that day"
  if a = 'opts' then
    update public.clsdemo_tsubs x set link = lk, block_own = bo, updated_at = now()
     where x.id = nullif(p->>'id', '')::bigint and x.status = 'planned' returning * into s;
    if s.id is null then return clsdemo_t_err('No such cover'); end if;
    if lk <> '' and s.sdate >= clsdemo_s_today() then
      perform clsdemo_sub_notice_r(s.sub_id, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(s.sdate, 'YYYY-MM-DD')),
        'Cover class · ' || clsdemo_sub_line(s) || ' — the office set a separate Meet link for it. Join from your Today on that day.');
    end if;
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
    if sid = clsdemo_p_tnow(pl.data, d) then return clsdemo_t_err('That is the class''s own teacher'); end if;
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
      insert into public.clsdemo_tsubs (plan_id, sdate, teacher_id, sub_id, note, link, block_own)
      values (pl.id, d, clsdemo_p_tnow(pl.data, d), sid, left(coalesce(p->>'note', ''), 300), lk, bo) returning * into s;
    else
      update public.clsdemo_tsubs x set sub_id = sid, note = left(coalesce(p->>'note', ''), 300), teacher_id = clsdemo_p_tnow(pl.data, d), link = lk, block_own = bo, updated_at = now()
       where x.id = s.id returning * into s;
    end if;
    if ntf then
      subn := coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = sid), sid);
      perform clsdemo_sub_notice_r(sid, jsonb_build_object('k', 'cover', 'id', s.id, 'date', to_char(s.sdate, 'YYYY-MM-DD')), 'Cover class · ' || clsdemo_sub_line(s) ||
        '. It is in your Today on that day; Join works on that day only.' || case when lk <> '' then ' A separate Meet link is set for it.' else '' end || case when s.note <> '' then ' Note: ' || s.note else '' end);
      if s.teacher_id <> '' then
        perform clsdemo_sub_notice_r(s.teacher_id, jsonb_build_object('k', 'student', 'planId', s.plan_id), 'Your class ' || clsdemo_sub_line(s) || ' is covered by ' || subn || '.' ||
          case when bo then ' Your Join is closed for that day; the chat stays open.' else '' end);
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

create or replace function public.clsdemo_cx_all()
returns table(kind text, ref text, chat_on boolean, sid text, sname text, tid text, tname text, course text, bname text, sids text[])
language sql stable security definer set search_path = public as $$
  select 'class'::text, p.id, true,
         p.data->>'studentId', public.clsdemo_cx_sname(p.data->>'studentId'),
         case when public.clsdemo_cx_tok(public.clsdemo_p_tnow(p.data)) then public.clsdemo_p_tnow(p.data) end,          -- phase 2: the teacher on today
         case when public.clsdemo_t_on(public.clsdemo_p_tnow(p.data)) then public.clsdemo_cx_tname(public.clsdemo_p_tnow(p.data)) else '' end,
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
      'hold', case when adm or (p_role = 't' and cv.kind = 'class') then public.clsdemo_cx_holdinfo(cv) end),   -- Phase E · phase 1: the teacher too
    'files', sg is not null);
end $$;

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
    'teacher', case when public.clsdemo_p_tnow(pl) = '' or not public.clsdemo_t_on(public.clsdemo_p_tnow(pl)) then ''
                    else coalesce(public.clsdemo_cx_tname(public.clsdemo_p_tnow(pl)), '') end,
    'teacherOff', public.clsdemo_p_tnow(pl) <> '' and not public.clsdemo_t_on(public.clsdemo_p_tnow(pl)),            -- phase 1 · 2: the teacher on today
    'teacherNext', case when coalesce(pl->>'teacherChangedFrom', '') > to_char(t, 'YYYY-MM-DD') and public.clsdemo_t_on(pl->>'teacherId')
                        then jsonb_build_object('name', public.clsdemo_cx_tname(pl->>'teacherId'), 'from', pl->>'teacherChangedFrom') end,
    'covers',  coalesce((select jsonb_agg(jsonb_build_object('date', to_char(s.sdate, 'YYYY-MM-DD'),
                                                             'name', coalesce(public.clsdemo_cx_tname(s.sub_id), ''), 'link', coalesce(s.link, '')) order by s.sdate)
                           from public.clsdemo_tsubs s
                          where s.plan_id = pid and s.status = 'planned' and s.sdate between t and t + 14), '[]'::jsonb),
    'timeChangedAt', coalesce(pl->>'timeChangedAt', ''),
    'timeWas',       coalesce(pl->>'timeWas', ''),
    'smChangedAt',   coalesce(c.data->>'SM Changed At', ''));
end $$;

-- A4 · the cover teacher's Join: the cover's own link first
create or replace function public.clsdemo_tsubjoin(p_session text, p_id bigint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  tid  text := clsdemo_t_session(p_session);
  s    public.clsdemo_tsubs;
  c    public.clsdemo_classes;
  lk   text;
begin
  if tid is null then return clsdemo_t_err('signed_out'); end if;
  select * into s from public.clsdemo_tsubs x where x.id = p_id and x.sub_id = tid and x.status = 'planned';
  if s.id is null then return clsdemo_t_err('no_cover'); end if;
  if s.sdate <> clsdemo_s_today() then return clsdemo_t_err('not_today'); end if;
  if exists (select 1 from clsdemo_e_plans() x where x.id = s.plan_id and (clsdemo_p_pause_on(x.data, s.sdate) is not null or not clsdemo_p_running(x.data, s.sdate))) then
    return clsdemo_t_err('paused');
  end if;
  c := clsdemo_plan_sheet(s.plan_id);
  if c.id is null then return clsdemo_t_err('no_sheet'); end if;
  lk := coalesce(nullif(s.link, ''), clsdemo_day_link(c.data->>'Share Token', s.sdate));      -- phase 2
  return jsonb_build_object('result', 'success', 'link', coalesce(lk, ''), 'ownLink', coalesce(s.link, '') <> '',
    'studyMaterial', coalesce(c.data->>'Study Material', ''), 'hifzLink', coalesce(c.data->>'Hifz Link', ''),
    'chat', exists (select 1 from public.clsdemo_chatflags f where f.plan_id = s.plan_id and f.chat_on) /* cover v2 */, 'sub', clsdemo_sub_json(s, false));
end $$;

-- A6 · an admin invite with its own link, hidden from the teacher if asked
create or replace function public.clsdemo_cx_send(p_who text, p_name text, p_role text, p_email text, cv clsdemo_chat_convo, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_msg public.clsdemo_chat_msg; v_q public.clsdemo_chat_msg; v_f public.clsdemo_chat_file;
  v_cid text; v_body text; v_kind text; v_meta jsonb; v_id bigint; v_fid uuid; v_st text; v_day date;
begin
  if not public.clsdemo_cx_cansend(p_role, cv) then return public.clsdemo_cx_err('cannot_send'); end if;
  v_cid := nullif(left(coalesce(p->>'cid', ''), 40), '');
  if v_cid is not null then
    select * into v_msg from public.clsdemo_chat_msg where convo = cv.id and sender = p_who and cid = v_cid;
  end if;
  if v_msg.id is null then
    v_body := left(coalesce(p->>'b', ''), 4000);
    begin v_fid := nullif(p->>'f', '')::uuid; exception when others then v_fid := null; end;
    if v_fid is not null then
      select * into v_f from public.clsdemo_chat_file
       where id = v_fid and convo = cv.id and owner = p_who and status = 'pending' for update;
      if v_f.id is null then return public.clsdemo_cx_err('no_file'); end if;
      v_kind := v_f.kind;
    elsif coalesce(p->>'k', '') = 'invite' then
      if p_role not in ('a', 't') then return public.clsdemo_cx_err('cannot_send'); end if;
      -- Phase D: a teacher needs Send invites
      if p_role = 't' and not public.clsdemo_t_can(substr(p_who, 3), 'invite') then return public.clsdemo_cx_err('no_access'); end if;
      v_meta := jsonb_strip_nulls(jsonb_build_object(
        'date', case when coalesce(p->'meta'->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' then p->'meta'->>'date' end,
        'time', case when coalesce(p->'meta'->>'time', '') ~ '^\d{1,2}:\d{2}$' then p->'meta'->>'time' end,
        'days', case when jsonb_typeof(p->'meta'->'days') = 'array' and jsonb_array_length(p->'meta'->'days') between 1 and 7
                     then (select jsonb_agg(left(d, 3)) from jsonb_array_elements_text(p->'meta'->'days') d) end,
        -- phase 2 · A6: the admin's extra meeting — its own link, and (if asked) not shown to the teacher
        'link', case when p_role = 'a' and coalesce(p->'meta'->>'link', '') ~* '^https://\S+$' then left(p->'meta'->>'link', 500) end,
        'nt',   case when p_role = 'a' and cv.kind = 'class' and coalesce((p->'meta'->>'nt')::boolean, false) then true end,
        'note', case when p_role = 'a' and coalesce(p->'meta'->>'note', '') <> '' then left(p->'meta'->>'note', 200) end));
      if v_meta->>'date' is null then return public.clsdemo_cx_err('bad_invite'); end if;
      v_kind := 'invite'; v_body := '';
    elsif coalesce(p->>'k', '') = 'status' then
      -- Phase E: the teacher's class status for today (or yesterday)
      if p_role <> 't' then return public.clsdemo_cx_err('cannot_send'); end if;
      v_st := coalesce(p->'meta'->>'st', '');
      if v_st not in ('done', 'absent', 'off') or (v_st = 'absent' and cv.kind <> 'class') then return public.clsdemo_cx_err('bad_status'); end if;
      v_day := public.clsdemo_s_today();
      if coalesce(p->'meta'->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' and (p->'meta'->>'date')::date between v_day - 1 and v_day then
        v_day := (p->'meta'->>'date')::date;
      end if;
      v_kind := 'status';
      v_meta := jsonb_build_object('st', v_st, 'date', to_char(v_day, 'YYYY-MM-DD'));
      v_body := case v_st when 'done' then '✓ Class done' when 'absent' then '✕ Student didn''t join' else '✕ No class today' end
                || ' · ' || to_char(v_day, 'Dy, FMDD Mon');
    else
      if btrim(v_body, E' \n\r\t') = '' then return public.clsdemo_cx_err('empty'); end if;
      v_kind := 'text';
    end if;
    -- Phase C: a student on hold (paused / calendar or access ended) — the admin only sees it
    if p_role = 's' and public.clsdemo_cx_hold(cv, substr(p_who, 3)) then
      v_meta := coalesce(v_meta, '{}'::jsonb) || '{"ao": true}'::jsonb;
    end if;
    v_id := nullif(p->>'r', '')::bigint;
    if v_id is not null and not exists (select 1 from public.clsdemo_chat_msg where id = v_id and convo = cv.id) then
      v_id := null;
    end if;
    insert into public.clsdemo_chat_msg (convo, sender, sname, kind, body, reply_to, file, cid, by_email, meta)
    values (cv.id, p_who, p_name, v_kind, v_body, v_id, v_f.id, v_cid, case when p_role = 'a' then p_email end, v_meta)
    returning * into v_msg;
    if v_f.id is not null then
      update public.clsdemo_chat_file set status = 'ready', msg_id = v_msg.id where id = v_f.id returning * into v_f;
    end if;
    perform public.clsdemo_cx_mark(cv.id, cv.rt, p_who, v_msg.id, v_msg.id);
  else
    select * into v_f from public.clsdemo_chat_file where id = v_msg.file;
  end if;
  select * into v_q from public.clsdemo_chat_msg where id = v_msg.reply_to and convo = cv.id;
  return jsonb_build_object('result', 'success',
    'm', public.clsdemo_cx_mj(v_msg, v_q, v_f, public.clsdemo_cx_signer(), p_role));
end $$;

create or replace function public.clsdemo_cx_inbox(p_who text, p_role text, p_list jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare cut timestamptz := now() - interval '30 days'; v jsonb; r record; adm boolean := p_role = 'a'; tch boolean := p_role = 't';
begin
  insert into public.clsdemo_chat_convo (kind, ref)
  select x->>'k', x->>'ref' from jsonb_array_elements(p_list) x
  on conflict (kind, ref) do nothing;

  if p_role <> 'a' then
    for r in
      select cv.id, cv.rt, l.id as last_id
        from jsonb_array_elements(p_list) x
        join public.clsdemo_chat_convo cv on cv.kind = x->>'k' and cv.ref = x->>'ref'
        join lateral (select max(m.id) as id from public.clsdemo_chat_msg m
                       where m.convo = cv.id and m.sender <> p_who and coalesce(m.meta->>'ao', '') <> 'true'
                         and not (tch and coalesce(m.meta->>'nt', '') = 'true')) l on l.id is not null
        left join public.clsdemo_chat_read rd on rd.convo = cv.id and rd.who = p_who
       where coalesce(rd.dlv_id, 0) < l.id
    loop
      perform public.clsdemo_cx_mark(r.id, r.rt, p_who, 0, r.last_id);
    end loop;
  end if;

  select coalesce(jsonb_agg(j order by lid desc nulls last, j->>'ti'), '[]'::jsonb) into v
    from (
      select l.id as lid, jsonb_build_object(
        'c', cv.id, 'k', cv.kind, 'ref', cv.ref, 'rt', 'mqc-' || cv.rt,
        'ti', x->>'ti', 'su', x->>'su', 'cov', coalesce((x->>'cov')::boolean, false) /* cover v2 */,
        'on', case when cv.kind = 'class' then true else cv.chat_on end,
        'as', cv.all_send,
        'cs', public.clsdemo_cx_cansend(p_role, cv),
        'u', (select count(*) from public.clsdemo_chat_msg u
               where u.convo = cv.id and u.id > coalesce(rd.read_id, 0) and u.sender <> p_who
                 and u.deleted_at is null and u.created_at >= greatest(cut, coalesce(nullif(x->>'since', '')::timestamptz, cut))
                 and (adm or coalesce(u.meta->>'ao', '') <> 'true')
                 and not (tch and coalesce(u.meta->>'nt', '') = 'true')),                      -- phase 2
        'lm', case when l.id is not null then jsonb_build_object(
                'id', l.id, 's', l.sender, 'n', l.sname, 'k', l.kind, 'b', left(l.body, 90),
                't', public.clsdemo_cx_ms(l.created_at), 'x', l.deleted_at is not null) end
      ) as j
        from jsonb_array_elements(p_list) x
        join public.clsdemo_chat_convo cv on cv.kind = x->>'k' and cv.ref = x->>'ref'
        left join public.clsdemo_chat_read rd on rd.convo = cv.id and rd.who = p_who
        left join lateral (select m.* from public.clsdemo_chat_msg m
                            where m.convo = cv.id and m.created_at >= greatest(cut, coalesce(nullif(x->>'since', '')::timestamptz, cut))
                              and (adm or coalesce(m.meta->>'ao', '') <> 'true' or m.sender = p_who)
                              and not (tch and coalesce(m.meta->>'nt', '') = 'true')
                            order by m.id desc limit 1) l on true
    ) t;
  return jsonb_build_object('result', 'success', 'me', p_who, 'items', v,
                            'files', public.clsdemo_cx_signer() is not null);
end $$;

-- B5 · the teacher page: a class whose teacher changes on a later day stays with the old teacher until then
--      ("leavingOn"), and shows to the new teacher marked "startsOn"; 'since' = the day the class became theirs
create or replace function public.clsdemo_tme_base(p_session text, p_month text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  tid   text := clsdemo_t_session(p_session);
  mon   text := case when coalesce(p_month, '') ~ '^\d{4}-\d{2}$' then p_month else to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM') end;
  td    date := clsdemo_s_today();
  t     jsonb;
  pr    public.clsdemo_tprofiles;
  plans jsonb;
  att   jsonb;
  past  jsonb;
  cj boolean; ci boolean; cm boolean; ca boolean;
begin
  if tid is null then return clsdemo_t_err('signed_out'); end if;
  t := clsdemo_t_teacher(tid);
  select * into pr from public.clsdemo_tprofiles where teacher_id = tid;
  -- Phase D: the Access switches hold here too
  cj := clsdemo_t_can(tid, 'join'); ci := clsdemo_t_can(tid, 'invite');
  cm := clsdemo_t_can(tid, 'material'); ca := clsdemo_t_can(tid, 'att');

  select coalesce(jsonb_agg(jsonb_build_object(
           'planId',   pl.id,
           'studentId', pl.data->>'studentId',
           'student',  coalesce(st.data->>'name', pl.data->>'studentId'),
           'course',   pl.data->>'course',
           'days',     coalesce(pl.data->'days', '[]'::jsonb),
           'time',     coalesce(pl.data->>'time', ''), 'times', coalesce(case when jsonb_typeof(pl.data->'times') = 'object' then pl.data->'times' end, '{}'::jsonb) /* day times */,
           'duration', coalesce(pl.data->>'duration', ''),
           'startDate', coalesce(pl.data->>'startDate', ''),
           'status',   coalesce(pl.data->>'status', 'Active'),
           'endDate',  coalesce(pl.data->>'endDate', ''),
           'pauses',   coalesce(pl.data->'pauses', '[]'::jsonb),
           -- phase 2 · B5 / B6
           'startsOn', case when pl.data->>'teacherId' = tid and coalesce(pl.data->>'teacherChangedFrom', '') > to_char(td, 'YYYY-MM-DD') then pl.data->>'teacherChangedFrom' end,
           'leavingOn', case when pl.data->>'teacherId' <> tid then nullif(pl.data->>'teacherChangedFrom', '') end,
           'since',    case when pl.data->>'teacherId' = tid then coalesce(nullif(pl.data->>'teacherChangedFrom', ''), pl.data->>'startDate', '') else coalesce(pl.data->>'startDate', '') end,
           'sheet',    cs.j) order by coalesce(pl.data->>'time', ''), pl.id), '[]'::jsonb)
    into plans
    from public.clsdemo_e_plans() pl
    left join public.clsdemo_e_students() st on st.id = pl.data->>'studentId' and not coalesce(st.deleted, false)
    left join lateral (
      select jsonb_build_object('linked', true,
                                'token', case when cj or ci then c.data->>'Share Token' end,
                                'studyMaterial', case when cm then c.data->>'Study Material' else '' end,
                                'hifzLink', case when cm then c.data->>'Hifz Link' else '' end,
                                'classTime', c.data->>'Class Time',
                                'course', c.data->>'Course') as j
        from public.clsdemo_classes c
       where not coalesce(c.deleted, false) and c.mq_id = pl.data->>'studentId'
         and coalesce(c.data->>'Status', 'Active') = 'Active'
       order by (c.data->>'Course' = pl.data->>'course') desc nulls last, c.updated_at desc nulls last
       limit 1) cs on true
   where not coalesce(pl.deleted, false)
     and (pl.data->>'teacherId' = tid or clsdemo_p_tnow(pl.data, td) = tid)                          -- phase 2
     and clsdemo_p_running(pl.data, td);

  if ca then
    select coalesce(jsonb_agg(jsonb_build_object(
             'planId', pl.id, 'studentId', pl.data->>'studentId',
             'student', coalesce(st.data->>'name', pl.data->>'studentId'), 'course', pl.data->>'course',
             'why', case when coalesce(pl.data->>'teacherId', '') <> tid then 'moved' else 'ended' end,
             'since', case when coalesce(pl.data->>'teacherId', '') <> tid then coalesce(pl.data->>'teacherChangedFrom', '') else coalesce(pl.data->>'endDate', '') end,
             'held', (select count(*) from public.clsdemo_e_classes() c
                       where not coalesce(c.deleted, false) and c.data->>'planId' = pl.id and c.data->>'date' like mon || '-%'
                         and coalesce(nullif(c.data->>'teacherId', ''), pl.data->>'teacherId') = tid
                         and c.data->>'status' in ('Completed', 'Substitute')))
             order by coalesce(st.data->>'name', pl.id)), '[]'::jsonb)
      into past
      from public.clsdemo_e_plans() pl
      left join public.clsdemo_e_students() st on st.id = pl.data->>'studentId' and not coalesce(st.deleted, false)
     where not coalesce(pl.deleted, false)
       and pl.id not in (select x->>'planId' from jsonb_array_elements(plans) x)
       and exists (select 1 from public.clsdemo_e_classes() c
                    where not coalesce(c.deleted, false) and c.data->>'planId' = pl.id and c.data->>'date' like mon || '-%'
                      and coalesce(nullif(c.data->>'teacherId', ''), pl.data->>'teacherId') = tid);

    select coalesce(jsonb_agg(jsonb_build_array(c.data->>'planId', c.data->>'date', c.data->>'status', coalesce(c.data->>'activity', ''), coalesce(c.data->>'makeup', '')) /* Phase E: + make-up day */), '[]'::jsonb)
      into att
      from public.clsdemo_e_classes() c
      join public.clsdemo_e_plans() pl on pl.id = c.data->>'planId'
     where not coalesce(c.deleted, false)
       and c.data->>'date' like mon || '-%'
       and coalesce(nullif(c.data->>'teacherId', ''), pl.data->>'teacherId') = tid
       and (c.data->>'planId' in (select x->>'planId' from jsonb_array_elements(plans) x)
         or c.data->>'planId' in (select x->>'planId' from jsonb_array_elements(past) x));
  else
    past := '[]'::jsonb; att := '[]'::jsonb;
  end if;

  return jsonb_build_object('result', 'success', 'month', mon,
    'teacher', jsonb_build_object('id', tid, 'name', coalesce(t->>'name', tid)),
    'perms', pr.perms, 'plans', plans, 'past', past, 'attendance', att,
    'notes', clsdemo_t_notes_json(tid), 'unseen', clsdemo_t_unseen(tid, 't'),
    'avail', coalesce((select v.data || jsonb_build_object('updatedAt', v.updated_at) from public.clsdemo_tavail v where v.teacher_id = tid), 'null'::jsonb));
end $$;
revoke execute on function public.clsdemo_tme_base(text, text) from anon, authenticated, public;

-- B5 · a mark records the teacher of that day (a change from a later day keeps the earlier teacher's marks theirs)
create or replace function public.clsdemo_att_tday()
returns trigger language plpgsql security definer set search_path = public as $$
declare pl jsonb; tn text;
begin
  if coalesce(new.data->>'planId', '') = '' or coalesce(new.data->>'date', '') !~ '^\d{4}-\d{2}-\d{2}$' then return new; end if;
  select x.data into pl from public.clsdemo_plans x where x.id = new.data->>'planId';
  if pl is null or coalesce(pl->>'teacherChangedFrom', '') <= new.data->>'date' then return new; end if;
  tn := public.clsdemo_p_tnow(pl, (new.data->>'date')::date);
  if tn <> '' and tn is distinct from new.data->>'teacherId' then
    new.data := new.data || jsonb_build_object('teacherId', tn);
  end if;
  return new;
end $$;
drop trigger if exists clsdemo_att_tday on public.clsdemo_att;
create trigger clsdemo_att_tday before insert or update on public.clsdemo_att
  for each row execute function public.clsdemo_att_tday();

-- =====================================================================
--  UNDO (if ever needed): drop trigger clsdemo_att_tday on clsdemo_att; the functions: re-run them from
--  20261215_01_clsdemo-phase1-v1.sql (tsubadmin, sub_json, cx_all, cx_fetch, sheet_more), the earlier files
--  (tsubjoin: cover-v2; cx_send / cx_inbox: phase-e; tme_base = the old clsdemo_tme body from sheet-v2).
--  The two new tsubs columns can stay (unused).
-- =====================================================================
