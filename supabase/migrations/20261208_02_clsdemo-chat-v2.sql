-- =====================================================================
-- DEMO CHAT v2  (prefix clsdemo_)
--
-- WhatsApp-style chat for the Demo admin class sheet.
--   * class chat  : one per class (plan) with chat switched on
--                   members = the student + the teacher + Admin (hidden)
--   * batch group : one per active batch, switched on by the admin
--                   members = active students + the batch teacher + Admin
-- Text, read/delivered state and file details live here. File bytes live
-- in Cloudflare R2 (bucket in clsdemo_chat_cfg); this database signs a
-- short link for each upload/download after checking who is asking.
-- Messages and files are kept 30 days (clsdemo_chat_purge, nightly).
-- Realtime: every new/deleted message is announced on the conversation's
-- topic (mqc-<rt>) and on the admin topic (mqa-<admin_rt>); the payload
-- is only an id, the text itself is always fetched through these checks.
--
-- The old chat (clsdemo_chat, clsdemo_schat, clsdemo_tchat, ...) is left
-- untouched so the pages already online keep working until the switch.
-- For the live sheet: replace clsdemo_ with cls_, and set the bucket /
-- prefix rows in cls_chat_cfg.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1 · SETTINGS AND TABLES
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_rand(n integer default 18) returns text
language sql volatile set search_path = public, extensions as $$
  select translate(encode(gen_random_bytes(n), 'base64'), '+/=', '-_')
$$;

create table if not exists public.clsdemo_chat_cfg (k text primary key, v text not null);
insert into public.clsdemo_chat_cfg (k, v) values
  ('bucket', 'mq-chat-demo'),     -- R2 bucket for this sheet
  ('prefix', 'demo'),             -- first part of every file path
  ('admin_rt', public.clsdemo_cx_rand()),
  ('sign_len', '1'),              -- 1 = upload links also lock the file size
  ('get_cache', '1'),             -- 1 = download links ask the browser to cache
  ('last_purge', '')
on conflict (k) do nothing;

create table if not exists public.clsdemo_chat_convo (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('class', 'batch')),
  ref        text not null,                       -- plan id / Batch ID
  rt         text not null unique default public.clsdemo_cx_rand(),
  chat_on    boolean not null default false,      -- batch switch (class chats use clsdemo_chatflags)
  all_send   boolean not null default true,       -- batch: students may send
  set_by     text,
  set_at     timestamptz,
  created_at timestamptz not null default now(),
  unique (kind, ref)
);

create table if not exists public.clsdemo_chat_file (
  id         uuid primary key default gen_random_uuid(),
  convo      uuid not null references public.clsdemo_chat_convo(id) on delete cascade,
  owner      text not null,
  key        text not null unique,                -- path inside the bucket
  kind       text not null,
  mime       text not null,
  size       bigint not null,
  name       text not null default '',
  meta       jsonb not null default '{}'::jsonb,  -- w, h, dur, wave, th (tiny preview)
  status     text not null default 'pending',     -- pending until the message is sent
  msg_id     bigint,
  created_at timestamptz not null default now()
);
create index if not exists clsdemo_chat_file_owner on public.clsdemo_chat_file (owner, created_at);
create index if not exists clsdemo_chat_file_age on public.clsdemo_chat_file (created_at);

create table if not exists public.clsdemo_chat_msg (
  id         bigint generated always as identity primary key,
  convo      uuid not null references public.clsdemo_chat_convo(id) on delete cascade,
  sender     text not null,                       -- 'a' | 't:<teacher id>' | 's:<student id>'
  sname      text not null default '',
  kind       text not null default 'text',
  body       text not null default '',
  reply_to   bigint,
  file       uuid,
  cid        text,                                -- the sender's own id, makes re-sends safe
  meta       jsonb,                               -- invite card: date, time, days
  by_email   text,                                -- which admin account sent it (admin only)
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by text
);
alter table public.clsdemo_chat_msg add column if not exists meta jsonb;
create index if not exists clsdemo_chat_msg_convo on public.clsdemo_chat_msg (convo, id);
create index if not exists clsdemo_chat_msg_age on public.clsdemo_chat_msg (created_at);
create unique index if not exists clsdemo_chat_msg_cid on public.clsdemo_chat_msg (convo, sender, cid) where cid is not null;

create table if not exists public.clsdemo_chat_read (
  convo   uuid not null references public.clsdemo_chat_convo(id) on delete cascade,
  who     text not null,
  read_id bigint not null default 0,
  dlv_id  bigint not null default 0,
  at      timestamptz not null default now(),
  primary key (convo, who)
);

create table if not exists public.clsdemo_chat_lastseen (who text primary key, at timestamptz not null default now());

alter table public.clsdemo_chat_cfg      enable row level security;
alter table public.clsdemo_chat_convo    enable row level security;
alter table public.clsdemo_chat_file     enable row level security;
alter table public.clsdemo_chat_msg      enable row level security;
alter table public.clsdemo_chat_read     enable row level security;
alter table public.clsdemo_chat_lastseen enable row level security;
revoke all on public.clsdemo_chat_cfg, public.clsdemo_chat_convo, public.clsdemo_chat_file,
              public.clsdemo_chat_msg, public.clsdemo_chat_read, public.clsdemo_chat_lastseen
  from anon, authenticated;

-- ---------------------------------------------------------------------
-- 2 · SMALL HELPERS
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_err(e text) returns jsonb
language sql immutable as $$ select jsonb_build_object('result', 'error', 'error', e) $$;

create or replace function public.clsdemo_cx_ms(t timestamptz) returns bigint
language sql immutable as $$ select (extract(epoch from t) * 1000)::bigint $$;

create or replace function public.clsdemo_cx_tname(p_tid text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select nullif(trim(data->>'name'), '') from public.clsdemo_teachers where id = p_tid), p_tid)
$$;

create or replace function public.clsdemo_cx_sname(p_sid text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select nullif(trim(data->>'name'), '') from public.clsdemo_students where id = p_sid and not coalesce(deleted, false)),
    (select nullif(trim(data->>'Student Name'), '') from public.clsdemo_batch_roster where data->>'Student ID' = p_sid and not deleted limit 1),
    (select nullif(trim(data->>'Student Name'), '') from public.clsdemo_classes where mq_id = p_sid and not coalesce(deleted, false) limit 1),
    p_sid)
$$;

-- may this teacher chat at all? (same rule the old chat used)
create or replace function public.clsdemo_cx_tok(p_tid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.clsdemo_tprofiles pr
      join public.clsdemo_teachers t on t.id = pr.teacher_id and not coalesce(t.deleted, false)
     where pr.teacher_id = p_tid and pr.active
       and coalesce(t.data->>'status', 'Active') = 'Active'
       and coalesce((pr.perms->>'chat')::boolean, false))
$$;

-- RFC 3986 encoding for the signed links
create or replace function public.clsdemo_cx_uenc(s text) returns text
language plpgsql immutable as $$
declare b bytea := convert_to(coalesce(s, ''), 'UTF8'); r text := ''; i integer; c integer;
begin
  for i in 0 .. length(b) - 1 loop
    c := get_byte(b, i);
    if (c between 48 and 57) or (c between 65 and 90) or (c between 97 and 122) or c in (45, 46, 95, 126) then
      r := r || chr(c);
    else
      r := r || '%' || upper(lpad(to_hex(c), 2, '0'));
    end if;
  end loop;
  return r;
end $$;

-- a realtime signal never stops the work around it
create or replace function public.clsdemo_cx_rt(p_topic text, p_event text, p_payload jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform realtime.send(p_payload, p_event, p_topic, false);
exception when others then null;
end $$;

-- ---------------------------------------------------------------------
-- 3 · SIGNED LINKS FOR R2 (AWS Signature V4, query style)
-- The keys sit in Supabase Vault: mq_chat_r2_key_id, mq_chat_r2_secret,
-- mq_chat_r2_account. Until they are saved, files stay switched off.
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_signer() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare kid text; sec text; acct text;
begin
  begin
    select max(decrypted_secret) filter (where name = 'mq_chat_r2_key_id'),
           max(decrypted_secret) filter (where name = 'mq_chat_r2_secret'),
           max(decrypted_secret) filter (where name = 'mq_chat_r2_account')
      into kid, sec, acct
      from vault.decrypted_secrets
     where name in ('mq_chat_r2_key_id', 'mq_chat_r2_secret', 'mq_chat_r2_account');
  exception when others then return null;
  end;
  -- the account id alone, even if the whole endpoint was pasted
  acct := regexp_replace(lower(trim(coalesce(acct, ''))), '^https?://', '');
  acct := regexp_replace(acct, '\.r2\.cloudflarestorage\.com.*$', '');
  acct := regexp_replace(acct, '[/?#].*$', '');
  if coalesce(trim(kid), '') = '' or coalesce(trim(sec), '') = '' or acct = '' then return null; end if;
  return jsonb_build_object(
    'kid', trim(kid), 'sec', trim(sec), 'host', acct || '.r2.cloudflarestorage.com',
    'bucket', (select v from public.clsdemo_chat_cfg where k = 'bucket'),
    'len', coalesce((select v from public.clsdemo_chat_cfg where k = 'sign_len'), '1'),
    'cache', coalesce((select v from public.clsdemo_chat_cfg where k = 'get_cache'), '1'));
end $$;

create or replace function public.clsdemo_cx_sign(
  sg jsonb, p_method text, p_key text, p_expires integer,
  p_ctype text default null, p_len bigint default null, p_disp text default null,
  p_cache text default null, p_at timestamptz default now()
) returns text
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  host text; amzdate text; ds text; scope text; uri text; q text; ch text := ''; sh text := '';
  creq text; sts text; k bytea;
begin
  if sg is null then return null; end if;
  host    := sg->>'host';
  amzdate := to_char(p_at at time zone 'UTC', 'YYYYMMDD"T"HH24MISS"Z"');
  ds      := left(amzdate, 8);
  scope   := ds || '/auto/s3/aws4_request';
  uri     := '/' || (sg->>'bucket') || '/' || replace(public.clsdemo_cx_uenc(p_key), '%2F', '/');
  if p_len is not null then ch := ch || 'content-length:' || p_len || E'\n'; sh := sh || 'content-length;'; end if;
  if p_ctype is not null then ch := ch || 'content-type:' || p_ctype || E'\n'; sh := sh || 'content-type;'; end if;
  ch := ch || 'host:' || host || E'\n'; sh := sh || 'host';
  q := 'X-Amz-Algorithm=AWS4-HMAC-SHA256'
    || '&X-Amz-Credential=' || public.clsdemo_cx_uenc((sg->>'kid') || '/' || scope)
    || '&X-Amz-Date=' || amzdate
    || '&X-Amz-Expires=' || p_expires
    || '&X-Amz-SignedHeaders=' || public.clsdemo_cx_uenc(sh);
  if p_cache is not null then q := q || '&response-cache-control=' || public.clsdemo_cx_uenc(p_cache); end if;
  if p_disp is not null then q := q || '&response-content-disposition=' || public.clsdemo_cx_uenc(p_disp); end if;
  creq := p_method || E'\n' || uri || E'\n' || q || E'\n' || ch || E'\n' || sh || E'\n' || 'UNSIGNED-PAYLOAD';
  sts  := 'AWS4-HMAC-SHA256' || E'\n' || amzdate || E'\n' || scope || E'\n' || encode(digest(convert_to(creq, 'UTF8'), 'sha256'), 'hex');
  k := hmac(convert_to(ds, 'UTF8'), convert_to('AWS4' || (sg->>'sec'), 'UTF8'), 'sha256');
  k := hmac(convert_to('auto', 'UTF8'), k, 'sha256');
  k := hmac(convert_to('s3', 'UTF8'), k, 'sha256');
  k := hmac(convert_to('aws4_request', 'UTF8'), k, 'sha256');
  return 'https://' || host || uri || '?' || q || '&X-Amz-Signature=' || encode(hmac(convert_to(sts, 'UTF8'), k, 'sha256'), 'hex');
end $$;

-- download link: the same link for 6 hours, so the browser can reuse what it already has
create or replace function public.clsdemo_cx_geturl(sg jsonb, f public.clsdemo_chat_file) returns text
language plpgsql stable security definer set search_path = public as $$
declare d text; nm text;
begin
  if sg is null or f.id is null then return null; end if;
  if f.kind in ('pdf', 'doc') then
    nm := coalesce(nullif(f.name, ''), 'file');
    d := case when f.kind = 'pdf' then 'inline' else 'attachment' end
      || '; filename="' || regexp_replace(nm, '[^A-Za-z0-9._ -]', '_', 'g') || '"'
      || '; filename*=UTF-8''''' || public.clsdemo_cx_uenc(nm);
  end if;
  return public.clsdemo_cx_sign(sg, 'GET', f.key, 43200, null, null, d,
    case when sg->>'cache' = '1' then 'private, max-age=21600' end,
    date_bin('6 hours', now(), timestamptz '2000-01-01 00:00:00+00'));
end $$;

-- allowed file types: kind + mime -> file extension (null = not allowed)
create or replace function public.clsdemo_cx_ext(p_kind text, p_mime text) returns text
language sql immutable as $$
  select case p_kind
    when 'image' then case p_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp' when 'image/gif' then 'gif' end
    when 'video' then case p_mime when 'video/mp4' then 'mp4' when 'video/webm' then 'webm' when 'video/quicktime' then 'mov' when 'video/3gpp' then '3gp' end
    when 'voice' then case p_mime when 'audio/webm' then 'webm' when 'audio/ogg' then 'ogg' when 'audio/mp4' then 'm4a' when 'audio/aac' then 'aac' when 'audio/mpeg' then 'mp3' end
    when 'audio' then case p_mime when 'audio/mpeg' then 'mp3' when 'audio/mp4' then 'm4a' when 'audio/x-m4a' then 'm4a' when 'audio/aac' then 'aac'
                                  when 'audio/ogg' then 'ogg' when 'audio/wav' then 'wav' when 'audio/x-wav' then 'wav' when 'audio/webm' then 'webm' when 'audio/flac' then 'flac' end
    when 'pdf' then case p_mime when 'application/pdf' then 'pdf' end
    when 'doc' then case p_mime
      when 'application/msword' then 'doc'
      when 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' then 'docx'
      when 'application/vnd.ms-excel' then 'xls'
      when 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' then 'xlsx'
      when 'application/vnd.ms-powerpoint' then 'ppt'
      when 'application/vnd.openxmlformats-officedocument.presentationml.presentation' then 'pptx'
      when 'application/vnd.oasis.opendocument.text' then 'odt'
      when 'application/rtf' then 'rtf'
      when 'text/plain' then 'txt' end
  end
$$;

create or replace function public.clsdemo_cx_maxsize(p_kind text) returns bigint
language sql immutable as $$
  select case p_kind when 'image' then 10 when 'video' then 25 when 'voice' then 10 else 20 end * 1048576::bigint
$$;

-- ---------------------------------------------------------------------
-- 4 · WHO IS IN WHICH CONVERSATION
-- Worked out fresh on every call from the class / batch data, so a
-- teacher change, a student leaving or a chat switch takes effect at once.
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_all()
returns table(kind text, ref text, chat_on boolean, sid text, sname text, tid text, tname text,
              course text, bname text, sids text[])
language sql stable security definer set search_path = public as $$
  select 'class'::text, p.id, true,
         p.data->>'studentId', public.clsdemo_cx_sname(p.data->>'studentId'),
         p.data->>'teacherId', public.clsdemo_cx_tname(p.data->>'teacherId'),
         coalesce(p.data->>'course', ''), ''::text,
         array[p.data->>'studentId']
    from public.clsdemo_plans p
    join public.clsdemo_chatflags f on f.plan_id = p.id and f.chat_on
   where not coalesce(p.deleted, false)
     and coalesce(p.data->>'status', 'Active') = 'Active'
     and coalesce(p.data->>'studentId', '') <> ''
     and public.clsdemo_cx_tok(p.data->>'teacherId')
  union all
  select 'batch'::text, b.data->>'Batch ID', coalesce(cv.chat_on, false),
         null::text, null::text,
         case when public.clsdemo_cx_tok(b.data->>'Teacher ID') then b.data->>'Teacher ID' end,
         case when coalesce(b.data->>'Teacher ID', '') <> '' then public.clsdemo_cx_tname(b.data->>'Teacher ID') else '' end,
         coalesce(b.data->>'Course', ''),
         coalesce(nullif(trim(b.data->>'Name'), ''), b.data->>'Batch ID'),
         coalesce((select array_agg(r.data->>'Student ID' order by r.data->>'Student Name')
                     from public.clsdemo_batch_roster r
                    where not r.deleted and r.data->>'Batch ID' = b.data->>'Batch ID'
                      and public.clsdemo_b_rstatus(r.data) = 'Active'), '{}'::text[])
    from public.clsdemo_batches b
    left join public.clsdemo_chat_convo cv on cv.kind = 'batch' and cv.ref = b.data->>'Batch ID'
   where not b.deleted and coalesce(nullif(b.data->>'Status', ''), 'Active') = 'Active'
$$;

create or replace function public.clsdemo_cx_cansend(p_role text, cv public.clsdemo_chat_convo) returns boolean
language sql stable as $$
  select case
    when cv.kind = 'batch' and not cv.chat_on then false
    when p_role in ('a', 't') then true
    when cv.kind = 'class' then true
    else cv.all_send end
$$;

-- everyone in a conversation except Admin (Admin's reads never show)
create or replace function public.clsdemo_cx_people(m jsonb) returns text[]
language sql immutable as $$
  select coalesce(case when coalesce(m->>'tid', '') <> '' then array['t:' || (m->>'tid')] end, '{}'::text[])
      || coalesce((select array_agg('s:' || x) from jsonb_array_elements_text(coalesce(m->'sids', '[]'::jsonb)) x), '{}'::text[])
$$;

-- the caller's list, as the entry functions hand it to clsdemo_cx_run
-- p_role: a = admin, t = teacher, s = student
create or replace function public.clsdemo_cx_list(p_role text, p_tid text default null, p_sid text default null,
                                                  p_kind text default null, p_ref text default null)
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'k', a.kind, 'ref', a.ref, 'on', a.chat_on, 'tid', a.tid, 'sids', to_jsonb(a.sids),
           'ti', case
                   when a.kind = 'batch' then a.bname
                   when p_role = 's' then a.tname
                   else a.sname end,
           'su', case
                   when a.kind = 'batch' and p_role = 's' then 'Batch group'
                   when a.kind = 'batch' then concat_ws(' · ', nullif(a.course, ''), nullif(a.tname, ''))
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

-- ---------------------------------------------------------------------
-- 5 · ONE MESSAGE AS JSON (short keys keep the replies small)
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_mj(x public.clsdemo_chat_msg, q public.clsdemo_chat_msg,
                                                f public.clsdemo_chat_file, sg jsonb, p_role text)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare j jsonb;
begin
  j := jsonb_build_object('id', x.id, 's', x.sender, 'n', x.sname, 't', public.clsdemo_cx_ms(x.created_at));
  if x.deleted_at is not null then return j || jsonb_build_object('x', true, 'k', 'text'); end if;
  j := j || jsonb_build_object('k', x.kind, 'b', x.body);
  if x.meta is not null then j := j || jsonb_build_object('meta', x.meta); end if;
  if p_role = 'a' and x.by_email is not null then j := j || jsonb_build_object('e', x.by_email); end if;
  if x.reply_to is not null then
    j := j || jsonb_build_object('r', x.reply_to, 'q',
      case when q.id is null or q.deleted_at is not null or q.created_at < now() - interval '30 days'
           then jsonb_build_object('id', x.reply_to, 'x', true)
           else jsonb_build_object('id', q.id, 's', q.sender, 'n', q.sname, 'k', q.kind, 'b', left(q.body, 140)) end);
  end if;
  if f.id is not null then
    j := j || jsonb_build_object('f', jsonb_build_object(
      'id', f.id, 'k', f.kind, 'm', f.mime, 'z', f.size, 'nm', f.name, 'meta', f.meta,
      'u', public.clsdemo_cx_geturl(sg, f)));
  end if;
  return j;
end $$;

-- ---------------------------------------------------------------------
-- 6 · READ / DELIVERED STATE
-- ---------------------------------------------------------------------
-- move a person's marks forward (never back); tell the room when they move
create or replace function public.clsdemo_cx_mark(p_convo uuid, p_rt text, p_who text, p_read bigint, p_dlv bigint)
returns void
language plpgsql security definer set search_path = public as $$
declare r public.clsdemo_chat_read;
begin
  insert into public.clsdemo_chat_read as cr (convo, who, read_id, dlv_id)
  values (p_convo, p_who, coalesce(p_read, 0), greatest(coalesce(p_dlv, 0), coalesce(p_read, 0)))
  on conflict (convo, who) do update
     set read_id = greatest(cr.read_id, excluded.read_id),
         dlv_id  = greatest(cr.dlv_id, excluded.dlv_id),
         at = now()
   where cr.read_id < excluded.read_id or cr.dlv_id < excluded.dlv_id
  returning * into r;
  if r.convo is not null and p_who <> 'a' then
    perform public.clsdemo_cx_rt('mqc-' || p_rt, 'r', jsonb_build_object('c', p_convo, 'w', p_who, 'r', r.read_id, 'd', r.dlv_id));
  end if;
end $$;

create or replace function public.clsdemo_cx_seen(p_who text) returns void
language sql security definer set search_path = public as $$
  insert into public.clsdemo_chat_lastseen as l (who, at) values (p_who, now())
  on conflict (who) do update set at = now() where l.at < now() - interval '60 seconds'
$$;

-- ---------------------------------------------------------------------
-- 7 · THE ACTIONS
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_inbox(p_who text, p_role text, p_list jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cut timestamptz := now() - interval '30 days'; v jsonb; r record;
begin
  insert into public.clsdemo_chat_convo (kind, ref)
  select x->>'k', x->>'ref' from jsonb_array_elements(p_list) x
  on conflict (kind, ref) do nothing;

  -- what reached this device counts as delivered
  if p_role <> 'a' then
    for r in
      select cv.id, cv.rt, l.id as last_id
        from jsonb_array_elements(p_list) x
        join public.clsdemo_chat_convo cv on cv.kind = x->>'k' and cv.ref = x->>'ref'
        join lateral (select max(m.id) as id from public.clsdemo_chat_msg m
                       where m.convo = cv.id and m.sender <> p_who) l on l.id is not null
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
                 and u.deleted_at is null and u.created_at >= cut),
        'lm', case when l.id is not null then jsonb_build_object(
                'id', l.id, 's', l.sender, 'n', l.sname, 'k', l.kind, 'b', left(l.body, 90),
                't', public.clsdemo_cx_ms(l.created_at), 'x', l.deleted_at is not null) end
      ) as j
        from jsonb_array_elements(p_list) x
        join public.clsdemo_chat_convo cv on cv.kind = x->>'k' and cv.ref = x->>'ref'
        left join public.clsdemo_chat_read rd on rd.convo = cv.id and rd.who = p_who
        left join lateral (select m.* from public.clsdemo_chat_msg m
                            where m.convo = cv.id and m.created_at >= cut
                            order by m.id desc limit 1) l on true
    ) t;
  return jsonb_build_object('result', 'success', 'me', p_who, 'items', v,
                            'files', public.clsdemo_cx_signer() is not null);
end $$;

create or replace function public.clsdemo_cx_fetch(p_who text, p_role text, cv public.clsdemo_chat_convo, m jsonb, p jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  cut timestamptz := now() - interval '30 days';
  v_after bigint := nullif(p->>'after', '')::bigint;
  v_before bigint := nullif(p->>'before', '')::bigint;
  v_lim integer := least(greatest(coalesce(nullif(p->>'limit', '')::integer, 40), 1), 100);
  v_ids bigint[]; v_max bigint; v_more boolean := false; v_msgs jsonb; v_people text[]; v_rc jsonb; v_seen jsonb;
  sg jsonb := public.clsdemo_cx_signer();
begin
  if coalesce(v_after, 0) > 0 then
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and id > v_after and created_at >= cut
      order by id limit 300) s;
  elsif coalesce(v_before, 0) > 0 then
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and id < v_before and created_at >= cut
      order by id desc limit v_lim) s;
  else
    select array_agg(id order by id) into v_ids from (
      select id from public.clsdemo_chat_msg where convo = cv.id and created_at >= cut
      order by id desc limit v_lim) s;
  end if;
  v_ids := coalesce(v_ids, '{}');
  if coalesce(v_after, 0) = 0 and array_length(v_ids, 1) is not null then
    v_more := exists (select 1 from public.clsdemo_chat_msg where convo = cv.id and id < v_ids[1] and created_at >= cut);
  end if;

  select coalesce(jsonb_agg(public.clsdemo_cx_mj(x, q, f, sg, p_role) order by x.id), '[]'::jsonb) into v_msgs
    from public.clsdemo_chat_msg x
    left join public.clsdemo_chat_msg q on q.id = x.reply_to and q.convo = x.convo
    left join public.clsdemo_chat_file f on f.id = x.file
   where x.id = any(v_ids);

  -- delivered (and read, when the chat is on screen)
  select max(id) into v_max from public.clsdemo_chat_msg where convo = cv.id;
  if v_max is not null then
    perform public.clsdemo_cx_mark(cv.id, cv.rt, p_who,
      case when coalesce((p->>'read')::boolean, false) then v_max else 0 end, v_max);
  end if;

  -- the others' marks, for the ticks on my own messages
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
end $$;

-- send: text, a file that was just uploaded, or (teacher/admin, class chat) an invite card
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
      if p_role not in ('a', 't') or cv.kind <> 'class' then return public.clsdemo_cx_err('cannot_send'); end if;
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

-- upload: check the file, give it a path of its own, and sign a 15-minute upload link for exactly it
create or replace function public.clsdemo_cx_upload(p_who text, p_role text, cv public.clsdemo_chat_convo, p jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  sg jsonb; v_f public.clsdemo_chat_file; v_kind text; v_mime text; v_size bigint; v_ext text; v_meta jsonb; v_fid uuid;
begin
  if not public.clsdemo_cx_cansend(p_role, cv) then return public.clsdemo_cx_err('cannot_send'); end if;
  sg := public.clsdemo_cx_signer();
  if sg is null then return public.clsdemo_cx_err('files_off'); end if;
  v_kind := coalesce(p->>'kind', '');
  v_mime := lower(split_part(coalesce(p->>'mime', ''), ';', 1));
  v_size := coalesce(nullif(p->>'size', '')::bigint, 0);
  v_ext  := public.clsdemo_cx_ext(v_kind, v_mime);
  if v_ext is null then return public.clsdemo_cx_err('file_type'); end if;
  if v_size <= 0 or v_size > public.clsdemo_cx_maxsize(v_kind) then return public.clsdemo_cx_err('file_size'); end if;
  v_meta := coalesce(p->'meta', '{}'::jsonb);
  v_meta := jsonb_strip_nulls(jsonb_build_object(
    'w',   case when jsonb_typeof(v_meta->'w') = 'number' then least((v_meta->>'w')::numeric, 20000)::integer end,
    'h',   case when jsonb_typeof(v_meta->'h') = 'number' then least((v_meta->>'h')::numeric, 20000)::integer end,
    'dur', case when jsonb_typeof(v_meta->'dur') = 'number' then least((v_meta->>'dur')::numeric, 86400000)::bigint end,
    'wave', case when jsonb_typeof(v_meta->'wave') = 'array' and jsonb_array_length(v_meta->'wave') <= 80
                  and not exists (select 1 from jsonb_array_elements(v_meta->'wave') e where jsonb_typeof(e) <> 'number')
                 then v_meta->'wave' end,
    'th',  case when left(coalesce(v_meta->>'th', ''), 11) = 'data:image/' and length(v_meta->>'th') <= 12000 then v_meta->>'th' end));
  if v_kind = 'video' and coalesce((v_meta->>'dur')::bigint, 0) > 61000 then return public.clsdemo_cx_err('video_long'); end if;
  if (select count(*) from public.clsdemo_chat_file where owner = p_who and created_at > now() - interval '10 minutes') >= 40 then
    return public.clsdemo_cx_err('slow_down');
  end if;
  v_fid := gen_random_uuid();
  insert into public.clsdemo_chat_file (id, convo, owner, key, kind, mime, size, name, meta)
  values (v_fid, cv.id, p_who,
          (select v from public.clsdemo_chat_cfg where k = 'prefix') || '/' || cv.id || '/'
            || to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM') || '/' || v_fid || '.' || v_ext,
          v_kind, v_mime, v_size, left(coalesce(p->>'name', ''), 120), v_meta)
  returning * into v_f;
  return jsonb_build_object('result', 'success', 'f', v_f.id,
    'url', public.clsdemo_cx_sign(sg, 'PUT', v_f.key, 900, v_mime, case when sg->>'len' = '1' then v_size end),
    'h', jsonb_build_object('Content-Type', v_mime));
end $$;

create or replace function public.clsdemo_cx_run(p_who text, p_name text, p_role text, p_email text, p_list jsonb, p jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  a text := coalesce(p->>'action', '');
  v_c uuid; cv public.clsdemo_chat_convo; m jsonb;
  v_msg public.clsdemo_chat_msg; v_id bigint;
  v_people text[]; v_rows jsonb; v_old public.clsdemo_chat_convo;
begin
  if p_role <> 'a' then perform public.clsdemo_cx_seen(p_who); end if;
  if a = 'inbox' then return public.clsdemo_cx_inbox(p_who, p_role, p_list); end if;

  -- every other action works on one conversation the caller is in
  begin v_c := nullif(p->>'c', '')::uuid; exception when others then v_c := null; end;
  select * into cv from public.clsdemo_chat_convo where id = v_c;
  if cv.id is null then return public.clsdemo_cx_err('no_chat'); end if;
  select x into m from jsonb_array_elements(p_list) x where x->>'k' = cv.kind and x->>'ref' = cv.ref limit 1;
  if m is null then return public.clsdemo_cx_err('no_chat'); end if;

  if a = 'fetch' then return public.clsdemo_cx_fetch(p_who, p_role, cv, m, p); end if;

  if a = 'read' then
    v_id := least(nullif(p->>'id', '')::bigint, (select max(id) from public.clsdemo_chat_msg where convo = cv.id));
    if v_id is not null then perform public.clsdemo_cx_mark(cv.id, cv.rt, p_who, v_id, v_id); end if;
    return jsonb_build_object('result', 'success');
  end if;

  if a = 'send' then return public.clsdemo_cx_send(p_who, p_name, p_role, p_email, cv, p); end if;
  if a = 'upload' then return public.clsdemo_cx_upload(p_who, p_role, cv, p); end if;

  if a = 'del' then
    v_id := nullif(p->>'id', '')::bigint;
    select * into v_msg from public.clsdemo_chat_msg where id = v_id and convo = cv.id;
    if v_msg.id is null then return public.clsdemo_cx_err('no_message'); end if;
    if v_msg.deleted_at is not null then return jsonb_build_object('result', 'success'); end if;
    if not (p_role = 'a' or (v_msg.sender = p_who and v_msg.created_at > now() - interval '24 hours')) then
      return public.clsdemo_cx_err('cannot_delete');
    end if;
    update public.clsdemo_chat_msg set deleted_at = now(), deleted_by = p_who, body = '', file = null where id = v_msg.id;
    if v_msg.file is not null then delete from public.clsdemo_chat_file where id = v_msg.file; end if;
    return jsonb_build_object('result', 'success');
  end if;

  if a = 'members' then
    v_rows := '[]'::jsonb;
    if coalesce(m->>'tid', '') <> '' then
      v_rows := v_rows || jsonb_build_array(jsonb_build_object('w', 't:' || (m->>'tid'), 'n', public.clsdemo_cx_tname(m->>'tid'), 'r', 'Teacher'));
    end if;
    select v_rows || coalesce(jsonb_agg(jsonb_build_object('w', 's:' || x, 'n', public.clsdemo_cx_sname(x), 'r', 'Student')), '[]'::jsonb)
      into v_rows from jsonb_array_elements_text(coalesce(m->'sids', '[]'::jsonb)) x;
    if p_role = 'a' then
      v_rows := jsonb_build_array(jsonb_build_object('w', 'a', 'n', 'Admin', 'r', 'Admin · hidden')) || v_rows;
    end if;
    return jsonb_build_object('result', 'success', 'members', v_rows,
      'on', case when cv.kind = 'class' then true else cv.chat_on end, 'as', cv.all_send,
      'cs', public.clsdemo_cx_cansend(p_role, cv));
  end if;

  if a = 'info' then
    if p_role not in ('a', 't') then return public.clsdemo_cx_err('no_access'); end if;
    v_id := nullif(p->>'id', '')::bigint;
    select * into v_msg from public.clsdemo_chat_msg where id = v_id and convo = cv.id;
    if v_msg.id is null then return public.clsdemo_cx_err('no_message'); end if;
    v_people := array_remove(public.clsdemo_cx_people(m), v_msg.sender);
    select coalesce(jsonb_agg(jsonb_build_object('w', w,
             'n', case when w like 't:%' then public.clsdemo_cx_tname(substr(w, 3)) else public.clsdemo_cx_sname(substr(w, 3)) end,
             'rd', coalesce(r.read_id, 0) >= v_msg.id, 'dl', coalesce(r.dlv_id, 0) >= v_msg.id,
             'at', case when coalesce(r.read_id, 0) >= v_msg.id then public.clsdemo_cx_ms(r.at) end)), '[]'::jsonb)
      into v_rows from unnest(v_people) w
      left join public.clsdemo_chat_read r on r.convo = cv.id and r.who = w;
    return jsonb_build_object('result', 'success', 'rows', v_rows);
  end if;

  if a = 'set' then
    if p_role <> 'a' then return public.clsdemo_cx_err('no_access'); end if;
    if cv.kind <> 'batch' then return public.clsdemo_cx_err('class_switch'); end if;
    v_old := cv;
    update public.clsdemo_chat_convo
       set chat_on  = case when p ? 'on' then coalesce((p->>'on')::boolean, chat_on) else chat_on end,
           all_send = case when p ? 'all' then coalesce((p->>'all')::boolean, all_send) else all_send end,
           set_by = p_email, set_at = now()
     where id = cv.id returning * into cv;
    if cv.chat_on is distinct from v_old.chat_on then
      insert into public.clsdemo_log (kind, ref, what, by_, data)
      values ('batch', cv.ref, case when cv.chat_on then 'Chat turned on' else 'Chat turned off' end, p_email, '{}'::jsonb);
    end if;
    if cv.all_send is distinct from v_old.all_send then
      insert into public.clsdemo_log (kind, ref, what, by_, data)
      values ('batch', cv.ref, case when cv.all_send then 'Chat: everyone can send' else 'Chat: only admin and teacher can send' end, p_email, '{}'::jsonb);
    end if;
    perform public.clsdemo_cx_rt('mqc-' || cv.rt, 's', jsonb_build_object('c', cv.id, 'on', cv.chat_on, 'as', cv.all_send));
    return jsonb_build_object('result', 'success', 'on', cv.chat_on, 'as', cv.all_send);
  end if;

  return public.clsdemo_cx_err('Unknown action: ' || a);
end $$;

-- ---------------------------------------------------------------------
-- 8 · REALTIME SIGNAL ON EVERY NEW / DELETED MESSAGE
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_cx_signal() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_rt text; v_art text; v_ev text; v_p jsonb;
begin
  if tg_op = 'UPDATE' and (new.deleted_at is null or old.deleted_at is not null) then return null; end if;
  select rt into v_rt from public.clsdemo_chat_convo where id = new.convo;
  select v into v_art from public.clsdemo_chat_cfg where k = 'admin_rt';
  v_ev := case when tg_op = 'INSERT' then 'm' else 'x' end;
  v_p := jsonb_build_object('c', new.convo, 'id', new.id, 's', new.sender);
  perform public.clsdemo_cx_rt('mqc-' || v_rt, v_ev, v_p);
  perform public.clsdemo_cx_rt('mqa-' || v_art, v_ev, v_p);
  return null;
end $$;

drop trigger if exists clsdemo_chat_msg_signal on public.clsdemo_chat_msg;
create trigger clsdemo_chat_msg_signal after insert or update of deleted_at on public.clsdemo_chat_msg
  for each row execute function public.clsdemo_cx_signal();

-- ---------------------------------------------------------------------
-- 9 · THE DOORS (what the pages call)
-- ---------------------------------------------------------------------
-- admin (Supabase sign-in)
create or replace function public.clsdemo_chat_a(p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not coalesce(public.clsdemo_t_is_admin(), false) then return public.clsdemo_cx_err('Not signed in as an admin'); end if;
  r := public.clsdemo_cx_run('a', 'Admin', 'a', coalesce(public.clsdemo_t_claims()->>'email', ''),
                             public.clsdemo_cx_list('a'), coalesce(p, '{}'::jsonb));
  if coalesce(p->>'action', '') = 'inbox' and r->>'result' = 'success' then
    r := r || jsonb_build_object('art', 'mqa-' || (select v from public.clsdemo_chat_cfg where k = 'admin_rt'));
  end if;
  return r;
end $$;

-- teacher page session (no writes unless the session is two minutes stale)
create or replace function public.clsdemo_cx_tid(p_session text) returns text
language plpgsql security definer set search_path = public as $$
declare tid text; ls timestamptz;
begin
  select s.teacher_id, s.last_seen into tid, ls from public.clsdemo_tsessions s
   where s.sid = coalesce(p_session, '') and s.expires_at > now();
  if tid is null or not public.clsdemo_t_usable(tid) then return null; end if;
  if ls is null or ls < now() - interval '2 minutes' then
    update public.clsdemo_tsessions set last_seen = now() where sid = p_session;
    update public.clsdemo_tprofiles set last_seen = now() where teacher_id = tid;
  end if;
  return tid;
end $$;

create or replace function public.clsdemo_chat_t(p_session text, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tid text := public.clsdemo_cx_tid(p_session);
begin
  if tid is null then return public.clsdemo_cx_err('signed_out'); end if;
  if not public.clsdemo_cx_tok(tid) then return public.clsdemo_cx_err('chat_off'); end if;
  return public.clsdemo_cx_run('t:' || tid, public.clsdemo_cx_tname(tid), 't', null,
                               public.clsdemo_cx_list('t', tid), coalesce(p, '{}'::jsonb));
end $$;

-- each student's class sheet (the class link, plus its sign-in when it has one)
create or replace function public.clsdemo_chat_s(p_token text, p_session text, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.clsdemo_classes; s public.clsdemo_ssignin;
begin
  c := public.clsdemo_s_class(p_token);
  if c.id is null or coalesce(c.data->>'Status', 'Active') <> 'Active' or coalesce(c.mq_id, '') = '' then
    return public.clsdemo_cx_err('no_chat');
  end if;
  s := public.clsdemo_s_need(c.id);
  if s.class_id is not null and not public.clsdemo_s_ok(c.id, s.epoch, p_session) then return public.clsdemo_cx_err('login'); end if;
  return public.clsdemo_cx_run('s:' || c.mq_id, public.clsdemo_cx_sname(c.mq_id), 's', null,
                               public.clsdemo_cx_list('s', null, c.mq_id, 'class'), coalesce(p, '{}'::jsonb));
end $$;

-- a batch student (batch link + WhatsApp/DOB session), same checks as the batch page
create or replace function public.clsdemo_chat_b(p_token text, p_session text, p jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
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
  if s is null or public.clsdemo_b_rstatus(s) <> 'Active' then return public.clsdemo_cx_err('no_chat'); end if;
  st := public.clsdemo_access_state(b, r.student_id);
  if not coalesce((st->>'ok')::boolean, false) then return public.clsdemo_cx_err('no_chat'); end if;
  return public.clsdemo_cx_run('s:' || r.student_id, public.clsdemo_cx_sname(r.student_id), 's', null,
                               public.clsdemo_cx_list('s', null, r.student_id, 'batch', r.batch_id), coalesce(p, '{}'::jsonb));
end $$;

-- ---------------------------------------------------------------------
-- 10 · KEEP 30 DAYS (nightly, 03:10 India time)
-- R2 removes the file bytes itself after 31 days (bucket lifecycle rule).
-- ---------------------------------------------------------------------
create or replace function public.clsdemo_chat_purge() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n1 integer; n2 integer;
begin
  delete from public.clsdemo_chat_msg where created_at < now() - interval '30 days';
  get diagnostics n1 = row_count;
  delete from public.clsdemo_chat_file
   where created_at < now() - interval '30 days' or (status = 'pending' and created_at < now() - interval '1 day');
  get diagnostics n2 = row_count;
  update public.clsdemo_chat_cfg set v = to_char(now(), 'YYYY-MM-DD HH24:MI') where k = 'last_purge';
  return jsonb_build_object('messages', n1, 'files', n2);
end $$;

-- ---------------------------------------------------------------------
-- 11 · WHO MAY CALL WHAT
-- ---------------------------------------------------------------------
do $$
declare f text;
begin
  for f in
    select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and (p.proname like 'clsdemo\_cx\_%' or p.proname in ('clsdemo_chat_purge'))
  loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
end $$;
revoke all on function public.clsdemo_chat_a(jsonb) from public, anon;
grant execute on function public.clsdemo_chat_a(jsonb) to authenticated;
revoke all on function public.clsdemo_chat_t(text, jsonb), public.clsdemo_chat_s(text, text, jsonb), public.clsdemo_chat_b(text, text, jsonb) from public;
grant execute on function public.clsdemo_chat_t(text, jsonb), public.clsdemo_chat_s(text, text, jsonb), public.clsdemo_chat_b(text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 12 · THE NIGHTLY JOB (applied as its own step: clsdemo_chat_v2_cron)
-- 21:40 UTC = 03:10 India time
-- ---------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('clsdemo-chat-purge', '40 21 * * *', $$select public.clsdemo_chat_purge()$$);
