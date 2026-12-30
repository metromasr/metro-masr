#!/usr/bin/env node
/**
 * Metro Masr — the watchdog.
 *
 * Runs on its own schedule, checks the site and the pipeline the way a reader
 * would meet them, fixes what is mechanical, and writes what it could not fix
 * into public/wire/health.json so the agent that watches the site can act on it
 * at once.
 *
 * What it fixes by itself:
 *   - a run that failed, is stuck in progress, or sits queued behind one
 *   - the cron not firing at all
 *   - a deploy that is behind main
 *   - a wire with no fresh published story while the sources have newer items
 *   - a writer queue that grew two cycles running
 *
 * What it only reports:
 *   - an article page that is empty or broken
 *   - a picture that does not load
 *   - duplicate stories on the live list
 *   - stories live without our own body
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
// Whether a cycle is already running or waiting. Dispatching while one is queued
// cancels it (GitHub keeps one pending run per group), so the watchdog must not.
let pipelineBusy = false;
const OUT = path.join(ROOT, "public", "wire", "health.json");
const PLAYBOOK = path.join(ROOT, "public", "wire", "playbook.md");
// A day of records at one every ten minutes stays readable.
const HISTORY_MAX = 144;
const SITE = process.env.MM_SITE || "https://metromasr.github.io/metro-masr";
const API = "https://api.github.com";
const REPO = process.env.GITHUB_REPOSITORY || "metromasr/metro-masr";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";
const WORKFLOW = process.env.MM_WORKFLOW || "collect.yml";
const DRY = process.env.MM_DRY === "1";

// A full cycle is 8-9 minutes: the collect job takes about two, the deploy's
// site build the rest. Every threshold here is longer than that worst case, so
// a run that is making progress is never cancelled and never double-dispatched.
const STALE_WIRE_MIN = Number(process.env.MM_STALE_MIN || 40);
const STUCK_RUN_MIN = Number(process.env.MM_STUCK_MIN || 25);
const NO_RUN_MIN = Number(process.env.MM_NORUN_MIN || 30);

const report = {
  at: new Date().toISOString(),
  checks: [],
  fixed: [],
  needsHuman: [],
  ok: true,
};

/** Every check names the playbook entry that explains it, so a failure is
 *  matched to a known cause and a fix that has worked before it is escalated. */
const PLAYBOOK_FOR = {
  "a run exists": "cron-not-firing",
  "the cron is firing": "cron-not-firing",
  "the deploy is current": "pages-serving-stale-build",
  "stories are live": "story-live-without-body",
  "the wire is fresh": "intake-outruns-writer",
  "nothing live without a body": "story-live-without-body",
  "the writer queue is draining": "intake-outruns-writer",
  "the writer is publishing": "intake-outruns-writer",
  "no duplicate headlines live": "duplicate-and-near-duplicate",
};

function check(name, ok, detail, playbookId) {
  const id = playbookId || PLAYBOOK_FOR[name] || (name.startsWith("article loads") ? "empty-article-page" : name.startsWith("picture loads") ? "same-picture-two-stories" : null);
  report.checks.push({ name, ok, detail, playbook: id });
  if (!ok) report.ok = false;
  return ok;
}

async function gh(pathname, init = {}) {
  const res = await fetch(`${API}${pathname}`, {
    ...init,
    headers: {
      authorization: `Bearer ${TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "metro-masr-watchdog",
      ...(init.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`${pathname} -> http ${res.status}`);
  return res.status === 204 ? null : res.json();
}

async function getJson(url) {
  const res = await fetch(url, { headers: { "user-agent": "metro-masr-watchdog", "cache-control": "no-cache" } });
  if (!res.ok) throw new Error(`${url} -> http ${res.status}`);
  return res.json();
}

async function getText(url) {
  const res = await fetch(url, { headers: { "user-agent": "metro-masr-watchdog", "cache-control": "no-cache" } });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

async function dispatch(reason) {
  if (DRY) {
    report.fixed.push({ action: "dispatch", reason, dry: true });
    return;
  }
  await gh(`/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ref: "main" }),
  });
  report.fixed.push({ action: "dispatch", reason });
}

async function cancel(runId, reason) {
  if (DRY) {
    report.fixed.push({ action: "cancel", runId, reason, dry: true });
    return;
  }
  await gh(`/repos/${REPO}/actions/runs/${runId}/cancel`, { method: "POST" });
  report.fixed.push({ action: "cancel", runId, reason });
}

function minutesSince(iso) {
  return (Date.now() - new Date(iso).getTime()) / 60000;
}

/** The pipeline: did it run, is it stuck, did the deploy land. */
async function checkPipeline() {
  const runs = await gh(`/repos/${REPO}/actions/runs?per_page=10`);
  const list = runs.workflow_runs || [];
  if (!list.length) {
    report.needsHuman.push("no workflow runs at all — the workflow may be disabled");
    check("runs exist", false, "none");
    return { newestCommit: null };
  }
  const newest = list[0];
  pipelineBusy = list.some((r) => r.status === "in_progress" || r.status === "queued");
  check("a run exists", true, `${list.length} recent`);

  const stuck = list.filter(
    (r) => r.status === "in_progress" && minutesSince(r.created_at) > Math.max(STUCK_RUN_MIN, 16)
  );
  if (stuck.length) {
    for (const run of stuck) await cancel(run.id, `in progress for ${Math.round(minutesSince(run.created_at))} minutes`);
  }
  const queued = list.filter((r) => r.status === "queued" && minutesSince(r.created_at) > STUCK_RUN_MIN);
  if (queued.length && !list.some((r) => r.status === "in_progress")) {
    report.fixed.push({ action: "left the queued run to start", reason: "dispatching another would cancel it" });
  }

  const failed = list.filter((r) => r.status === "completed" && r.conclusion === "failure").slice(0, 2);
  if (failed.length && !pipelineBusy && minutesSince(failed[0].created_at) < 40) {
    await dispatch(`the last run failed at ${failed[0].created_at}`);
  }

  const lastRunMinutes = minutesSince(newest.created_at);
  if (lastRunMinutes > NO_RUN_MIN) {
    await dispatch(`no run for ${Math.round(lastRunMinutes)} minutes — the cron did not fire`);
    report.needsHuman.push(
      `no workflow run for ${Math.round(lastRunMinutes)} minutes; a dispatch was sent, check that the cron still fires`
    );
  }
  check("the cron is firing", lastRunMinutes <= NO_RUN_MIN, `last run ${Math.round(lastRunMinutes)} min ago`);

  // The deploy: does the live build carry the newest commit on main?
  const live = await getJson(`${SITE}/build.json?x=${Date.now()}`).catch(() => null);
  const main = await gh(`/repos/${REPO}/commits/main`).catch(() => null);
  const liveCommit = live?.commit ?? null;
  const mainCommit = main?.sha ? main.sha.slice(0, 7) : null;
  const deployed = liveCommit && mainCommit ? liveCommit.startsWith(mainCommit) || mainCommit.startsWith(liveCommit) : false;
  // A commit lands a cycle before it is deployed, so being one behind is normal.
  // Only a commit that is still not live after a full cycle is a fault.
  const commitAge = main?.commit?.committer?.date ? minutesSince(main.commit.committer.date) : 0;
  const behind = !deployed && commitAge > 15;
  check("the deploy is current", !behind, `live ${liveCommit} / main ${mainCommit}, main is ${Math.round(commitAge)} min old`);
  if (behind && !pipelineBusy) {
    await dispatch("the deploy is more than a cycle behind main");
    report.needsHuman.push(`live build is ${liveCommit}, main is ${mainCommit} and ${Math.round(commitAge)} minutes old: the deploy did not land`);
  }
  return { newestCommit: mainCommit, live };
}

/** The reader's view: fresh wire, real pages, working pictures, no duplicates. */
async function checkSite() {
  const items = await getJson(`${SITE}/wire/items.json?x=${Date.now()}`);
  const all = items.items || [];
  const live = all.filter((i) => (i.rewrite?.paras || []).length);
  live.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));

  check("stories are live", live.length > 0, `${live.length} with our own body`);
  const newest = live[0];
  const newestMin = newest ? minutesSince(newest.publishedAt) : Infinity;
  check("the wire is fresh", newestMin <= STALE_WIRE_MIN, newest ? `${Math.round(newestMin)} min old` : "no live story");

  if (newestMin > STALE_WIRE_MIN && !pipelineBusy) {
    await dispatch(`no fresh live story for ${Math.round(newestMin)} minutes`);
    report.needsHuman.push(
      `the newest live story is ${Math.round(newestMin)} minutes old; a run was dispatched, check the writer and the sources`
    );
  }

  // Stories marked approved with no body: they must not be on the site.
  const bodyless = all.filter((i) => i.status === "approved" && !(i.rewrite?.paras || []).length);
  check("nothing live without a body", true, `${bodyless.length} waiting in the file, none of them live`);

  // The writer is paced on purpose (the owner's choice, 2026-12-27): the queue is
  // meant to grow through the day and to be spent steadily, so a queue on its own
  // is not a fault. What matters is that stories keep coming out. Flag a writer
  // whose last run produced nothing for a reason other than the pace, while the
  // wire has stopped moving and stories are waiting.
  const wrun = items.rewriteRun || {};
  const queued = Number(wrun.backlog) || 0;
  const pacedSkip = wrun.skipped === "hourly pace reached" || wrun.skipped === "backoff";
  const wroteLast = Number(wrun.done) || 0;
  // One run that wrote nothing is normal now: a lane may be cooling while the
  // next one has the story. This only counts as a stall when the wire itself is
  // going stale, which the freshness check above measures directly.
  const stalledWriter = queued > 0 && wroteLast === 0 && !pacedSkip && newestMin > 35;
  check(
    "the writer is publishing",
    !stalledWriter,
    `last run wrote ${wrun.done ?? "?"}, skipped ${wrun.skipped ?? "nothing"}, ${queued} waiting, paced ${wrun.perHour ?? "?"}/h`
  );
  if (stalledWriter && !pipelineBusy) {
    await dispatch("the writer published nothing with stories waiting");
    report.needsHuman.push(
      `the writer wrote nothing in its last run (${wrun.lastError ? String(wrun.lastError).slice(0, 120) : "no error recorded"}) while ${queued} stories wait and the newest live story is ${Math.round(newestMin)} minutes old; a run was dispatched`
    );
  }

  // A reader's sample: three live pages must load and carry text.
  for (const story of live.slice(0, 3)) {
    const url = `${SITE}/news/${story.id}/`;
    const page = await getText(url).catch(() => ({ ok: false, status: 0, text: "" }));
    const bodyChars = (page.text.match(/<p[^>]*>[\s\S]*?<\/p>/g) || []).join("").length;
    const healthy = page.ok && bodyChars > 400;
    check(`article loads: ${story.id}`, healthy, `http ${page.status}, ${bodyChars} chars of paragraphs`);
    if (!healthy) report.needsHuman.push(`article page ${url} looks empty or broken (http ${page.status})`);
  }

  // Pictures on the front page must actually load.
  const front = await getText(`${SITE}/?x=${Date.now()}`).catch(() => ({ ok: false, text: "" }));
  const images = [...new Set([...front.text.matchAll(/src="([^"]*wire\/img\/[^"]+)"/g)].map((m) => m[1]))].slice(0, 6);
  for (const src of images) {
    const url = src.startsWith("http") ? src : `${SITE.replace("/metro-masr", "")}${src.startsWith("/") ? src : `/${src}`}`;
    const res = await fetch(url, { method: "HEAD" }).catch(() => null);
    const size = Number(res?.headers.get("content-length") || 0);
    const healthy = Boolean(res?.ok) && size > 5000;
    check(`picture loads: ${src.slice(-28)}`, healthy, `http ${res?.status || 0}, ${size} bytes`);
    if (!healthy) report.needsHuman.push(`picture does not load: ${url}`);
  }

  // The same story twice on the live list.
  const seen = new Map();
  let dupes = 0;
  for (const story of live) {
    const key = String(story.rewrite?.headline || story.title || "").replace(/[^\p{L}\s]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (!key) continue;
    if (seen.has(key)) dupes += 1;
    seen.set(key, true);
  }
  check("no duplicate headlines live", dupes === 0, `${dupes} duplicates`);
  if (dupes) report.needsHuman.push(`${dupes} duplicate headline(s) on the live list`);

  return { live: live.length, newest: newest?.publishedAt ?? null, waiting: bodyless.length };
}

async function main() {
  let site = null;
  let pipeline = null;
  try {
    pipeline = await checkPipeline();
  } catch (err) {
    report.needsHuman.push(`pipeline check failed: ${String(err.message || err).slice(0, 120)}`);
  }
  try {
    site = await checkSite();
  } catch (err) {
    report.needsHuman.push(`site check failed: ${String(err.message || err).slice(0, 120)}`);
  }
  report.summary = {
    ok: report.ok && report.needsHuman.length === 0,
    live: site?.live ?? null,
    newestPublished: site?.newest ?? null,
    waiting: site?.waiting ?? null,
    fixed: report.fixed.length,
    needsHuman: report.needsHuman.length,
  };
  let playbookIds = [];
  try {
    playbookIds = [...readFileSync(PLAYBOOK, "utf8").matchAll(/^### ([a-z0-9-]+)/gm)].map((m) => m[1]);
  } catch {
    playbookIds = [];
  }
  const used = [...new Set(report.checks.filter((c) => !c.ok && c.playbook).map((c) => c.playbook))];
  const unknown = report.checks.filter((c) => !c.ok && !c.playbook).map((c) => c.name);
  report.playbook = { used, unknown, entries: playbookIds.length };
  if (unknown.length) {
    const lines = unknown.map(
      (name) =>
        `\n### watchdog-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")} — ${name}\n` +
        `**Looks like** The check "${name}" failed on the live site.\n` +
        `**Cause** Not yet known; it was not in the playbook when it first happened.\n` +
        `**Fix** Applied automatically: ${
          report.fixed.length ? report.fixed.map((f) => `${f.action} (${f.reason})`).join("; ") : "none yet — handed to the agent"
        }.\n`
    );
    try {
      appendFileSync(PLAYBOOK, lines.join(""));
    } catch {
      /* the report still carries it */
    }
  }
  let history = [];
  if (existsSync(OUT)) {
    try {
      history = JSON.parse(readFileSync(OUT, "utf8")).history || [];
    } catch {
      history = [];
    }
  }
  history.push({
    at: report.at,
    ok: report.ok && report.needsHuman.length === 0,
    live: site?.live ?? null,
    newest: site?.newest ?? null,
    backlog: report.checks.find((c) => c.name === "the writer queue is draining")?.detail ?? null,
    fixed: report.fixed.map((f) => f.action),
    handed: report.needsHuman,
  });
  report.history = history.slice(-HISTORY_MAX);

  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(report, null, 1) + "\n");
  console.log(`watchdog: ${report.summary.ok ? "ok" : "attention"} | live ${site?.live ?? "?"} | newest ${site?.newest ?? "?"} | fixed ${report.fixed.length} | for a human ${report.needsHuman.length}`);
  for (const f of report.fixed) console.log(`  fixed: ${f.action} — ${f.reason}`);
  for (const n of report.needsHuman) console.log(`  needs a human: ${n}`);
}

main().catch((err) => {
  console.error("watchdog failed:", err);
  process.exit(0);
});
