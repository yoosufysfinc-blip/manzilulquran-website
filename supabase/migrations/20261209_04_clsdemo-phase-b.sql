-- =====================================================================
-- clsdemo-phase-b.sql — DEMO admin class sheet (prefix clsdemo_), 2026-12-09
-- Phase B of the batch work. Run after clsdemo-chat-v2.sql, clsdemo-step1-batchui.sql, clsdemo-batch-att.sql.
--   1 · chat list: a batch shows its teacher's name everywhere (student: "teacher · Batch group"; admin: teacher first)
--   2 · chat: the teacher and the admin can send a class invite card in a BATCH chat too
--   3 · chat: the admin is never listed among a chat's members (admin messages still say "Admin")
--   4 · batch options (admin): how class invites go — auto (chat when the batch chat is on, else WhatsApp),
--       chat, WhatsApp or both — and whether the teacher may see the students' attendance analysis
--   5 · teacher door: the own batch's Meet link, WhatsApp group, students' link, invite way and chat state;
--       a 'month' action for the teacher's calendar and, when allowed, the attendance analysis
-- =====================================================================

-- 1 ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_list(p_role text, p_tid text default null, p_sid text default null,
                                                  p_kind text default null, p_ref text default null)
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'k', a.kind, 'ref', a.ref, 'on', a.chat_on, 'tid', a.tid, 'sids', to_jsonb(a.sids),
           'ti', case
                   when a.kind = 'batch' and p_role = 's' then a.bname
                   when a.kind = 'batch' then a.ref
                   when p_role = 's' then a.tname
                   else a.sname end,
           'su', case
                   when a.kind = 'batch' and p_role = 's' then concat_ws(' · ', nullif(a.tname, ''), 'Batch group')
                   when a.kind = 'batch' and p_role = 'a' then concat_ws(' · ', coalesce(nullif(a.tname, ''), 'No teacher'), nullif(a.bname, ''))
                   when a.kind = 'batch' then a.bname
                   when p_role = 'a' then concat_ws(' · ', nullif(a.course, ''), nullif(a.tname, ''))
                   else a.course end)), '[]'::jsonb)
    from public.clsdemo_cx_all() a
   where case p_role
           when 'a' then true
           when 't' then a.tid = p_tid and a.chat_on
           else p_sid = any(a.sids) and a.chat_on end
     and (p_kind is null or a.kind = p_kind)
     and (p_ref is null or a.ref = p_ref)
$$;

-- 2 ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_send(p_who text, p_name text, p_role text, p_email text,
                                                  cv public.clsdemo_chat_convo, p jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_msg public.clsdemo_chat_msg; v_q public.clsdemo_chat_msg; v_f public.clsdemo_chat_file;
  v_cid text; v_body text; v_kind text; v_meta jsonb; v_id bigint; v_fid uuid;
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
      if p_role not in ('a', 't') then return public.clsdemo_cx_err('cannot_send'); end if;   -- class and batch chats
      v_meta := jsonb_strip_nulls(jsonb_build_object(
        'date', case when coalesce(p->'meta'->>'date', '') ~ '^\d{4}-\d{2}-\d{2}$' then p->'meta'->>'date' end,
        'time', case when coalesce(p->'meta'->>'time', '') ~ '^\d{1,2}:\d{2}$' then p->'meta'->>'time' end,
        'days', case when jsonb_typeof(p->'meta'->'days') = 'array' and jsonb_array_length(p->'meta'->'days') between 1 and 7
                     then (select jsonb_agg(left(d, 3)) from jsonb_array_elements_text(p->'meta'->'days') d) end));
      if v_meta->>'date' is null then return public.clsdemo_cx_err('bad_invite'); end if;
      v_kind := 'invite'; v_body := '';
    else
      if btrim(v_body, E' \n\r\t') = '' then return public.clsdemo_cx_err('empty'); end if;
      v_kind := 'text';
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

-- 3 · clsdemo_cx_run: the members list without the admin. The live function is changed in place (the rest stays). --
do $do$
declare src text := pg_get_functiondef('public.clsdemo_cx_run(text,text,text,text,jsonb,jsonb)'::regprocedure);
begin
  if position('Admin · hidden' in src) > 0 then
    src := replace(src, $x$    if p_role = 'a' then
      v_rows := jsonb_build_array(jsonb_build_object('w', 'a', 'n', 'Admin', 'r', 'Admin · hidden')) || v_rows;
    end if;
$x$, '');
    if position('Admin · hidden' in src) > 0 then raise exception 'cx_run: the admin member line was not found as expected'; end if;
    execute src;
  end if;
end $do$;

-- 4 ---------------------------------------------------------------------
create or replace function public.clsdemo_bopts_a(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare bid text := coalesce(p->>'batchId', ''); d jsonb; v text; me text := coalesce(public.clsdemo_t_claims()->>'email', '');
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_cx_err('Not signed in as an admin'); end if;
  select data into d from public.clsdemo_batches where id = bid and not deleted;
  if d is null then return public.clsdemo_cx_err('No such batch'); end if;
  if p ? 'inviteVia' then
    v := coalesce(p->>'inviteVia', '');
    if v not in ('auto', 'chat', 'whatsapp', 'both') then return public.clsdemo_cx_err('Unknown invite way'); end if;
    if v is distinct from coalesce(nullif(d->>'Invite Via', ''), 'auto') then
      insert into public.clsdemo_log (kind, ref, what, by_, data) values ('batch', bid, 'Class invites: ' || v, me, '{}'::jsonb);
    end if;
    d := d || jsonb_build_object('Invite Via', v);
  end if;
  if p ? 'teacherAnalysis' then
    if coalesce((p->>'teacherAnalysis')::boolean, false) is distinct from coalesce((d->>'Teacher Analysis')::boolean, false) then
      insert into public.clsdemo_log (kind, ref, what, by_, data)
      values ('batch', bid, case when coalesce((p->>'teacherAnalysis')::boolean, false) then 'Teacher sees the attendance analysis' else 'Teacher no longer sees the attendance analysis' end, me, '{}'::jsonb);
    end if;
    d := d || jsonb_build_object('Teacher Analysis', coalesce((p->>'teacherAnalysis')::boolean, false));
  end if;
  if p ? 'inviteVia' or p ? 'teacherAnalysis' then
    update public.clsdemo_batches set data = d, updated_at = cls_util_iso(), synced_at = now() where id = bid;
  end if;
  return jsonb_build_object('result', 'success', 'inviteVia', coalesce(nullif(d->>'Invite Via', ''), 'auto'),
    'teacherAnalysis', coalesce((d->>'Teacher Analysis')::boolean, false),
    'whatsapp', nullif(d->>'WhatsApp Group Link', ''), 'share', d->>'Share Token', 'meet', nullif(d->>'Meet Link', ''),
    'chatOn', coalesce((select c.chat_on from public.clsdemo_chat_convo c where c.kind = 'batch' and c.ref = bid), false));
end $$;
revoke all on function public.clsdemo_bopts_a(jsonb) from public, anon;
grant execute on function public.clsdemo_bopts_a(jsonb) to authenticated;

-- 5 ---------------------------------------------------------------------
create or replace function public.clsdemo_batt_t(p_session text, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  tid text := public.clsdemo_cx_tid(p_session); a text := coalesce(p->>'action', '');
  td date := public.clsdemo_ba_today(); d date := cls_util_asdate(p->>'date'); b jsonb; who text; r public.clsdemo_batt; j jsonb; m date; m_end date;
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
                 'meet', nullif(x.data->>'Meet Link', ''), 'wa', nullif(x.data->>'WhatsApp Group Link', ''), 'share', x.data->>'Share Token',
                 'inviteVia', coalesce(nullif(x.data->>'Invite Via', ''), 'auto'),
                 'chatOn', coalesce((select c.chat_on from public.clsdemo_chat_convo c where c.kind = 'batch' and c.ref = x.data->>'Batch ID'), false),
                 'analysis', coalesce((x.data->>'Teacher Analysis')::boolean, false),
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

  -- one month of the teacher's own batch: the class days for the calendar, and the students' attendance when the
  -- office allows it (batch setting "Teacher Analysis")
  if a = 'month' then
    if coalesce(b->>'Teacher ID', '') <> tid then return public.clsdemo_cx_err('no_access'); end if;
    m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', td)::date);
    m_end := (m + interval '1 month' - interval '1 day')::date;
    return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'), 'today', to_char(td, 'YYYY-MM-DD'),
      'days', coalesce((select jsonb_agg(public.clsdemo_ba_json(b, g::date, false) order by g)
                          from generate_series(m, m_end, interval '1 day') g
                         where public.clsdemo_ba_isday(b, g::date)
                            or exists (select 1 from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day = g::date)), '[]'::jsonb),
      'analysis', coalesce((b->>'Teacher Analysis')::boolean, false),
      'students', case when coalesce((b->>'Teacher Analysis')::boolean, false) then coalesce((
                    select jsonb_agg(jsonb_build_object('id', q.v->>'id', 'name', q.v->>'name', 'paused', (q.v->>'paused')::boolean,
                             'present', (select count(*) from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day between m and m_end and t.marks->>(q.v->>'id') = 'P'),
                             'absent',  (select count(*) from public.clsdemo_batt t where t.batch_id = b->>'Batch ID' and t.day between m and m_end and t.marks->>(q.v->>'id') = 'A'))
                             order by q.v->>'name')
                      from jsonb_array_elements(public.clsdemo_ba_roster(b->>'Batch ID', least(td, m_end))) q(v)), '[]'::jsonb) end);
  end if;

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
