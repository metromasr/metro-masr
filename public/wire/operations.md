# كيف تعمل الدورة — Metro Masr operations guide

This is the normal shape of a cycle, so the watchdog can tell a broken cycle
from a busy one instead of only matching error strings.

## The cycle, end to end

`.github/workflows/collect.yml` runs every five minutes (or on dispatch) and has
two jobs.

**collect** — checkout, then in order:

1. `scripts/collect.mjs` — reads `data/sources.json`. A source is either an RSS
   feed or, for the Egyptian outlets with no readable feed, its front page HTML
   with a `linkPattern` for story links. Adds at most `MAX_NEW_PER_RUN` (10)
   stories a run, at most `MAX_PER_SOURCE` (4) from any one source, newest
   first, dropping URL and title duplicates. It marks each new story `approved`,
   which means *writable*, not published. Prints `collect:` and `queue:`.
2. `scripts/source-images.mjs` — fetches each story's own page and records the
   image it finds.
3. `scripts/verify-images.mjs` — fingerprints that image against the story's own
   `og:image`; only `imageCheck: "own-page"` survives. Drops duplicates and
   near-white cards.
4. `scripts/extract-bodies.mjs` — pulls the article text from the story page,
   time-boxed at 100 seconds.
5. `scripts/rewrite.mjs` — the writer. Takes up to `REWRITE_START_BATCH` (32)
   unwritten stories, eight lanes, in a 260-second budget, each story walking
   Gemini → Groq → Workers AI until one returns wording that passes every guard.
   Writes our headline, summary and paragraphs; deletes the source text.
   Prints one JSON line: `queued`, `done`, `rejected`, `failed`, `reasons`,
   `byProvider`, `backlog`, `backlogAfter`, `published`, `newestPublished`.
6. Commit the changed JSON.

**deploy** — checks that Pages publishes from Actions, builds the root and the
`/test/` path into one artifact (`scripts/build-site.mjs`), uploads it, and
publishes with `actions/deploy-pages`. Concurrency group `deploy-site`.

A second workflow, `watchdog.yml`, runs every ten minutes and does none of the
above: it checks the result and writes `public/wire/health.json`.

## What owns what

| Concern | Owner |
| --- | --- |
| Which sources exist, their licence note, their route | `data/sources.json` |
| Intake rate, duplicate suppression at intake | `scripts/collect.mjs` |
| Section assignment | `scripts/sectionizer.mjs`, `scripts/resection.mjs` |
| Our wording, and every guard on it | `scripts/rewrite.mjs` |
| Which stories reach a page | `lib/feed.ts` |
| Front-page order | `lib/weight.ts` |
| Pictures | `source-images.mjs` → `verify-images.mjs` → `lib/images.ts` |
| Deploy | `collect.yml` deploy job, `scripts/build-site.mjs` |
| Watching all of it | `scripts/watchdog.mjs`, this guide, `public/wire/playbook.md` |

## What a healthy cycle looks like

Measured on this site, December 26:

- collect: 10–25 new, 80–300 duplicates, 10–20 rejected, 500–550 in the file.
- writer: 32 attempted, 15–22 written, 5–9 rejected (mostly copied wording),
  0–2 failed. Gemini carries nearly all of it; Groq picks up what Gemini
  refuses; Workers AI rarely answers.
- published: grows by roughly the number written.
- newest published: within a few minutes of the newest feed item, or newer,
  because the Egyptian front pages are stamped when we first see them.
- backlog: falls by a few each cycle. A backlog that rises two cycles running is
  a fault, not a busy period.

## When to stop fixing and hand it over

The watchdog fixes mechanical faults itself and hands over everything else. It
hands a problem over when:

- the same check has failed in two consecutive cycles after the automatic fix
  was applied — the fix did not work;
- the cause is not in `public/wire/playbook.md` and the obvious fix would change
  something the user has decided (the guards, the ranking, the look, the
  sources' licence position);
- the wire has been stale for more than two cycles after a dispatch;
- no run has been created for more than eighteen minutes after a dispatch, which
  means the workflow itself is disabled or the token is dead;
- the writer has written nothing for two cycles while its backlog is above zero,
  which means every provider is refusing and the quota is gone;
- anything at all would publish, unpublish or reword a story in a way the guards
  did not decide.

Everything else — retriggering, cancelling a stuck run, clearing a queue that
grew, dropping a bodyless page from the live list — it does without asking.
