# دليل الأعطال — Metro Masr failure playbook

One entry per failure that has actually happened here. Each entry says what it
looks like, what causes it, and the fix that worked. The watchdog reads this
first: a symptom it recognises gets the recorded fix without anyone thinking
about it again. A failure that is not here gets an entry appended under
"Added by the watchdog" as part of handling it, with the fix that was actually
applied — never a guess.

Format: `### <id> — <one line>` then **Looks like**, **Cause**, **Fix**.

---

### corroboration-gate-off-by-owner
**Looks like** The corroborate step is commented out in `collect.yml`, and the item file carries no `held` stories. Do not treat this as a regression, a missing step, or a backlog to restore.
**Cause** The owner's decision (2026-12-26): a second outlet does not prove a story, because one site may simply have taken it from another. The gate was switched off at his instruction; `scripts/corroborate.mjs` is kept in the repository but is not part of the pipeline.
**Fix** Nothing. Do not re-enable the step, do not add a second-source check anywhere else, and do not report single-source stories as a problem. A story is kept off the site only by a genuine copy of another outlet's text, a factual guard failure, or the writing failing twice.

### queue-empty-while-items-added
**Looks like** The collect log says `accepted 133` and the same log's writer line says `queued 0`, so the run appears to add stories nobody writes.
**Cause** Two different steps print a "queue". The collector's `headline-enrichment` line is an optional headline rewriter that is off without a key; the writer's own queue is printed by `rewrite.mjs` as `backlog`. Reading the first as the second makes a healthy cycle look broken.
**Fix** Nothing to fix in the pipeline. The collector now prints `queue: N accepted this run, M stories in the file without a body, K pages live with our own body` and labels the enrichment line `headline-enrichment (not the writer)`. Judge the writer by `backlog`/`done` in its own line.

### intake-outruns-writer
**Looks like** `backlog` rises every cycle: 141, then 160, then 185, while `done` stays at 15–19.
**Cause** The collector added up to 40 per source, so a 133-story burst arrived against a writer that takes about 20 a cycle.
**Fix** Intake is bounded below the measured write rate: `MAX_NEW_PER_RUN` (10) for the whole run and `MAX_PER_SOURCE` (4) for each source. With `REWRITE_START_BATCH` 32 the queue drains a few each cycle instead of growing.

### writer-429-backoff
**Looks like** `reasons` carries `http 429`, `backlog` stops moving, and the next cycle starts late.
**Cause** The provider's free daily or per-minute allowance for that model is spent. Groq answers 429 for the rest of the day once its token allowance is gone; Gemini answers 429 per model.
**Fix** Already in the chain: 429/404 advances to the next model, then to the next provider (Gemini → Groq → Workers AI), and a provider that throttles is parked for the rest of the cycle only. Nothing to do unless all three are out, which shows as `byProvider: {}` with `failed` equal to `queued` — that is the escalation.

### copied-wording-rejects-batch
**Looks like** `reasons: {"copied wording": 17}` and `done` well below `queued`.
**Cause** The guard rejects any run of nine or more words copied from the source. A model that paraphrases lightly trips it on nearly every story.
**Fix** None at the watchdog's level, and none wanted: this is the user's guard. The prompt already forbids more than three consecutive words. If output collapses, report it — do not relax the guard.

### front-page-sources-dated-at-discovery
**Looks like** Many stories share one `publishedAt`, exactly the collector's run time.
**Cause** The Egyptian outlets publish no dates on their front pages, so `collect.mjs` stamps them when they are first seen.
**Fix** By design. It means "newest" for those sources is "when we saw it", which is why the wire can look fresher than every feed date. Do not try to correct the dates from the article page without re-running the ranking.

### story-live-without-body
**Looks like** A story appears on the site with a headline and no paragraphs, or the count of live pages exceeds the count of stories with `rewrite.paras`.
**Cause** Either the collector's "accept" step was read as a publish, or the feed filter stopped requiring a body.
**Fix** The accept step only marks an item as writable; `lib/feed.ts` publishes only stories with `body.length > 0`. If a bodyless page is live, the filter has been changed — restore the check and drop the page from the list.

### duplicate-and-near-duplicate
**Looks like** The same event twice on the wire or the front page, worded differently.
**Cause** Several outlets cover the same story; each arrives as its own item.
**Fix** Two layers: `similarity() >= 0.8` at intake against titles already seen, and `nearDuplicate()` in `lib/feed.ts` over the published list, which keeps the newest wording. If a duplicate reaches the live page, the feed layer is the one to look at.

### same-picture-two-stories
**Looks like** Two different stories show the same image.
**Cause** The picture was taken from a search result or a shared page instead of the story's own page.
**Fix** `scripts/verify-images.mjs` fingerprints the story's own `og:image` and drops anything that does not match, plus duplicate-byte detection and a near-white "card" test. Only `imageCheck === "own-page"` is shown. A repeat means the check did not run in that cycle.

### run-failed
**Looks like** A run ends `failure`; the deploy job shows which step.
**Cause** Most often a TypeScript error in the site build, or a missing tool in the runner.
**Fix** Read the failing step's log, fix the code, push. The watchdog dispatches a fresh run when the newest run failed within the last 40 minutes.

### run-stuck-or-queued
**Looks like** A run stays `in_progress` past about twelve minutes, or sits `queued` behind another.
**Cause** The `collect` concurrency group serialises runs; a slow or hung job holds the group.
**Fix** Cancel the run that has been in progress too long and dispatch a fresh one. A queued run older than the stuck threshold is a sign the group is held.

### cron-not-firing
**Looks like** No run at all for more than about eighteen minutes.
**Cause** The schedule in the workflow was set to fifteen minutes (it was), or scheduled runs are delayed by GitHub, or the workflow is disabled.
**Fix** `cron: "*/5 * * * *"` in `collect.yml`. The watchdog dispatches when the newest run is older than the threshold and reports that the cron itself needs checking.

### deploy-pages-artifact-metadata
**Looks like** The deploy job fails at `actions/deploy-pages@v4` with `Fetching artifact metadata failed. Is githubstatus.com reporting issues with API requests, Pages, or Actions?` and then `No artifacts named "github-pages" were found`, while the build and the upload steps above it succeeded.
**Cause** A GitHub Pages/artifact service hiccup, not our build: the artifact was uploaded in the same run, but the deploy step could not read its metadata. Seen at 19:05Z on 2026-12-26; the next run deployed normally.
**Fix** Re-run the deploy. The watchdog dispatching a fresh run when the deploy is behind is the right response. Nothing in the repository needs changing, and the build should not be "fixed" for this.

### pages-skipped-because-not-actions
**Looks like** Deploys do nothing, or the site only changes when someone pushes `docs/`.
**Cause** The repository's Pages source was "Deploy from a branch" instead of "GitHub Actions".
**Fix** Repository setting `build_type` must be `workflow`; the deploy job publishes the built artifact. Checked at the start of the deploy job.

### pages-serving-stale-build
**Looks like** `build.json` names a commit that is more than a cycle behind `main`.
**Cause** The deploy job did not run, or its build failed after the collect job succeeded.
**Fix** Read the deploy job's log. If the build failed, the previous deployment stays live — fix the build, push, and let the next cycle deploy. The watchdog dispatches a run and reports it when a commit is still not live after fifteen minutes.

---

## Added by the watchdog

_New failures are appended here as they are handled: symptom, cause, the fix
that was applied. Nothing is added from theory._

### source-starved-by-run-cap
**Looks like** The newest live story keeps aging (an hour or more) while the wire keeps growing, the writer is writing a normal batch, and the collector's own line still says a healthy "N new". The collector's per-source lines stop part-way through the list.
**Cause** A run stops once it has added `MAX_NEW_PER_RUN` stories and it read the sources in a fixed order, so the first few outlets used the whole budget and every source after them was never fetched. On 2026-12-27 اليوم السابع, the fastest source, which stamps a story when we see it — went over an hour unread while its front page moved 150 stories ahead of the file, so nothing could refresh the top of the site.
**Fix** `scripts/collect.mjs` rotates the starting point through the enabled sources by the clock, so each run begins at a different outlet and every source gets a turn. Confirmed the next cycle: 84 of that outlet's stories arrived at once and the newest live story dropped from 60 minutes to 3. Nothing about the sources, the caps or the mix changes.

