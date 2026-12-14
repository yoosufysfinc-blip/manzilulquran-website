-- =====================================================================
-- clsdemo-phase-d.sql — Demo admin class sheet, Phase D (2026-12-09). DEMO ONLY (clsdemo_).
-- The teacher's Access switches (Join button, Send invites, Study material, Attendance) now hold on the
-- SERVER too — before, only the teacher page hid them (Chat was already enforced).
--   clsdemo_t_can(tid, key)  the teacher's switch (a missing key counts as on; no profile = off)
--   clsdemo_tme      the share token only with Join or Invites on; study material / Hifz link only with
--                    Study material on; attendance marks (and last month's "past" list) only with Attendance on.
--                    sheet.linked = true tells the page a class sheet exists even when the token is held back.
--   clsdemo_tsheet   none of Join / Invites / Study material → no_access; Join off → no join links;
--                    Study material off → no books, no Hifz link.
--   clsdemo_cx_send  a teacher's invite card needs Send invites.
--   clsdemo_batt_t   'list': Meet link (and the batch's teacher token) only with Join; WhatsApp group and
--                    share token only with Invites; a cover's Meet link only with Join.
-- Safe to run more than once.
-- =====================================================================

create or replace function public.clsdemo_t_can(p_tid text, p_k text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select coalesce((select coalesce((pr.perms->>p_k)::boolean, true)
                     from public.clsdemo_tprofiles pr where pr.teacher_id = p_tid), false)
$$;
revoke all on function public.clsdemo_t_can(text, text) from public, anon, authenticated;

create or replace function public.clsdemo_tme(p_session text, p_month text default ''::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  tid   text := clsdemo_t_session(p_session);
  mon   text := case when coalesce(p_month, '') ~ '^\d{4}-\d{2}$' then p_month else to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM') end;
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
           'time',     coalesce(pl.data->>'time', ''),
           'duration', coalesce(pl.data->>'duration', ''),
           'startDate', coalesce(pl.data->>'startDate', ''),
           'status',   coalesce(pl.data->>'status', 'Active'),
           'endDate',  coalesce(pl.data->>'endDate', ''),
           'pauses',   coalesce(pl.data->'pauses', '[]'::jsonb),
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
     and pl.data->>'teacherId' = tid
     and clsdemo_p_running(pl.data, clsdemo_s_today());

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

    select coalesce(jsonb_agg(jsonb_build_array(c.data->>'planId', c.data->>'date', c.data->>'status', coalesce(c.data->>'activity', ''))), '[]'::jsonb)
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
end $function$;

create or replace function public.clsdemo_tsheet(p_session text, p_plan text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  tid text := clsdemo_t_session(p_session);
  c   public.clsdemo_classes;
  out jsonb;
  cj boolean; ci boolean; cm boolean;
begin
  if tid is null then return clsdemo_t_err('signed_out'); end if;
  if not exists (select 1 from clsdemo_e_plans() pl where pl.id = p_plan and pl.data->>'teacherId' = tid
                   and coalesce(pl.data->>'status', 'Active') = 'Active') then
    return clsdemo_t_err('not_your_class');
  end if;
  -- Phase D: the Access switches
  cj := clsdemo_t_can(tid, 'join'); ci := clsdemo_t_can(tid, 'invite'); cm := clsdemo_t_can(tid, 'material');
  if not (cj or ci or cm) then return clsdemo_t_err('no_access'); end if;
  c := clsdemo_plan_sheet(p_plan);
  if c.id is null then return clsdemo_t_err('no_sheet'); end if;
  out := (public.clsdemo_get_class(c.data->>'Share Token'))::jsonb;
  if jsonb_typeof(out) = 'object' then
    if out->>'result' = 'success' and jsonb_typeof(out->'data') = 'object' then
      if not cj then
        out := jsonb_set(out, '{data,calendars}', coalesce((select jsonb_agg(k || jsonb_build_object('links', '[]'::jsonb))
                 from jsonb_array_elements(case when jsonb_typeof(out->'data'->'calendars') = 'array' then out->'data'->'calendars' else '[]'::jsonb end) k), '[]'::jsonb));
      end if;
      if not cm then
        out := jsonb_set(jsonb_set(out, '{data,studyMaterial}', '""'::jsonb), '{data,hifzLink}', '""'::jsonb);
      end if;
    end if;
    if cj or ci then out := out || jsonb_build_object('token', c.data->>'Share Token'); end if;
  end if;
  return out;
end $function$;

-- a teacher's invite card needs Send invites (class and batch chats)
do $$
declare
  src text := pg_get_functiondef('public.clsdemo_cx_send(text,text,text,text,clsdemo_chat_convo,jsonb)'::regprocedure);
  old1 text := $o$      if p_role not in ('a', 't') then return public.clsdemo_cx_err('cannot_send'); end if;$o$;
  new1 text := $n$      if p_role not in ('a', 't') then return public.clsdemo_cx_err('cannot_send'); end if;
      -- Phase D: a teacher needs Send invites
      if p_role = 't' and not public.clsdemo_t_can(substr(p_who, 3), 'invite') then return public.clsdemo_cx_err('no_access'); end if;$n$;
begin
  if position('Phase D' in src) > 0 then return; end if;
  if position(old1 in src) = 0 then raise exception 'clsdemo_cx_send is not the expected version — not changed'; end if;
  execute replace(src, old1, new1);
end $$;

-- batch list: links only with the matching switch
do $$
declare
  src text := pg_get_functiondef('public.clsdemo_batt_t(text,jsonb)'::regprocedure);
  old1 text := $o$                 'tb', x.data->>'Teacher Token',
                 'meet', nullif(x.data->>'Meet Link', ''), 'wa', nullif(x.data->>'WhatsApp Group Link', ''), 'share', x.data->>'Share Token',$o$;
  new1 text := $n$                 -- Phase D: links only with the matching Access switch
                 'tb', case when public.clsdemo_t_can(tid, 'join') then x.data->>'Teacher Token' end,
                 'meet', case when public.clsdemo_t_can(tid, 'join') then nullif(x.data->>'Meet Link', '') end,
                 'wa', case when public.clsdemo_t_can(tid, 'invite') then nullif(x.data->>'WhatsApp Group Link', '') end,
                 'share', case when public.clsdemo_t_can(tid, 'invite') then x.data->>'Share Token' end,$n$;
  old2 text := $o$'meet', case when s.sdate between td - 1 and td then public.clsdemo_ba_batch(s.batch_id)->>'Meet Link' end)$o$;
  new2 text := $n$'meet', case when s.sdate between td - 1 and td and public.clsdemo_t_can(tid, 'join') then public.clsdemo_ba_batch(s.batch_id)->>'Meet Link' end)$n$;
begin
  if position('Phase D' in src) > 0 then return; end if;
  if position(old1 in src) = 0 or position(old2 in src) = 0 then
    raise exception 'clsdemo_batt_t is not the expected version — not changed';
  end if;
  execute replace(replace(src, old1, new1), old2, new2);
end $$;
