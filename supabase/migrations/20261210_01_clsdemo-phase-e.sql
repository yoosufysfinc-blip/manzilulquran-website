-- =====================================================================
-- clsdemo-phase-e.sql — Demo admin class sheet (prefix clsdemo_), 2026-12-10
-- 1. Chat: a teacher's CLASS STATUS — kind 'status', meta {st: done | absent | off, date}. Teachers only; 'absent'
--    only in a class chat. The body reads like "✓ Class done · Thu, 10 Dec" so the chat lists can show it.
-- 2. Chat: the admin learns when a chat's student is on hold — convo.hold in a fetch:
--    {why: 'paused'} · {why: 'ended', until: 'YYYY-MM-DD'} · {why: 'some', names: [...]} (a batch). Admin only.
--    (What the student sends then stays admin-only — Phase C, unchanged; a renewal brings new messages to both.)
-- 3. Teacher page: each attendance mark carries its make-up day (5th item) so make-ups show there too.
-- Nothing else changes. No money here.
-- =====================================================================

-- 2 · why a chat's student is on hold (null = not on hold)
create or replace function public.clsdemo_cx_holdinfo(cv public.clsdemo_chat_convo)
returns jsonb
language plpgsql stable security definer
set search_path to 'public'
as $function$
declare t date := public.clsdemo_s_today(); pl jsonb; e text; nm jsonb;
begin
  if not coalesce((select (value->>'heldChat')::boolean from public.clsdemo_settings where key = 'classDefaults'), true) then
    return null;
  end if;
  if cv.kind = 'class' then
    select x.data into pl from public.clsdemo_e_plans() x where x.id = cv.ref and not coalesce(x.deleted, false) limit 1;
    if pl is null then return null; end if;
    if public.clsdemo_p_pause_on(pl, t) is not null then return jsonb_build_object('why', 'paused'); end if;
    select max(to_char(cls_util_date(k.data->'Start Date')::date + greatest(coalesce(cls_util_int(k.data->'Days'), 1), 1) - 1, 'YYYY-MM-DD')) into e
      from public.clsdemo_calendars k
      join public.clsdemo_classes c on c.id = k.data->>'Class ID'
     where not k.deleted and not coalesce(c.deleted, false) and cls_util_true(k.data->'Active')
       and c.mq_id = pl->>'studentId' and coalesce(c.data->>'Course', '') = coalesce(pl->>'course', '')
       and cls_util_date(k.data->'Start Date') ~ '^\d{4}-\d{2}-\d{2}$';
    if e is not null and e < to_char(t, 'YYYY-MM-DD') then return jsonb_build_object('why', 'ended', 'until', e); end if;
    return null;
  elsif cv.kind = 'batch' then
    select jsonb_agg(coalesce(nullif(r.data->>'Student Name', ''), r.data->>'Student ID') order by coalesce(r.data->>'Student Name', '')) into nm
      from public.clsdemo_batch_roster r
     where not r.deleted and r.data->>'Batch ID' = cv.ref and coalesce(r.data->>'Student ID', '') <> ''
       and public.clsdemo_cx_hold(cv, r.data->>'Student ID');
    if nm is null then return null; end if;
    return jsonb_build_object('why', 'some', 'names', nm);
  end if;
  return null;
end $function$;
revoke all on function public.clsdemo_cx_holdinfo(public.clsdemo_chat_convo) from public, anon, authenticated;

-- 1 · send: + the teacher's class status (Phase E); everything else as Phase D
create or replace function public.clsdemo_cx_send(p_who text, p_name text, p_role text, p_email text, cv clsdemo_chat_convo, p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
                     then (select jsonb_agg(left(d, 3)) from jsonb_array_elements_text(p->'meta'->'days') d) end));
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
end $function$;

-- 2 · fetch: + convo.hold for the admin (Phase E); everything else as Phase C
create or replace function public.clsdemo_cx_fetch(p_who text, p_role text, cv clsdemo_chat_convo, m jsonb, p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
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
      'as', cv.all_send, 'cs', public.clsdemo_cx_cansend(p_role, cv),
      'hold', case when adm then public.clsdemo_cx_holdinfo(cv) end),        -- Phase E
    'files', sg is not null);
end $function$;

-- 3 · the teacher page's marks carry the make-up day (5th item)
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.clsdemo_tme(text,text)'::regprocedure);
  if position('Phase E' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, $x$coalesce(c.data->>'activity', ''))$x$, ''))) / length($x$coalesce(c.data->>'activity', ''))$x$) <> 1 then
    raise exception 'clsdemo_tme: the attendance line was not found once';
  end if;
  d := replace(d, $x$coalesce(c.data->>'activity', ''))$x$, $x$coalesce(c.data->>'activity', ''), coalesce(c.data->>'makeup', '')) /* Phase E: + make-up day */$x$);
  execute d;
end $do$;
