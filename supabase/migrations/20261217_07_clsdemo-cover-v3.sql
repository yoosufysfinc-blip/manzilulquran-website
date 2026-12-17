-- =====================================================================
--  clsdemo-cover-v3.sql  ·  DEMO class sheet (prefix clsdemo_)  ·  2026-12-17
--
--  A PLANNED COVER STAYS WHEN THE DAY IS MARKED LEAVE
--  Before: Leave on a day with a cover planned in the class sheet cancelled the cover (like Present / Exam).
--  Now Leave keeps it, the same as Abs-S already did — the attendance (att-exam.v2.js) writes coverBy = the
--  cover teacher on Abs-S / Leave / Abs-T of a cover day, so the day counts for the cover teacher.
--  Present on a cover day is saved by the attendance as Sub, taken by the cover teacher (it keeps the cover);
--  Present sent by anyone else, and Exa / Test without another teacher, still cancel the cover.
-- =====================================================================
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.clsdemo_att_cover_sync()'::regprocedure);
  if position('cover v3' in d) > 0 then return; end if;
  n := replace(d, $q$elsif not coalesce(new.deleted, false) and mk in ('P', 'E', 'L', 'X') then$q$,
                  $q$elsif not coalesce(new.deleted, false) and mk in ('P', 'E', 'X') then   -- cover v3: Leave keeps a planned cover$q$);
  if n = d then raise exception 'clsdemo-cover-v3: branch anchor not found'; end if;
  d := n;
  n := replace(d, $q$(x.note = 'From attendance' and not (mk = 'A' and not coalesce(new.deleted, false))))$q$,
                  $q$(x.note = 'From attendance' and not (mk in ('A', 'L') and not coalesce(new.deleted, false))))$q$);
  if n = d then raise exception 'clsdemo-cover-v3: else anchor not found'; end if;
  execute n;
end $$;
