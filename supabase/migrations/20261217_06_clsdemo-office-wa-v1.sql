-- =====================================================================
--  clsdemo-office-wa-v1.sql  ·  DEMO class sheet (prefix clsdemo_)  ·  2026-12-17
--
--  THE ACADEMY'S WHATSAPP ON THE STUDENT'S CLASS SHEET
--  The student's class sheet has a WhatsApp button at the top that opens a chat with the academy. Its number is
--  the "Office WhatsApp number" in the admin's Settings (clsdemo_settings 'classDefaults' → officeWa), the same
--  number the teachers' pages use; 917025070415 when none is set. Only that one public number is returned.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.clsdemo_office_wa()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object('result', 'success', 'officeWa', coalesce(nullif(regexp_replace(coalesce(
           (select case when jsonb_typeof(s.value) = 'object' then s.value->>'officeWa' end
              from public.clsdemo_settings s where s.key = 'classDefaults'), ''), '\D', '', 'g'), ''), '917025070415'))
$function$;

revoke all on function public.clsdemo_office_wa() from public;
grant execute on function public.clsdemo_office_wa() to anon, authenticated;
