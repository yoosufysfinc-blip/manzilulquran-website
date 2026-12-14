# Supabase SQL history (demo class-sheet system)

These are the SQL scripts that were applied directly to the Supabase project
`uuwboujrotmmpofjynhz` (demo tables/functions, prefix `clsdemo_`) while
building the Demo admin class sheet. They are kept here for history/reference
only — this is **not** a Supabase CLI migrations setup (no `supabase
migration` tooling is wired to this folder), and none of these files are
re-run automatically. The live database already has every change applied;
these files are a readable record of what was run and why.

**File naming:** `YYYYMMDD_NN_<name>.sql` — date-prefixed and numbered in the
order they were written during that session, which closely tracks the order
they were applied to the live demo project, but for 2026-12-06 to 2026-12-10
the exact intra-day apply order is **NEEDS VERIFICATION** (reconstructed from
file timestamps, not from Supabase's own migration log). The 2026-12-11
batch (`clsdemo-cover-v2.sql` through `clsdemo-sheet-v2.sql`) was applied in
this listed order, each verified with a `begin;...rollback;` dry run before
the real apply.

For what each file actually changed (in plain language) and the full
project history, see the project doc `claude/demo-class-sheet-HANDOFF.md`
and `claude/classes-teachers-INDEX.md`.

Going forward: when new SQL is applied to the demo (or live) Supabase
project, add the script here as a new dated file in the same session it is
applied, so this folder stays a complete record.
