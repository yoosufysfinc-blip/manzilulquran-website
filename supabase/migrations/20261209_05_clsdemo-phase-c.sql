-- =====================================================================
-- clsdemo-phase-c.sql — Demo admin class sheet, Phase C (2026-12-09). DEMO ONLY (clsdemo_).
--   1 · clsdemo_csettings(p)   admin: class sheet settings (key 'classDefaults' in clsdemo_settings)
--         chat / signin   — new class sheets start with chat / student sign-in on or off
--         calDays/minutes — defaults in the + New class form
--         heldChat        — a paused or expired student's messages reach the admin only
--   2 · clsdemo_cx_hold(cv, sid)  is this student on hold for this chat (paused, or calendar / access ended)?
--       cx_send marks such a student's message meta.ao = true; cx_fetch / cx_inbox hide those from
--       everyone but the admin and the sender (the student sees it as sent).
--   3 · Individual class sheet (clsdemo_sopen): an INACTIVE sheet does not open for the student
--       (error 'inactive'); the admin's own view still opens it. Paused / expired sheets open as before.
--   4 · Batch page (clsdemo_get_batch, clsdemo_batch_signin, clsdemo_chat_b): a PAUSED student, or one
--       whose access ENDED, can still sign in and open the batch page — with no join links (hold) — and
--       chat. "Not started yet" (no_access), a paused or ended batch, and Left stay closed.
-- Safe to run more than once.
-- =====================================================================

-- ---------- 1 · settings ----------
create or replace function public.clsdemo_csettings(p jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  a   text  := coalesce(p->>'action', 'get');
  v   jsonb := case when jsonb_typeof(p->'v') = 'object' then p->'v' else '{}'::jsonb end;
  def jsonb := '{"chat": false, "signin": false, "calDays": 36, "minutes": 45, "heldChat": true}'::jsonb;
  cur jsonb; nx jsonb;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then
    return jsonb_build_object('result', 'error', 'error', 'Not signed in as an admin');
  end if;
  select value into cur from public.clsdemo_settings where key = 'classDefaults';
  cur := def || case when jsonb_typeof(cur) = 'object' then cur else '{}'::jsonb end;
  if a = 'set' then
    nx := cur;
    if v ? 'chat'     then nx := nx || jsonb_build_object('chat',     coalesce(v->>'chat', '') = 'true'); end if;
    if v ? 'signin'   then nx := nx || jsonb_build_object('signin',   coalesce(v->>'signin', '') = 'true'); end if;
    if v ? 'heldChat' then nx := nx || jsonb_build_object('heldChat', coalesce(v->>'heldChat', '') = 'true'); end if;
    if coalesce(v->>'calDays', '') ~ '^\d{1,3}$' then nx := nx || jsonb_build_object('calDays', least(40, greatest(1, (v->>'calDays')::int))); end if;
    if coalesce(v->>'minutes', '') ~ '^\d{1,3}$' then nx := nx || jsonb_build_object('minutes', least(180, greatest(15, (v->>'minutes')::int))); end if;
    if nx is distinct from cur then
      insert into public.clsdemo_settings (key, value, updated_at) values ('classDefaults', nx, now())
      on conflict (key) do update set value = excluded.value, updated_at = now();
      insert into public.clsdemo_log (kind, ref, what, by_, data)
      values ('settings', 'classDefaults', 'Class sheet settings changed', coalesce(auth.jwt()->>'email', ''), jsonb_build_object('from', cur, 'to', nx));
    end if;
    cur := nx;
  elsif a <> 'get' then
    return jsonb_build_object('result', 'error', 'error', 'Unknown action: ' || a);
  end if;
  return jsonb_build_object('result', 'success', 'v', cur);
end $$;
revoke all on function public.clsdemo_csettings(jsonb) from public, anon;
grant execute on function public.clsdemo_csettings(jsonb) to authenticated;

-- ---------- 2 · a student on hold: their messages reach the admin only ----------
create or replace function public.clsdemo_cx_hold(cv public.clsdemo_chat_convo, p_sid text)
returns boolean language plpgsql stable security definer set search_path to 'public' as $$
declare t date := public.clsdemo_s_today(); pl jsonb; e text; b jsonb; s jsonb; st jsonb;
begin
  if not coalesce((select (value->>'heldChat')::boolean from public.clsdemo_settings where key = 'classDefaults'), true) then
    return false;
  end if;
  if cv.kind = 'class' then
    select x.data into pl from public.clsdemo_e_plans() x where x.id = cv.ref and not coalesce(x.deleted, false) limit 1;
    if pl is null then return false; end if;
    if public.clsdemo_p_pause_on(pl, t) is not null then return true; end if;
    select max(to_char(cls_util_date(k.data->'Start Date')::date + greatest(coalesce(cls_util_int(k.data->'Days'), 1), 1) - 1, 'YYYY-MM-DD')) into e
      from public.clsdemo_calendars k
      join public.clsdemo_classes c on c.id = k.data->>'Class ID'
     where not k.deleted and not coalesce(c.deleted, false) and cls_util_true(k.data->'Active')
       and c.mq_id = pl->>'studentId' and coalesce(c.data->>'Course', '') = coalesce(pl->>'course', '')
       and cls_util_date(k.data->'Start Date') ~ '^\d{4}-\d{2}-\d{2}$';
    return e is not null and e < to_char(t, 'YYYY-MM-DD');
  elsif cv.kind = 'batch' then
    select data into b from public.clsdemo_batches where not deleted and data->>'Batch ID' = cv.ref limit 1;
    if b is null then return false; end if;
    select data into s from public.clsdemo_batch_roster
     where not deleted and data->>'Batch ID' = cv.ref and data->>'Student ID' = p_sid limit 1;
    if s is not null and public.clsdemo_b_rstatus(s) = 'Paused' then return true; end if;
    st := public.clsdemo_access_state(b, p_sid);
    return not coalesce((st->>'ok')::boolean, true) and coalesce(st->>'until', '') <> '';
  end if;
  return false;
end $$;
revoke all on function public.clsdemo_cx_hold(public.clsdemo_chat_convo, text) from public, anon, authenticated;

create or replace function public.clsdemo_cx_send(p_who text, p_name text, p_role text, p_email text, cv clsdemo_chat_convo, p jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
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
      if p_role not in ('a', 't') then return public.clsdemo_cx_err('cannot_send'); end if;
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
end $function$;

create or replace function public.clsdemo_cx_fetch(p_who text, p_role text, cv clsdemo_chat_convo, m jsonb, p jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  cut timestamptz := now() - interval '30 days';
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
      'as', cv.all_send, 'cs', public.clsdemo_cx_cansend(p_role, cv)),
    'files', sg is not null);
end $function$;

create or replace function public.clsdemo_cx_inbox(p_who text, p_role text, p_list jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare cut timestamptz := now() - interval '30 days'; v jsonb; r record; adm boolean := p_role = 'a';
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
                       where m.convo = cv.id and m.sender <> p_who and coalesce(m.meta->>'ao', '') <> 'true') l on l.id is not null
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
        'ti', x->>'ti', 'su', x->>'su',
        'on', case when cv.kind = 'class' then true else cv.chat_on end,
        'as', cv.all_send,
        'cs', public.clsdemo_cx_cansend(p_role, cv),
        'u', (select count(*) from public.clsdemo_chat_msg u
               where u.convo = cv.id and u.id > coalesce(rd.read_id, 0) and u.sender <> p_who
                 and u.deleted_at is null and u.created_at >= cut
                 and (adm or coalesce(u.meta->>'ao', '') <> 'true')),
        'lm', case when l.id is not null then jsonb_build_object(
                'id', l.id, 's', l.sender, 'n', l.sname, 'k', l.kind, 'b', left(l.body, 90),
                't', public.clsdemo_cx_ms(l.created_at), 'x', l.deleted_at is not null) end
      ) as j
        from jsonb_array_elements(p_list) x
        join public.clsdemo_chat_convo cv on cv.kind = x->>'k' and cv.ref = x->>'ref'
        left join public.clsdemo_chat_read rd on rd.convo = cv.id and rd.who = p_who
        left join lateral (select m.* from public.clsdemo_chat_msg m
                            where m.convo = cv.id and m.created_at >= cut
                              and (adm or coalesce(m.meta->>'ao', '') <> 'true' or m.sender = p_who)
                            order by m.id desc limit 1) l on true
    ) t;
  return jsonb_build_object('result', 'success', 'me', p_who, 'items', v,
                            'files', public.clsdemo_cx_signer() is not null);
end $function$;

-- ---------- 3 · an inactive class sheet does not open for the student ----------
create or replace function public.clsdemo_sopen(p_token text, p_session text default ''::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  c    public.clsdemo_classes;
  s    public.clsdemo_ssignin;
  out  jsonb;
  need boolean := false;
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
      out := out || jsonb_build_object('plan', clsdemo_sheet_state(c),
        'holidays', coalesce((select jsonb_agg(jsonb_build_object('from', h.data->>'from', 'to', coalesce(nullif(h.data->>'to', ''), h.data->>'from'),
                                                                  'name', coalesce(nullif(h.data->>'name', ''), 'Holiday')) order by h.data->>'from')
                                from public.clsdemo_e_holidays() h
                               where coalesce(h.data->>'from', '') ~ '^\d{4}-\d{2}-\d{2}$'
                                 and coalesce(nullif(h.data->>'to', ''), h.data->>'from') >= to_char(clsdemo_s_today() - 120, 'YYYY-MM-DD')
                                 and h.data->>'from' <= to_char(clsdemo_s_today() + 240, 'YYYY-MM-DD')), '[]'::jsonb));
    end if;
  end if;
  return out;
end $function$;

-- ---------- 4 · batch: a paused / access-ended student still opens the page (no join links) ----------
create or replace function public.clsdemo_b_view(b jsonb, s jsonb, st jsonb)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare h text := ''; v jsonb;
begin
  v := public.clsdemo_public_batch(b, s, st);
  if public.clsdemo_b_rstatus(s) = 'Paused' then h := 'paused';
  elsif not coalesce((st->>'ok')::boolean, false) and coalesce(st->>'until', '') <> '' then h := 'ended';
  end if;
  if h = '' then return v; end if;
  return v || jsonb_build_object('hold', h, 'holdUntil', coalesce(st->>'until', ''),
    'calendars', coalesce((select jsonb_agg(c || jsonb_build_object('links', '[]'::jsonb))
                             from jsonb_array_elements(case when jsonb_typeof(v->'calendars') = 'array' then v->'calendars' else '[]'::jsonb end) c), '[]'::jsonb));
end $$;
revoke all on function public.clsdemo_b_view(jsonb, jsonb, jsonb) from public, anon, authenticated;

create or replace function public.clsdemo_get_batch(p_token text default ''::text, p_session text default ''::text, p_teacher text default ''::text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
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

  st := clsdemo_access_state(b, s->>'Student ID');
  -- Phase C: paused, or access ended (model 2) → the page opens on hold (clsdemo_b_view: no join links)
  if clsdemo_b_rstatus(s) <> 'Paused' and not (st->>'ok')::boolean
     and not (cls_util_int(b->'Model') >= 2 and coalesce(st->>'until', '') <> '') then
    if cls_util_int(b->'Model') >= 2 then
      return jsonb_build_object('result', 'error', 'error', case when coalesce(st->>'until', '') = '' then 'no_access' else 'access_ended' end,
                                'until', coalesce(st->>'until', ''), 'batchName', nm);
    end if;
    return jsonb_build_object('result', 'error', 'error', 'not_paid', 'month', st->'month');
  end if;

  update public.clsdemo_batch_sessions set last_seen = now() where session_token = sess;
  return jsonb_build_object('result', 'success', 'data', clsdemo_b_view(b, s, st));
end $function$;

create or replace function public.clsdemo_chat_b(p_token text, p_session text, p jsonb default '{}'::jsonb)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare b jsonb; r public.clsdemo_batch_sessions%rowtype; s jsonb; st jsonb;
begin
  if length(coalesce(p_token, '')) < 8 then return public.clsdemo_cx_err('no_chat'); end if;
  select data into b from public.clsdemo_batches where not deleted and data->>'Share Token' = p_token limit 1;
  if b is null or coalesce(nullif(b->>'Status', ''), 'Active') <> 'Active' then return public.clsdemo_cx_err('no_chat'); end if;
  select * into r from public.clsdemo_batch_sessions where session_token = coalesce(p_session, '') and not deleted;
  if not found or r.batch_id <> (b->>'Batch ID')
     or cls_util_days_until(to_char((r.created_at at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD')) < -60 then
    return public.clsdemo_cx_err('login');
  end if;
  select data into s from public.clsdemo_batch_roster
   where not deleted and data->>'Batch ID' = r.batch_id and data->>'Student ID' = r.student_id limit 1;
  if s is null or public.clsdemo_b_rstatus(s) not in ('Active', 'Paused') then return public.clsdemo_cx_err('no_chat'); end if;
  st := public.clsdemo_access_state(b, r.student_id);
  -- Phase C: paused / access ended can still chat (their messages reach the admin only — clsdemo_cx_hold)
  if public.clsdemo_b_rstatus(s) = 'Active' and not coalesce((st->>'ok')::boolean, false)
     and not (cls_util_int(b->'Model') >= 2 and coalesce(st->>'until', '') <> '') then
    return public.clsdemo_cx_err('no_chat');
  end if;
  return public.clsdemo_cx_run('s:' || r.student_id, public.clsdemo_cx_sname(r.student_id), 's', null,
                               public.clsdemo_cx_list('s', null, r.student_id, 'batch', r.batch_id), coalesce(p, '{}'::jsonb));
end $function$;

-- clsdemo_batch_signin: the same rule at sign-in (only the part that refused paused / ended changes)
do $$
declare
  src text := pg_get_functiondef('public.clsdemo_batch_signin(text,text,text,text)'::regprocedure);
  old1 text := $o$  if clsdemo_b_rstatus(rd) = 'Paused' then
    return jsonb_build_object('result', 'error', 'error', 'paused', 'batchName', b->'Name');
  end if;
  sid := rd->>'Student ID';
  st := clsdemo_access_state(b, sid);
  if not (st->>'ok')::boolean then$o$;
  new1 text := $n$  sid := rd->>'Student ID';
  st := clsdemo_access_state(b, sid);
  -- Phase C: paused, or access ended (model 2) → signs in, the page opens on hold
  if clsdemo_b_rstatus(rd) <> 'Paused' and not (st->>'ok')::boolean
     and not (cls_util_int(b->'Model') >= 2 and coalesce(st->>'until', '') <> '') then$n$;
  old2 text := $o$'data', clsdemo_public_batch(b, rd, st));$o$;
  new2 text := $n$'data', clsdemo_b_view(b, rd, st));$n$;
begin
  if position('Phase C' in src) > 0 then return; end if;            -- already done
  if position(old1 in src) = 0 or position(old2 in src) = 0 then
    raise exception 'clsdemo_batch_signin is not the expected version — not changed';
  end if;
  execute replace(replace(src, old1, new1), old2, new2);
end $$;
