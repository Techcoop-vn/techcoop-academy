import { createRequire } from "module";
const require = createRequire(import.meta.url);
const puppeteer = require(process.env.PPTR);
const fs = require("fs");
const b = await puppeteer.launch({ executablePath: process.env.CHROME, headless: true });
const p = await b.newPage();
await p.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
const out = {};
for (const [key, lesson] of [["middle", "techcoop-middle-story"], ["disb", "flow-disbursement-story"]]) {
  await p.goto("http://localhost:8766/#l-" + lesson, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));
  const n = await p.evaluate(() => document.querySelectorAll(".scene .tl").length);
  const skel = await p.evaluate(() => {
    const svg = document.querySelector(".scene .stage-svg");
    return {
      viewBox: svg.getAttribute("viewBox"),
      grid: svg.querySelector(".grid").getAttribute("d"),
      actors: [...svg.querySelectorAll(".actor")].map((g) => ({
        id: g.dataset.a,
        html: [...g.children].filter((c) => c.tagName !== "title").map((c) => c.outerHTML).join(""),
        ax: parseFloat(g.style.getPropertyValue("--ax")), ay: parseFloat(g.style.getPropertyValue("--ay")),
      })),
      names: [...svg.querySelectorAll(".aname")].map((g) => ({ id: g.dataset.a, html: g.innerHTML })),
      metrics: [...document.querySelectorAll(".scene .metric")].map((m) => ({ id: m.dataset.m, label: m.querySelector(".ml").textContent, unit: (m.querySelector(".mu") || {}).textContent || "" })),
    };
  });
  skel.steps = [];
  for (let s = 0; s < n; s++) {
    await p.evaluate((s) => document.querySelector('.scene [data-go="' + s + '"]').click(), s);
    await new Promise((r) => setTimeout(r, 250));
    skel.steps.push(await p.evaluate(() => {
      const root = document.querySelector(".scene"), svg = root.querySelector(".stage-svg");
      return {
        short: root.querySelector(".tl.on .ts").textContent,
        title: root.querySelector(".ptitle").textContent,
        tag: root.querySelector(".ptag").textContent,
        tagClass: root.querySelector(".ptag").className,
        body: root.querySelector(".pbody").innerHTML,
        key: root.querySelector(".pkey").hidden ? "" : root.querySelector(".pkey").innerHTML,
        actors: [...svg.querySelectorAll(".actor")].map((g) => ({ id: g.dataset.a, cls: [...g.classList].filter((c) => c !== "actor" && c !== "enter") })),
        flows: [...svg.querySelectorAll(".flows path.flow")].map((f) => ({ d: f.getAttribute("d"), kind: [...f.classList].find((c) => c.startsWith("k-")).slice(2) })),
        ghosts: [...svg.querySelectorAll(".ghosts path")].map((f) => ({ d: f.getAttribute("d"), kind: [...f.classList].find((c) => c.startsWith("k-")).slice(2) })),
        labels: [...svg.querySelectorAll(".labels .fl-label")].map((g) => { const r = g.querySelector("rect"); return { x: +r.getAttribute("x"), y: +r.getAttribute("y"), w: +r.getAttribute("width"), h: +r.getAttribute("height"), text: g.querySelector("text").textContent, kind: [...g.classList].find((c) => c.startsWith("k-")).slice(2) }; }),
        metrics: Object.fromEntries([...root.querySelectorAll(".metric")].map((m) => [m.dataset.m, m.querySelector(".mv").textContent])),
      };
    }));
  }
  out[key] = skel;
}
fs.writeFileSync("assets/ui/iso.json", JSON.stringify(out, null, 1));
await b.close();
console.log(Object.keys(out).map((k) => k + ":" + out[k].steps.length + " " + out[k].viewBox).join("\n"));
