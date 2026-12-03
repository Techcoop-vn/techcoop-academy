// Captures real TechCoop Academy UI (local build on :8766) for the intro film.
import { createRequire } from "module";
import fs from "fs";
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PPTR);
const OUT = new URL("../assets/ui/", import.meta.url).pathname;
const BASE = "http://localhost:8766/";
const browser = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function go(hash) { await page.goto(BASE + hash, { waitUntil: "networkidle0" }); await wait(700); }
const info = {};

// 1. fresh visitor: no role
await go("");
await page.evaluate(() => { localStorage.clear(); });
await go("#home");
await page.evaluate(() => document.fonts.ready);
const hero = await page.$(".hero");
await hero.screenshot({ path: OUT + "home-hero.png" });
const roleSec = await page.evaluateHandle(() => document.querySelector(".role-card").closest("section"));
await roleSec.screenshot({ path: OUT + "role-cards.png" });
info.roleCards = await page.evaluate(() => {
  const sec = document.querySelector(".role-card").closest("section").getBoundingClientRect();
  return [...document.querySelectorAll("section .role-card")].map((b) => { const r = b.getBoundingClientRect(); return { role: b.dataset.role, x: r.x - sec.x, y: r.y - sec.y, w: r.width, h: r.height }; });
});
info.roleSecSize = await page.evaluate(() => { const r = document.querySelector(".role-card").closest("section").getBoundingClientRect(); return { w: r.width, h: r.height }; });
// pick backend
await page.click('section .role-card[data-role="backend"]');
await wait(600);
await page.screenshot({ path: OUT + "home-backend.png" });

// 2. path house svg (backend)
await go("#path");
info.house = await page.evaluate(() => document.querySelector("svg.house").outerHTML);
info.pathHead = await page.evaluate(() => ({ h1: document.querySelector(".page h1").textContent, chips: [...document.querySelectorAll(".page .chip")].slice(0, 3).map((c) => c.textContent) }));

// 3. system map svg + farmgate panel
await go("#map");
info.mapSvg = await page.evaluate(() => document.querySelector("#bigmap svg.diagram").outerHTML);
await page.evaluate(() => document.querySelector('#bigmap .node[data-id="farmgate"]').dispatchEvent(new MouseEvent("click", { bubbles: true })));
await wait(300);
info.farmgatePanel = await page.evaluate(() => document.querySelector("#bigmap .map-side").innerHTML);
info.farmgateEdges = await page.evaluate(() => [...document.querySelectorAll("#bigmap .edge.hl")].map((e) => e.dataset.i));
const side = await page.$("#bigmap .map-side");
await side.screenshot({ path: OUT + "map-side-farmgate.png" });

// 4. lesson blocks: seasons-money calendar + facts
await go("#l-seasons-money");
const cal = await page.evaluateHandle(() => document.querySelector(".cal").closest(".blk-frame"));
await cal.screenshot({ path: OUT + "lesson-calendar.png" });
const facts = await page.evaluateHandle(() => document.querySelector(".facts").closest(".blk-frame") || document.querySelector(".facts"));
await facts.screenshot({ path: OUT + "lesson-facts.png" });
info.lessonTitle = await page.evaluate(() => document.querySelector("h1").textContent);

// 5. quiz in flow-disbursement-story
await go("#l-flow-disbursement-story");
info.quiz = await page.evaluate(() => {
  const opt = [...document.querySelectorAll(".opt")].find((o) => /FarmLink, rồi báo về FarmNet/.test(o.textContent));
  let box = opt.parentElement; while (box && !box.querySelector(".why")) box = box.parentElement;
  box.id = "capq"; box.scrollIntoView({ block: "center" });
  return { cls: box.className, html: box.outerHTML.slice(0, 1500) };
});
await wait(300);
let q = await page.$("#capq");
await q.screenshot({ path: OUT + "quiz-before.png" });
info.quizOpts = await page.evaluate(() => { const b = document.getElementById("capq").getBoundingClientRect(); return [...document.querySelectorAll("#capq .opt")].map((o) => { const r = o.getBoundingClientRect(); return { t: o.textContent, x: r.x - b.x, y: r.y - b.y, w: r.width, h: r.height }; }); });
info.quizSize = await page.evaluate(() => { const r = document.getElementById("capq").getBoundingClientRect(); return { w: r.width, h: r.height }; });
await page.evaluate(() => [...document.querySelectorAll("#capq .opt")].find((o) => /FarmLink, rồi báo/.test(o.textContent)).click());
await wait(500);
q = await page.$("#capq");
await q.screenshot({ path: OUT + "quiz-after.png" });
info.quizAfterSize = await page.evaluate(() => { const r = document.getElementById("capq").getBoundingClientRect(); return { w: r.width, h: r.height }; });
const lessonHead = await page.$("article header, .lesson header, header.lhead");
try { if (lessonHead) await lessonHead.screenshot({ path: OUT + "lesson-head.png" }); } catch (e) {}

fs.writeFileSync(OUT + "capture.json", JSON.stringify(info, null, 1));
await browser.close();
console.log("ok", Object.keys(info));
