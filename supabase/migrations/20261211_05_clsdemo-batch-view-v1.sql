-- clsdemo-batch-view-v1.sql — Demo admin class sheet only (clsdemo_). 2026-12-11.
-- The batch student's class sheet gets what the individual sheet already has:
--   teacherName  the batch teacher's name (never a phone number)
--   covers       substitute classes planned for the next 14 days: [{date, name}]
--   offDays      days from today on that the office marked "no class" / "teacher absent": [{date, status}]
-- clsdemo_b_view (used by clsdemo_get_batch and clsdemo_batch_signin for the STUDENT) adds them.
-- The teacher's ?tb= view is not changed.

create or replace function public.clsdemo_b_more(b jsonb) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object(
    'teacherName', coalesce(public.clsdemo_cx_tname(coalesce(b->>'Teacher ID', '')), ''),
    'covers', coalesce((
      select jsonb_agg(jsonb_build_object('date', to_char(s.sdate, 'YYYY-MM-DD'), 'name', coalesce(public.clsdemo_cx_tname(s.sub_id), '')) order by s.sdate)
        from public.clsdemo_bsubs s
       where s.batch_id = b->>'Batch ID' and s.status = 'planned'
         and s.sdate between public.clsdemo_ba_today() and public.clsdemo_ba_today() + 14), '[]'::jsonb),
    'offDays', coalesce((
      select jsonb_agg(jsonb_build_object('date', to_char(t.day, 'YYYY-MM-DD'), 'status', t.status) order by t.day)
        from public.clsdemo_batt t
       where t.batch_id = b->>'Batch ID' and t.status in ('off', 'absent')
         and t.day between public.clsdemo_ba_today() and public.clsdemo_ba_today() + 60), '[]'::jsonb))
$$;
revoke all on function public.clsdemo_b_more(jsonb) from public, anon, authenticated;

create or replace function public.clsdemo_b_view(b jsonb, s jsonb, st jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare h text := ''; v jsonb;
begin
  v := public.clsdemo_public_batch(b, s, st) || public.clsdemo_b_more(b);
  if public.clsdemo_b_rstatus(s) = 'Paused' then h := 'paused';
  elsif not coalesce((st->>'ok')::boolean, false) and coalesce(st->>'until', '') <> '' then h := 'ended';
  end if;
  if h = '' then return v; end if;
  return v || jsonb_build_object('hold', h, 'holdUntil', coalesce(st->>'until', ''),
    'calendars', coalesce((select jsonb_agg(c || jsonb_build_object('links', '[]'::jsonb))
                             from jsonb_array_elements(case when jsonb_typeof(v->'calendars') = 'array' then v->'calendars' else '[]'::jsonb end) c), '[]'::jsonb));
end $function$;
