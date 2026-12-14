-- clsdemo-sheet-more-v1.sql — Demo admin class sheet (clsdemo_ only), 2026-12-11
-- THE STUDENT'S CLASS SHEET (new layout): what the class itself says, beside the calendars.
--   clsdemo_sheet_more(c): from the student's class (the same one clsdemo_sheet_state picks) —
--     time (usual) · times (per weekday, when set) · minutes · days · teacher (name only) ·
--     covers: the substitute classes planned for the next 14 days {date, name} (name only)
--   clsdemo_sopen: its 'plan' now carries these too (sheet_state || sheet_more).
-- Nothing about attendance, fees or contacts. Safe to run again.

create or replace function public.clsdemo_sheet_more(c public.clsdemo_classes)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare
  t   date := public.clsdemo_s_today();
  pid text;
  pl  jsonb;
begin
  if c.id is null then return '{}'::jsonb; end if;
  pid := public.clsdemo_sheet_state(c)->>'planId';
  if coalesce(pid, '') = '' then return '{}'::jsonb; end if;
  select x.data into pl from public.clsdemo_e_plans() x where x.id = pid limit 1;
  if pl is null then return '{}'::jsonb; end if;
  return jsonb_build_object(
    'time',    coalesce(pl->>'time', ''),
    'times',   case when jsonb_typeof(pl->'times') = 'object' then pl->'times' else '{}'::jsonb end,
    'minutes', coalesce(nullif(pl->>'duration', '')::int, 0),
    'days',    case when jsonb_typeof(pl->'days') = 'array' then pl->'days' else '[]'::jsonb end,
    'teacher', case when coalesce(pl->>'teacherId', '') = '' then '' else coalesce(public.clsdemo_cx_tname(pl->>'teacherId'), '') end,
    'covers',  coalesce((select jsonb_agg(jsonb_build_object('date', to_char(s.sdate, 'YYYY-MM-DD'),
                                                             'name', coalesce(public.clsdemo_cx_tname(s.sub_id), '')) order by s.sdate)
                           from public.clsdemo_tsubs s
                          where s.plan_id = pid and s.status = 'planned' and s.sdate between t and t + 14), '[]'::jsonb));
end $f$;
revoke all on function public.clsdemo_sheet_more(public.clsdemo_classes) from public, anon, authenticated;

do $m$
declare d text;
begin
  select pg_get_functiondef('public.clsdemo_sopen(text, text)'::regprocedure) into d;
  if position('sheet_more' in d) = 0 then
    d := replace(d, $x$'plan', clsdemo_sheet_state(c),$x$, $x$'plan', clsdemo_sheet_state(c) || public.clsdemo_sheet_more(c),$x$);
    if position('sheet_more' in d) = 0 then raise exception 'clsdemo_sopen: the place was not found'; end if;
    execute d;
  end if;
end $m$;
