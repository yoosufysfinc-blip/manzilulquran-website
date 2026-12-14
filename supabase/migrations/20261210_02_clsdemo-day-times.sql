-- clsdemo-day-times.sql — Demo admin class sheet (clsdemo_ only), 2026-12-10
-- ANOTHER TIME ON SOME DAYS: a class keeps its time ("time": "19:00") and, for a day that differs,
-- "times": {"Fri": "19:30"} on the class (clsdemo_plans.data). Nothing else changes.
--   · clsdemo_time_on(plan, date)       the class's time on that date
--   · clsdemo_times_clean(times, days, time)   only real differences, only on class days
--   · clsdemo_new_class                 saves "times" from the New class form
--   · clsdemo_class_time                takes "times" too (left out = the old ones stay)
--   · clsdemo_tme                       the teacher page gets "times"
--   · clsdemo_sub_json / clsdemo_sub_line   a cover shows that day's time
-- Safe to run again.

create or replace function public.clsdemo_time_on(pl jsonb, d date)
 returns text language sql immutable set search_path to 'public' as $f$
  select coalesce(
    nullif(case when jsonb_typeof(pl->'times') = 'object'
                then pl->'times'->>((array['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])[extract(dow from d)::int + 1]) end, ''),
    pl->>'time', '')
$f$;

create or replace function public.clsdemo_times_clean(t jsonb, days jsonb, base text)
 returns jsonb language sql immutable set search_path to 'public' as $f$
  select coalesce(jsonb_object_agg(q.k, q.v), '{}'::jsonb) from (
    select e.key as k, e.value as v
      from jsonb_each_text(case when jsonb_typeof(t) = 'object' then t else '{}'::jsonb end) e
     where e.key = any(array['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])
       and (jsonb_typeof(days) is distinct from 'array' or days ? e.key)
       and e.value ~ '^\d{2}:\d{2}$'
       and e.value <> coalesce(base, '')) q
$f$;

revoke all on function public.clsdemo_time_on(jsonb, date) from public, anon, authenticated;
revoke all on function public.clsdemo_times_clean(jsonb, jsonb, text) from public, anon, authenticated;

-- the class time, with the days that differ
create or replace function public.clsdemo_class_time(p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  pid text := upper(trim(coalesce(p->>'planId', '')));
  tm  text := trim(coalesce(p->>'time', ''));
  who text := coalesce(nullif(p->>'by', ''), nullif(public.clsdemo_t_claims()->>'email', ''), 'Class sheet');
  at  text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  d   jsonb;
  ots jsonb;
  ts  jsonb;
  ch  jsonb := '{}'::jsonb;
begin
  if not public.clsdemo_t_is_admin() then return public.clsdemo_t_err('Not signed in as an admin'); end if;
  if tm <> '' and tm !~ '^\d{2}:\d{2}$' then return public.clsdemo_t_err('The class time is not right'); end if;
  select a.data into d from public.clsdemo_plans a where a.id = pid and not a.deleted;
  if not found then return public.clsdemo_t_err('That class was not found'); end if;
  ots := public.clsdemo_times_clean(d->'times', d->'days', coalesce(d->>'time', ''));
  ts  := public.clsdemo_times_clean(case when p ? 'times' then p->'times' else d->'times' end, d->'days', tm);
  if coalesce(d->>'time', '') = tm and ots = ts then
    return jsonb_build_object('result', 'success', 'planId', pid, 'classTime', tm, 'times', ts, 'same', true);
  end if;
  if coalesce(d->>'time', '') <> tm then ch := ch || jsonb_build_object('time', jsonb_build_array(coalesce(d->>'time', ''), tm)); end if;
  if ots <> ts then ch := ch || jsonb_build_object('times', jsonb_build_array(ots, ts)); end if;
  update public.clsdemo_plans a
     set data = a.data || jsonb_build_object('time', tm, 'times', ts, 'updatedAt', at,
                'history', coalesce(case when jsonb_typeof(a.data->'history') = 'array' then a.data->'history' end, '[]'::jsonb)
                  || jsonb_build_array(jsonb_build_object('at', at, 'by', who, 'via', 'class-sheet', 'what', 'changed class time',
                       'changes', ch)))
   where a.id = pid;
  if tm = '' then
    update public.clsdemo_classes x set data = x.data || '{"Class Time":""}'::jsonb, updated_at = now()
     where not coalesce(x.deleted, false) and upper(coalesce(x.mq_id, '')) = upper(d->>'studentId');
  end if;
  return jsonb_build_object('result', 'success', 'planId', pid, 'classTime', tm, 'times', ts);
end $function$;

-- a cover: that day's time
create or replace function public.clsdemo_sub_json(s clsdemo_tsubs, p_full boolean)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select jsonb_build_object(
    'id', s.id, 'planId', s.plan_id, 'date', s.sdate, 'status', s.status, 'note', s.note,
    'teacherId', s.teacher_id, 'subId', s.sub_id,
    'teacher', coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = s.teacher_id), s.teacher_id),
    'sub',     coalesce((select t.data->>'name' from clsdemo_e_teachers() t where t.id = s.sub_id), s.sub_id),
    'studentId', case when p_full then pl.data->>'studentId' else null end,
    'student', case when p_full then coalesce(st.data->>'name', pl.data->>'studentId') else clsdemo_s_first(st.data->>'name') end,
    'course', coalesce(pl.data->>'course', ''), 'time', coalesce(public.clsdemo_time_on(pl.data, s.sdate), ''), 'duration', coalesce(pl.data->>'duration', ''),
    'marked', (select jsonb_build_object('status', c.data->>'status', 'takenBy', coalesce(c.data->>'takenBy', ''))
                 from clsdemo_e_classes() c where c.data->>'planId' = s.plan_id and c.data->>'date' = to_char(s.sdate, 'YYYY-MM-DD') limit 1))
    from (select 1) one
    left join clsdemo_e_plans() pl on pl.id = s.plan_id
    left join clsdemo_e_students() st on st.id = pl.data->>'studentId'
$function$;

create or replace function public.clsdemo_sub_line(s clsdemo_tsubs)
 returns text
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select to_char(s.sdate, 'Dy DD Mon') ||
         case when coalesce(public.clsdemo_time_on(pl.data, s.sdate), '') <> '' then ' · ' || public.clsdemo_time_on(pl.data, s.sdate) else '' end ||
         ' · ' || coalesce(clsdemo_s_first(st.data->>'name'), '') ||
         case when coalesce(pl.data->>'course', '') <> '' then ' (' || (pl.data->>'course') || ')' else '' end
    from (select 1) one
    left join clsdemo_e_plans() pl on pl.id = s.plan_id
    left join clsdemo_e_students() st on st.id = pl.data->>'studentId'
$function$;

-- New class saves "times"; the teacher page gets "times"
do $m$
declare d text;
begin
  select pg_get_functiondef('public.clsdemo_new_class(jsonb)'::regprocedure) into d;
  if position('/* day times */' in d) = 0 then
    d := replace(d, $x$'language', lang, 'time', coalesce(pl->>'time', ''),$x$,
                    $x$'language', lang, 'time', coalesce(pl->>'time', ''), 'times', public.clsdemo_times_clean(pl->'times', days, coalesce(pl->>'time', '')) /* day times */,$x$);
    if position('/* day times */' in d) = 0 then raise exception 'clsdemo_new_class: the place for times was not found'; end if;
    execute d;
  end if;
  select pg_get_functiondef('public.clsdemo_tme(text, text)'::regprocedure) into d;
  if position('/* day times */' in d) = 0 then
    d := replace(d, $x$'time',     coalesce(pl.data->>'time', ''),$x$,
                    $x$'time',     coalesce(pl.data->>'time', ''), 'times', coalesce(case when jsonb_typeof(pl.data->'times') = 'object' then pl.data->'times' end, '{}'::jsonb) /* day times */,$x$);
    if position('/* day times */' in d) = 0 then raise exception 'clsdemo_tme: the place for times was not found'; end if;
    execute d;
  end if;
end $m$;
