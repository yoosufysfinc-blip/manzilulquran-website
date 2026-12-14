-- clsdemo-cover-v2.sql — Demo admin class sheet (clsdemo_ only), 2026-12-11
-- A COVER CLASS, for the teacher who covers, on the cover day only:
--   · the student's class chat shows in their chat list ("Cover today") with TODAY's messages only
--   · the cover view also gets the Hifz report link of the class sheet
--   · clsdemo_tsubdone: the covering teacher ticks "Class done" — the attendance gets Sub (S), taken by them;
--     the cover day or the day after; an admin mark is never overwritten; an untick works on the same day
-- Safe to run again.

-- 1 · today's cover classes as chat items (only class chats that are on)
create or replace function public.clsdemo_cx_covlist(p_tid text)
 returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(jsonb_build_object(
           'k', 'class', 'ref', a.ref, 'on', a.chat_on, 'tid', a.tid, 'sids', to_jsonb(a.sids),
           'ti', a.sname, 'su', concat_ws(' · ', 'Cover today', nullif(a.course, '')),
           'cov', true, 'since', public.clsdemo_s_today()::text || 'T00:00:00+05:30')), '[]'::jsonb)
    from public.clsdemo_cx_all() a
   where a.kind = 'class' and a.chat_on and coalesce(a.tid, '') <> coalesce(p_tid, '')
     and exists (select 1 from public.clsdemo_tsubs x
                  where x.sub_id = p_tid and x.status = 'planned' and x.plan_id = a.ref and x.sdate = public.clsdemo_s_today())
$f$;
revoke all on function public.clsdemo_cx_covlist(text) from public, anon, authenticated;

-- 2 · the teacher's chat list gets today's covers; a cover chat shows only the cover day's messages
do $m$
declare d text;
begin
  select pg_get_functiondef('public.clsdemo_chat_t(text, jsonb)'::regprocedure) into d;
  if position('/* cover v2 */' in d) = 0 then
    d := replace(d, $x$public.clsdemo_cx_list('t', tid), coalesce(p,$x$,
                    $x$public.clsdemo_cx_list('t', tid) || public.clsdemo_cx_covlist(tid) /* cover v2 */, coalesce(p,$x$);
    if position('/* cover v2 */' in d) = 0 then raise exception 'clsdemo_chat_t: the place was not found'; end if;
    execute d;
  end if;
  select pg_get_functiondef('public.clsdemo_cx_fetch(text, text, clsdemo_chat_convo, jsonb, jsonb)'::regprocedure) into d;
  if position('/* cover v2 */' in d) = 0 then
    d := replace(d, $x$cut timestamptz := now() - interval '30 days';$x$,
                    $x$cut timestamptz := greatest(now() - interval '30 days', coalesce(nullif(m->>'since', '')::timestamptz, now() - interval '30 days')); /* cover v2 */$x$);
    if position('/* cover v2 */' in d) = 0 then raise exception 'clsdemo_cx_fetch: the place was not found'; end if;
    execute d;
  end if;
  select pg_get_functiondef('public.clsdemo_cx_inbox(text, text, jsonb)'::regprocedure) into d;
  if position('/* cover v2 */' in d) = 0 then
    d := replace(d, $x$and u.deleted_at is null and u.created_at >= cut$x$,
                    $x$and u.deleted_at is null and u.created_at >= greatest(cut, coalesce(nullif(x->>'since', '')::timestamptz, cut))$x$);
    d := replace(d, $x$where m.convo = cv.id and m.created_at >= cut$x$,
                    $x$where m.convo = cv.id and m.created_at >= greatest(cut, coalesce(nullif(x->>'since', '')::timestamptz, cut))$x$);
    d := replace(d, $x$'ti', x->>'ti', 'su', x->>'su',$x$,
                    $x$'ti', x->>'ti', 'su', x->>'su', 'cov', coalesce((x->>'cov')::boolean, false) /* cover v2 */,$x$);
    if position('/* cover v2 */' in d) = 0 or position($x$greatest(cut, coalesce(nullif(x->>'since'$x$ in d) = 0 then
      raise exception 'clsdemo_cx_inbox: the places were not found';
    end if;
    execute d;
  end if;
  -- 3 · the cover view gets the Hifz report link and whether the class chat is on
  select pg_get_functiondef('public.clsdemo_tsubjoin(text, bigint)'::regprocedure) into d;
  if position('/* cover v2 */' in d) = 0 then
    d := replace(d, $x$'studyMaterial', coalesce(c.data->>'Study Material', ''),$x$,
                    $x$'studyMaterial', coalesce(c.data->>'Study Material', ''), 'hifzLink', coalesce(c.data->>'Hifz Link', ''),
    'chat', exists (select 1 from public.clsdemo_chatflags f where f.plan_id = s.plan_id and f.chat_on) /* cover v2 */,$x$);
    if position('/* cover v2 */' in d) = 0 then raise exception 'clsdemo_tsubjoin: the place was not found'; end if;
    execute d;
  end if;
end $m$;

-- 4 · the covering teacher ticks "Class done"
create or replace function public.clsdemo_tsubdone(p_session text, p_id bigint, p_undo boolean default false)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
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
    if cur is null or coalesce(cur->>'via', '') <> 'teacher-cover' or coalesce(cur->>'takenBy', '') <> tid then
      return public.clsdemo_t_err('not_yours');
    end if;
    if s.sdate <> td then return public.clsdemo_t_err('too_late'); end if;
    update public.clsdemo_att set deleted = true, updated_at = now() where id = aid;
    return jsonb_build_object('result', 'success', 'done', false);
  end if;
  if cur is not null and coalesce(cur->>'mark', '') <> '' and coalesce(cur->>'mark', '') <> 'N'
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
end $function$;
revoke all on function public.clsdemo_tsubdone(text, bigint, boolean) from public;
grant execute on function public.clsdemo_tsubdone(text, bigint, boolean) to anon, authenticated, service_role;
