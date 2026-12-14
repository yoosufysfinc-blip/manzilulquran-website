-- clsdemo-bteach-v1.sql — Demo admin class sheet (clsdemo_ only), 2026-12-11
-- BATCH TEACHERS' MONTH, for the attendance page (Sheet → Batches → Teachers). Read only, admin only.
--   One row per teacher who has a batch or took / missed a batch class that month; for every day the batch
--   classes that teacher had: held (their own batch), sub (they took another teacher's batch), absent (teacher
--   absent on their own batch), off (no class), '' (a class day not marked yet / coming), cov (a cover planned for them).
--   Built from clsdemo_batt (the batch attendance the teachers and the admin mark), the batches' days, clsdemo_bsubs.
-- Safe to run again.

create or replace function public.clsdemo_bteach_a(p jsonb default '{}'::jsonb)
 returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare
  m date; m_end date; td date := public.clsdemo_ba_today(); items jsonb; teachers jsonb; batches jsonb;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_cx_err('Not signed in as an admin'); end if;
  m := coalesce(to_date(nullif(p->>'month', '') || '-01', 'YYYY-MM-DD'), date_trunc('month', td)::date);
  m_end := (m + interval '1 month' - interval '1 day')::date;

  with bs as (
    select x.data as b, x.data->>'Batch ID' as bid, coalesce(x.data->>'Teacher ID', '') as tid
      from public.clsdemo_batches x
     where not x.deleted and coalesce(nullif(x.data->>'Status', ''), 'Active') <> 'Ended'
  ), rec as (                                   -- what was marked
    select t.batch_id as bid, t.day, coalesce(t.status, '') as st, coalesce(t.teacher_id, '') as owner, nullif(t.taken_by, '') as taker
      from public.clsdemo_batt t where t.day between m and m_end
  ), sched as (                                 -- class days with nothing marked yet
    select bs.bid, g::date as day, bs.tid as owner
      from bs, generate_series(m, m_end, interval '1 day') g
     where bs.tid <> '' and public.clsdemo_ba_isday(bs.b, g::date)
       and not exists (select 1 from rec r where r.bid = bs.bid and r.day = g::date and r.st <> '')
  ), cov as (                                   -- covers planned (not yet marked)
    select x.batch_id as bid, x.sdate as day, x.sub_id as sub, x.teacher_id as owner
      from public.clsdemo_bsubs x
     where x.status = 'planned' and x.sdate between m and m_end
       and not exists (select 1 from rec r where r.bid = x.batch_id and r.day = x.sdate and r.st <> '')
  ), it as (
    select coalesce(r.taker, r.owner) as t, r.bid, r.day, case when r.st = 'held' and r.taker is not null and r.taker <> r.owner then 'sub' else r.st end as s
      from rec r where r.st in ('held', 'sub') and coalesce(r.taker, r.owner) <> ''
    union all
    select r.owner, r.bid, r.day, case when r.st = 'sub' then 'covered' else r.st end
      from rec r where r.st in ('absent', 'off', 'sub') and r.owner <> ''
    union all
    select s.owner, s.bid, s.day, case when exists (select 1 from cov c where c.bid = s.bid and c.day = s.day) then 'covered' else '' end
      from sched s
    union all
    select c.sub, c.bid, c.day, 'cov' from cov c where coalesce(c.sub, '') <> ''
  )
  select coalesce(jsonb_agg(jsonb_build_object('t', it.t, 'b', it.bid, 'd', to_char(it.day, 'YYYY-MM-DD'), 's', it.s) order by it.day, it.bid), '[]'::jsonb),
         coalesce((select jsonb_agg(jsonb_build_object('id', z.t, 'name', public.clsdemo_cx_tname(z.t),
                     'batches', (select coalesce(jsonb_agg(bs.bid order by bs.bid), '[]'::jsonb) from bs where bs.tid = z.t)) order by public.clsdemo_cx_tname(z.t))
                   from (select distinct t from it union select tid from bs where tid <> '') z), '[]'::jsonb),
         coalesce((select jsonb_agg(jsonb_build_object('batchId', bs.bid, 'name', coalesce(bs.b->>'Name', ''), 'teacherId', bs.tid) order by bs.bid) from bs), '[]'::jsonb)
    into items, teachers, batches
    from it;

  return jsonb_build_object('result', 'success', 'month', to_char(m, 'YYYY-MM'), 'today', to_char(td, 'YYYY-MM-DD'),
                            'teachers', teachers, 'batches', batches, 'items', items);
end $f$;
revoke all on function public.clsdemo_bteach_a(jsonb) from public, anon;
grant execute on function public.clsdemo_bteach_a(jsonb) to authenticated, service_role;
