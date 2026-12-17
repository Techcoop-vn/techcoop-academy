#!/usr/bin/env node
/* End-to-end check of the built static site (dist/) in headless Chrome.

   make build && node tests/e2e.mjs
   OUT=<folder for screenshots> PORT=8769 CHROME=<chrome binary> PLAYWRIGHT=<path to playwright-core> node tests/e2e.mjs

   Serves dist/ on 127.0.0.1:$PORT for the run and also opens dist/standalone.html over file://.
   Every check prints PASS or FAIL; the exit code is the number of failures (0 = all passed).
   Screenshots go to $OUT only (default: the OS temp folder), never into the repo. */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const PORT = +(process.env.PORT || 8769);
const BASE = `http://127.0.0.1:${PORT}/`;
const OUT = path.resolve(process.env.OUT || path.join(os.tmpdir(), "tca-e2e"));
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

if (OUT.startsWith(ROOT + path.sep) || OUT === ROOT) {
  console.error("OUT must be outside the repository: " + OUT);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), "tca-e2e-files-"));

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const tries = [process.env.PLAYWRIGHT, "playwright-core", "playwright", path.join(os.homedir(), "gemlogin-auto", "node_modules", "playwright-core")].filter(Boolean);
  for (const t of tries) {
    try { return require(t); } catch (e) { /* try the next one */ }
  }
  console.error("playwright-core not found; set PLAYWRIGHT=/path/to/node_modules/playwright-core");
  process.exit(2);
}

/* ---------------------------------------------------------------- expected numbers, straight from the build */
if (!fs.existsSync(path.join(DIST, "data", "content.json")) || !fs.existsSync(path.join(DIST, "standalone.html"))) {
  console.error("dist/ is missing: run `make build` first");
  process.exit(2);
}
const DATA = JSON.parse(fs.readFileSync(path.join(DIST, "data", "content.json"), "utf8"));
const LESSON = Object.fromEntries(DATA.lessons.map((l) => [l.id, l]));
const ROLES = DATA.curriculum.roles.map((r) => r.id);
const inRole = (l, r) => l.roles.includes("all") || l.roles.includes(r);
const backendTrack = DATA.lessons.filter((l) => inRole(l, "backend")).length;
const owner = (id) => DATA.owners.find((o) => o.id === id);
const fmtDate = (iso) => iso.split("-").reverse().join("/");
const today = new Date().toISOString().slice(0, 10);
const stale = DATA.lessons.filter((l) => (l.review_due && l.review_due < today) || (l.valid_until && l.valid_until < today)).map((l) => l.id);

/* same seeded order as src/app.js */
function hash32(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
function seededOrder(seed, n) {
  const a = [...Array(n).keys()];
  let x = hash32(String(seed)) || 1;
  const rnd = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let j = n - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [a[j], a[k]] = [a[k], a[j]]; }
  return a;
}

/* ---------------------------------------------------------------- reporting */
const results = [];
async function check(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name} (${Date.now() - t0} ms)`);
  } catch (e) {
    results.push({ name, ok: false, err: e });
    console.log(`FAIL  ${name}\n      ${String(e && e.stack || e).split("\n").slice(0, 4).join("\n      ")}`);
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function eq(a, b, msg) { if (a !== b) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }

/* ---------------------------------------------------------------- static server for dist/ */
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png" };
function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, BASE).pathname);
    let file = path.normalize(path.join(DIST, url.endsWith("/") ? url + "index.html" : url));
    if (!file.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      res.end(buf);
    });
  });
  return new Promise((resolve, reject) => { server.once("error", reject); server.listen(PORT, "127.0.0.1", () => resolve(server)); });
}

/* ---------------------------------------------------------------- browser helpers */
const errors = [];
async function newContext(browser, viewport, extra = {}) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true, locale: "vi-VN", ...extra });
  /* web fonts are cosmetic; answer them locally so the run does not depend on the network */
  await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (r) => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  return ctx;
}
async function newPage(ctx, label) {
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${label} console: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${label} pageerror: ${e.message}`));
  page.on("requestfailed", (r) => errors.push(`${label} requestfailed: ${r.url()} ${r.failure() && r.failure().errorText}`));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${label} HTTP ${r.status()}: ${r.url()}`); });
  return page;
}
function noErrors(label) {
  const mine = errors.filter((e) => e.startsWith(label + " "));
  assert(!mine.length, `${mine.length} error(s):\n${mine.join("\n")}`);
}
async function go(page, hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForFunction((h) => location.hash === "#" + h && !document.querySelector(".boot"), hash);
}
async function overflow(page) {
  return page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
}
/* screenshots: no toast over the content */
const calm = (page) => page.evaluate(() => { const t = document.getElementById("toast"); if (t) t.hidden = true; });
const progress = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("tca.progress") || "{}"));

/* ---------------------------------------------------------------- run */
const { chromium } = loadPlaywright();
let server, browser;
try {
  server = await serve();
  browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const desk = await newContext(browser, DESKTOP);
  await desk.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE.slice(0, -1) });
  const page = await newPage(desk, "desktop");
  let exportPath = "", exported = null;

  await check("1. Home renders 138 lessons, 8 roles, no errors", async () => {
    await page.goto(BASE + "#home");
    await page.waitForSelector(".hero");
    eq(await page.textContent(".hero-stats div:first-child b"), String(DATA.lessons.length), "hero lesson count");
    eq(DATA.lessons.length, 138, "lessons in the build");
    eq(await page.locator(".section .role-card[data-role]").count(), 8, "role cards");
    eq(ROLES.length, 8, "roles in the build");
    noErrors("desktop");
  });

  await check("2. Role picker switches to backend and updates Path/Roadmap", async () => {
    await page.click('.section .role-card[data-role="backend"]');
    await page.waitForFunction(() => document.querySelector("#roleLabel").textContent.indexOf("Backend") >= 0);
    await page.waitForSelector(".next-card");
    await calm(page);
    await page.screenshot({ path: path.join(OUT, "prod-desktop-home.png") });
    await go(page, "path");
    const h1 = await page.textContent(".page h1");
    assert(/Backend/.test(h1), "path title names the role: " + h1);
    eq(await page.locator(".lesson-row").count(), backendTrack, "lessons on the backend path");
    assert(await page.locator(".house .hb.home").count() === 1, "roadmap marks the home track");
    noErrors("desktop");
  });

  await check("3. flow-tc-outbox: governance, seq, lab, shuffled quiz, progress, Báo bài sai", async () => {
    const l = LESSON["flow-tc-outbox"], o = owner(l.owner_team);
    await go(page, "l-flow-tc-outbox");
    const gov = await page.textContent(".lesson-head .gov");
    assert(gov.includes(o.name), "owner team in governance strip: " + gov);
    assert(gov.includes(fmtDate(l.verified)), "verified date in governance strip");
    assert(gov.includes(fmtDate(l.review_due)), "review_due in governance strip");
    /* sequence diagram steps forward and back */
    const seq = page.locator(".seq").first();
    await seq.locator('[data-act="next"]').click();
    await seq.locator('[data-act="next"]').click();
    eq((await seq.locator(".pos").textContent()).split("/")[0], "2", "seq after two steps");
    await seq.locator('[data-act="prev"]').click();
    eq((await seq.locator(".pos").textContent()).split("/")[0], "1", "seq after one step back");
    /* lab checkmarks persist across a reload */
    const li = page.locator(".lab li").first(), key = await li.getAttribute("data-k");
    await li.locator(".mark").click();
    assert(await li.evaluate((x) => x.classList.contains("done")), "lab step marked");
    await page.reload();
    await page.waitForSelector(".lab li");
    assert(await page.locator(".lab li").first().evaluate((x) => x.classList.contains("done")), "lab step still marked after reload");
    eq((await progress(page)).steps[key], 1, "lab step stored");
    /* quiz: deterministic seeded order, letters A.. in visual order, authored index stored */
    const n = l.blocks.findIndex((b) => b.type === "quiz"), qs = l.blocks[n].qs;
    let moved = 0;
    for (let i = 0; i < qs.length; i++) {
      const shown = await page.locator(`.quiz .q[data-q="${i}"] .opt`).evaluateAll((bs) => bs.map((b) => [+b.getAttribute("data-o"), b.querySelector("b").textContent]));
      const want = seededOrder(qs[i].question_id, qs[i].opts.length);
      eq(JSON.stringify(shown.map((x) => x[0])), JSON.stringify(want), `option order of question ${i}`);
      eq(shown.map((x) => x[1]).join(""), "ABCDEFG".slice(0, want.length), `letters of question ${i}`);
      if (want.some((j, pos) => j !== pos)) moved++;
    }
    assert(moved > 0, "at least one question is shown in a different order than authored");
    const right = qs[0].opts.findIndex((x) => x.ok);
    const before = await page.textContent("#sideProgress .sp-num");
    await page.click(`.quiz .q[data-q="0"] .opt[data-o="${right}"]`);
    await page.waitForSelector('.quiz .q[data-q="0"] .why.ok');
    assert(/1\/\d+ đúng lần đầu/.test(await page.textContent(".quiz .score")), "quiz score updates");
    const st = (await progress(page)).steps[`flow-tc-outbox#${n}.0`];
    assert(st && st.first === true && st.last === right, "authored index stored: " + JSON.stringify(st));
    await page.click("#doneBtn");
    await page.waitForFunction((b) => document.querySelector("#sideProgress .sp-num").textContent !== b, before);
    assert((await progress(page)).lessons["flow-tc-outbox"].done, "lesson marked done");
    /* Báo bài sai: internal report, Esc closes and focus returns */
    await page.click("#reportBtn");
    const dlg = page.locator('#dialog [role="dialog"]');
    await dlg.waitFor();
    eq(await dlg.getAttribute("aria-modal"), "true", "dialog is modal");
    await page.fill("#repDesc", "Bài nói outbox poll 5 giây, code đang là 1 giây.");
    const report = await page.inputValue("#repOut");
    for (const s of ["flow-tc-outbox", l.title, o.name, l.owner_team, "Bài nói outbox poll 5 giây"]) assert(report.includes(s), "report mentions " + s);
    assert(!/github\.com\/[^\s]+\/issues/.test(await dlg.innerHTML()), "no public GitHub issue link");
    await page.click("#repCopy");
    await page.waitForSelector("#toast:not([hidden])");
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
    assert(clip === report || /Đã chép|Đã chọn sẵn/.test(await page.textContent("#toast")), "report copied");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#dialog", { state: "hidden" });
    eq(await page.evaluate(() => document.activeElement && document.activeElement.id), "reportBtn", "focus returns to the button");
    noErrors("desktop");
  });

  await check("4. flow-am-day-story: scene, user_sees, Xem code, choice + number predicts, SRS", async () => {
    const sc = DATA.scenes["am-day-system"];
    await go(page, "l-flow-am-day-story");
    await page.waitForSelector(".scene .stage-svg .actor");
    assert(await page.locator(".lesson-story .gov").count() === 1, "governance strip on the scene lesson");
    await page.click('.scene [data-act="next"]');
    const user = page.locator(".scene .puser");
    await user.waitFor();
    assert((await user.textContent()).includes(sc.steps[0].user_sees), "user_sees layer");
    const code = page.locator(".scene .pcode");
    assert(await code.isVisible(), "Xem code drawer visible");
    assert(await code.evaluate((d) => d.open), "engineers see the code layer open by default");
    await code.locator("summary").click();
    assert(!(await code.evaluate((d) => d.open)), "drawer closes");
    await code.locator("summary").click();
    assert(await code.evaluate((d) => d.open), "drawer opens again");
    assert(await code.locator(".pcode-body .cite").count() > 0, "drawer shows code citations");
    /* choice predict gates the explanation until answered */
    const k = sc.steps.findIndex((s) => s.predict), pr = sc.steps[k].predict;
    await page.click(`.scene .tl[data-go="${k}"]`);
    await page.waitForSelector(".scene .ppredict:not([hidden])");
    assert(await page.locator(".scene .panel.gated").count() === 1, "explanation is gated before answering");
    assert(!(await page.locator(".scene .pbody").isVisible()), "body hidden until the guess");
    await page.click(`.scene .popt[data-pi="${pr.answer}"]`);
    await page.waitForSelector(".scene .pres.ok");
    assert(await page.locator(".scene .pbody").isVisible(), "body revealed after the guess");
    assert((await page.textContent(".scene .pres")).includes(pr.explain), "explain shown");
    eq((await progress(page)).predict[pr.predict_id].ok, true, "predict stored");
    await page.evaluate(() => { const g = document.querySelector(".lesson-story .gov"); window.scrollTo(0, g.getBoundingClientRect().top + window.scrollY - 72); });
    await calm(page);
    await page.screenshot({ path: path.join(OUT, "prod-desktop-lesson-scene.png") });

    /* a predict step never blocks navigation */
    await page.click(`.scene .tl[data-go="${k}"]`);
    await page.click('.scene [data-act="next"]');
    eq(await page.textContent(".scene .pstep"), `Bước ${k + 2} / ${sc.steps.length}`, "next works after a predict step");

    /* number predicts: a wrong guess goes to review, a correct one tolerates Vietnamese formatting */
    const numbers = Object.entries(DATA.scenes).flatMap(([id, s]) => s.steps.map((st, i) => ({ id, i, pr: st.predict })).filter((x) => x.pr && x.pr.kind === "number"));
    assert(numbers.length >= 2, "two number predicts in the build");
    const lessonOf = (sid) => DATA.lessons.find((l) => l.scene === sid).id;
    const wrong = numbers.find((x) => x.id === "working-capital") || numbers[0];
    await go(page, "l-" + lessonOf(wrong.id));
    await page.waitForSelector(".scene .stage-svg");
    await page.click(`.scene .tl[data-go="${wrong.i}"]`);
    await page.fill(".scene .pnum input", String(Number(wrong.pr.answer) + 7));
    await page.click(".scene .pnum button");
    await page.waitForSelector(".scene .pres.no");
    const p1 = await progress(page);
    assert(p1.srs[wrong.pr.predict_id] && p1.srs[wrong.pr.predict_id].box === 1, "wrong guess enrolled in spaced repetition");
    const good = numbers.find((x) => x !== wrong);
    await go(page, "l-" + lessonOf(good.id));
    await page.waitForSelector(".scene .stage-svg");
    await page.click(`.scene .tl[data-go="${good.i}"]`);
    const typed = String(good.pr.answer).replace("-", "−").replace(/^(−?\d)(\d{3})$/, "$1.$2");
    await page.fill(".scene .pnum input", typed);
    await page.press(".scene .pnum input", "Enter");
    await page.waitForSelector(".scene .pres.ok");
    /* the wrong guess is due in review, as a number question */
    await go(page, "review");
    await page.waitForSelector("#rv .review-card");
    const due = await page.textContent("#reviewCount");
    assert(+due >= 1, "review badge counts the wrong guess");

    /* Product sees the code layer collapsed, with a note */
    await page.evaluate(() => localStorage.setItem("tca.role", JSON.stringify("pm")));
    await page.goto(BASE + "#l-flow-am-day-story");
    await page.reload();
    await page.waitForSelector(".scene .stage-svg");
    await page.click('.scene [data-act="next"]');
    assert(!(await page.locator(".scene .pcode").evaluate((d) => d.open)), "pm: drawer closed by default");
    assert((await page.textContent(".scene .pcode-note")).includes("Ẩn mặc định theo vai Product"), "pm note");
    await page.evaluate(() => localStorage.setItem("tca.role", JSON.stringify("backend")));
    await page.goto(BASE + "#home");
    await page.reload();
    await page.waitForSelector(".hero");
    assert((await page.textContent("#roleLabel")).includes("Backend"), "role back to backend");
    noErrors("desktop");
  });

  await check("5. Export tca-progress/1 and import it into a fresh browser", async () => {
    await page.click(".topbar [data-backup]");
    await page.waitForSelector("#bkExport");
    await page.fill("#bkName", "Người học E2E");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#bkExport")]);
    assert(/^techcoop-academy-progress-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()), "file name: " + dl.suggestedFilename());
    exportPath = path.join(WORK, dl.suggestedFilename());
    await dl.saveAs(exportPath);
    exported = JSON.parse(fs.readFileSync(exportPath, "utf8"));
    eq(exported.format, "tca-progress/1", "format");
    eq(exported.content_hash, DATA.meta.contentHash, "content_hash");
    eq(exported.role, "backend", "role");
    assert(!isNaN(Date.parse(exported.exported_at)), "exported_at is a date");
    assert(exported.progress.lessons["flow-tc-outbox"].done, "progress carries the done lesson");
    const n = LESSON["flow-tc-outbox"].blocks.findIndex((b) => b.type === "quiz");
    eq(exported.question_map[`flow-tc-outbox#${n}.0`], "flow-tc-outbox:quiz0:0", "question_map legacy key → question_id");
    await page.keyboard.press("Escape");

    /* fresh browser: import, merge, UI updates at once */
    const ctx2 = await newContext(browser, DESKTOP);
    const p2 = await newPage(ctx2, "import");
    await p2.goto(BASE + "#home");
    await p2.waitForSelector(".hero");
    await p2.click(".topbar [data-backup]");
    await p2.setInputFiles("#bkFile", exportPath);
    await p2.waitForSelector("#bkMerge");
    await p2.click("#bkMerge");
    await p2.waitForSelector("#dialog", { state: "hidden" });
    const got = await progress(p2);
    assert(got.lessons["flow-tc-outbox"] && got.lessons["flow-tc-outbox"].done, "lesson restored");
    eq(JSON.stringify(got.steps), JSON.stringify(exported.progress.steps), "steps restored");
    assert((await p2.textContent("#roleLabel")).includes("Backend"), "role restored and shown");

    /* an older build: legacy keys move to where their question_id lives now, with a warning */
    const old = JSON.parse(JSON.stringify(exported));
    old.content_hash = "sha256:older-build";
    old.progress = { lessons: {}, steps: { "flow-tc-outbox#99.0": { first: false, last: 0 } }, srs: {} };
    old.question_map = { "flow-tc-outbox#99.0": "flow-tc-outbox:quiz0:1" };
    const oldPath = path.join(WORK, "older-build.json");
    fs.writeFileSync(oldPath, JSON.stringify(old));
    await p2.click(".topbar [data-backup]");
    await p2.setInputFiles("#bkFile", oldPath);
    await p2.waitForSelector("#bkStatus .msg.warn");
    assert((await p2.textContent("#bkStatus")).includes("Khác bản nội dung"), "content hash warning");
    await p2.click("#bkMerge");
    await p2.waitForSelector("#dialog", { state: "hidden" });
    const got2 = await progress(p2);
    assert(got2.steps[`flow-tc-outbox#${n}.1`] && !got2.steps["flow-tc-outbox#99.0"], "legacy key remapped via question_id");
    /* replace asks twice, then drops what the file does not carry */
    await p2.click(".topbar [data-backup]");
    await p2.setInputFiles("#bkFile", exportPath);
    await p2.waitForSelector("#bkReplace");
    await p2.click("#bkReplace");
    assert(await p2.locator('#bkReplace[data-armed="1"]').count() === 1, "replace needs a second click");
    await p2.click("#bkReplace");
    await p2.waitForSelector("#dialog", { state: "hidden" });
    eq(JSON.stringify((await progress(p2)).steps), JSON.stringify(exported.progress.steps), "replace restores exactly the file");
    /* a broken file is refused */
    const badPath = path.join(WORK, "not-progress.json");
    fs.writeFileSync(badPath, JSON.stringify({ format: "something-else" }));
    await p2.click(".topbar [data-backup]");
    await p2.setInputFiles("#bkFile", badPath);
    await p2.waitForSelector("#bkStatus .msg.no");
    await p2.keyboard.press("Escape");
    noErrors("import");
    await ctx2.close();
    noErrors("desktop");
  });

  await check("6. Standalone #mentor: instant dashboard, 8 tracks, 11 owners, stale alert, learner table", async () => {
    const t0 = Date.now();
    await go(page, "mentor");
    await page.waitForSelector("table.tracks");
    assert(Date.now() - t0 < 3000, "dashboard renders without waiting for the cloud");
    assert(!(await page.textContent("#main")).includes("Đang kết nối"), "no cloud spinner on the static site");
    eq(await page.locator("table.tracks tbody tr").count(), 8, "track rows");
    eq(await page.locator("table.owners tbody tr").count(), 11, "owner rows");
    eq(DATA.owners.length, 11, "owners in the build");
    assert(stale.includes("credit-layers-story"), "credit-layers-story is past valid_until in the build");
    const alert = await page.textContent(".stale-alert");
    assert(alert.includes("credit-layers-story"), "stale alert names credit-layers-story");
    assert(await page.locator('.stale-alert a[href="#l-credit-layers-story"]').count() === 1, "stale lesson is a link");
    const second = path.join(WORK, "learner-two.json");
    fs.writeFileSync(second, JSON.stringify({ ...exported, learner: "Người học hai", role: "pm", progress: { lessons: {}, steps: {}, srs: {} }, question_map: {} }));
    await page.setInputFiles("#mFiles", [exportPath, second]);
    await page.waitForSelector("#inspect table tbody tr:nth-child(2)");
    const rows = await page.locator("#inspect tbody tr").allTextContents();
    const e2e = rows.find((r) => r.includes("Người học E2E"));
    assert(e2e && e2e.includes("Backend") && /\d+\/\d+ \(\d+%\)/.test(e2e) && /100% \(1 câu\)/.test(e2e), "learner row: " + e2e);
    assert(rows.some((r) => r.includes("Người học hai") && r.includes("Product")), "second learner row");
    eq(await page.locator("#inspect tbody tr:first-child .ms").count(), 5, "five milestone cells");
    await page.evaluate(() => { const g = document.querySelector("#inspect").closest(".section"); window.scrollTo(0, g.getBoundingClientRect().top + window.scrollY - 72); });
    await calm(page);
    await page.screenshot({ path: path.join(OUT, "prod-desktop-report-mentor.png") });
    noErrors("desktop");
  });

  await check("7. Glossary, system map and search", async () => {
    await go(page, "glossary");
    eq(await page.locator(".gl-item").count(), DATA.glossary.length, "glossary terms");
    await page.fill("#glq", "outbox");
    assert(await page.locator(".gl-item").count() >= 1, "glossary filter finds outbox");
    await go(page, "map");
    await page.waitForSelector("#bigmap svg");
    await page.fill("#searchInput", "outbox");
    await page.waitForFunction(() => location.hash === "#search" && document.querySelectorAll(".result").length > 0);
    noErrors("desktop");
  });

  await check("8. dist/standalone.html over file:// renders Home and lessons", async () => {
    const ctx = await newContext(browser, DESKTOP);
    const p = await newPage(ctx, "file");
    const url = pathToFileURL(path.join(DIST, "standalone.html")).href;
    await p.goto(url + "#home");
    await p.waitForSelector(".hero");
    eq(await p.textContent(".hero-stats div:first-child b"), String(DATA.lessons.length), "lesson count offline");
    await go(p, "l-flow-tc-outbox");
    await p.waitForSelector(".lesson-head .gov");
    await p.waitForSelector(".quiz .opt");
    await go(p, "l-flow-am-day-story");
    await p.waitForSelector(".scene .stage-svg .actor");
    await go(p, "mentor");
    await p.waitForSelector("table.owners");
    noErrors("file");
    await ctx.close();
  });

  await check("9. Mobile 390×844: no horizontal overflow on Home, Lesson, Scene, Mentor", async () => {
    const ctx = await newContext(browser, MOBILE, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await newPage(ctx, "mobile");
    await p.goto(BASE + "#home");
    await p.waitForSelector(".hero");
    await p.evaluate(() => { localStorage.setItem("tca.role", JSON.stringify("backend")); });
    const bad = [];
    for (const [hash, sel] of [["home", ".hero"], ["l-flow-tc-outbox", ".lesson-head .gov"], ["l-flow-am-day-story", ".scene .stage-svg"], ["mentor", "table.owners"]]) {
      await p.goto(BASE + "#" + hash);
      await p.reload();
      await p.waitForSelector(sel);
      if (hash === "l-flow-am-day-story") { await p.click('.scene [data-act="next"]'); await p.waitForSelector(".scene .puser"); }
      const o = await overflow(p);
      if (o.sw > o.iw + 1) bad.push(`${hash}: scrollWidth ${o.sw} > ${o.iw}`);
      if (hash === "l-flow-tc-outbox") { await calm(p); await p.screenshot({ path: path.join(OUT, "prod-mobile-390.png") }); }
    }
    assert(!bad.length, bad.join("; "));
    /* the backup dialog stays reachable from the menu on a phone */
    await p.click("#navToggle");
    await p.click(".side [data-backup]");
    await p.waitForSelector("#bkExport");
    const o = await overflow(p);
    assert(o.sw <= o.iw + 1, "backup dialog fits the phone");
    noErrors("mobile");
    await ctx.close();
  });

  await desk.close();
} finally {
  if (browser) await browser.close();
  if (server) await new Promise((r) => server.close(r));
  fs.rmSync(WORK, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed${failed.length ? "; failed: " + failed.map((r) => r.name).join(" | ") : ""}`);
console.log(`screenshots: ${OUT}`);
process.exit(failed.length);
