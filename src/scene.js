/* TechCoop Academy: story scenes on an isometric stage.
   A scene is a list of steps; each step adds actors, animates flows (money, goods, documents, data...),
   updates the metrics bar and tells one part of the story in the side panel. */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var TW = 204, TH = 118;          /* iso tile size */
  var SLAB_W = 96, SLAB_H = 56, SLAB_D = 16, ICON_UP = 40;
  var TAGS = {
    problem: "Vấn đề", concept: "Khái niệm", how: "Cách làm", case: "Tình huống", risk: "Rủi ro", recap: "Tổng kết"
  };
  var FLOW = {
    money: "Tiền", goods: "Hàng hoá", doc: "Chứng từ", data: "Dữ liệu", request: "Yêu cầu", event: "Sự kiện", risk: "Rủi ro"
  };
  /* 24x24 line icons, drawn with stroke="currentColor" */
  var ICON = {
    farmer: "M12 3c-3 0-5 1.2-5.5 3h11C17 4.2 15 3 12 3zM5 6h14M9 9.5a3 3 0 0 0 6 0M6 21v-2a6 6 0 0 1 12 0v2M10 15l2 2 2-2",
    coop: "M3 21V11l5-4 5 4v10M13 21v-7l4-3 4 3v7M6 21v-4h4v4M16 21v-3h2v3M2 21h20",
    warehouse: "M3 21V9l9-5 9 5v12M7 21v-8h10v8M7 17h10M2 21h20",
    truck: "M2 6h11v10H2zM13 10h4l3 3v3h-7M6 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1",
    ship: "M3 15l1.5 5h15L21 15H3zM6 15V9h12v6M12 9V4M9 6h6M2 21c2 1 4 1 6 0 2 1 4 1 6 0 2 1 4 1 6 0",
    factory: "M2 21V11l6-3v3l6-3v3l6-3v13H2zM6 17h2M11 17h2M16 17h2M18 8V3h2v6",
    shop: "M3 9l1.5-5h15L21 9M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13v8h14v-8M10 21v-5h4v5",
    buyer: "M9 7a3 3 0 1 0 6 0 3 3 0 0 0-6 0M5 21v-2a5 5 0 0 1 8-4M15 13h6l-1 8h-4zM16.5 13a1.5 1.5 0 0 1 3 0",
    globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.7 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.7-3.8-9S9.5 5.5 12 3z",
    company: "M4 21V5l8-2v18M12 8l8 2v11M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2M2 21h20",
    bank: "M3 9l9-5 9 5M4 9h16M6 10v8M10 10v8M14 10v8M18 10v8M3 21h18M3 18h18",
    money: "M2 7h20v10H2zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M5.5 10v4M18.5 10v4",
    contract: "M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 14h7M9 17h4",
    customs: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
    phone: "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2",
    laptop: "M4 5h16v10H4zM2 19h20l-2-4H4z",
    server: "M3 4h18v6H3zM3 14h18v6H3zM7 7h.01M7 17h.01M11 7h6M11 17h6",
    database: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
    queue: "M4 6h16M4 10h16M4 14h16M4 18h10M18 16l3 2-3 2",
    cloud: "M7 18a4.5 4.5 0 1 1 .8-8.9A6 6 0 0 1 19 10.5 3.8 3.8 0 0 1 18.5 18z",
    shield: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM12 8v5M12 16h.01",
    chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6M20 16v-9",
    person: "M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M5 21v-1a7 7 0 0 1 14 0v1",
    team: "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 20v-1a6 6 0 0 1 12 0v1M16 6a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1",
    scale: "M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM8 21h8",
    qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM6 6h1M17 6h1M6 17h1M14 14h3v3h-3zM18 18h3v3M21 14v1"
  };

  function iso(x, y) { return { x: (x - y) * TW / 2, y: (x + y) * TH / 2 }; }

  function textHtml(s) { return s || ""; }

  /* Every number a learner might mean by what they typed: "1.140", "1,14", "−1140", "57 ngày".
     One separator that occurs once may be a decimal mark or a thousands mark, so both readings are kept. */
  function numberReadings(raw) {
    var s = String(raw == null ? "" : raw).trim().replace(/[\u2212\u2013\u2014]/g, "-").replace(/[\s\u00a0_]/g, "");
    var m = /^[+-]?[\d.,]*\d[\d.,]*/.exec(s);
    if (!m) return [];
    s = m[0];
    var sign = s.charAt(0) === "-" ? -1 : 1, body = s.replace(/^[+-]/, ""), out = [];
    var push = function (t) { var v = parseFloat(t); if (isFinite(v) && /^\d+(\.\d+)?$/.test(t)) out.push(sign * v); };
    var dots = (body.match(/\./g) || []).length, commas = (body.match(/,/g) || []).length;
    if (dots && commas) {
      var dec = body.lastIndexOf(".") > body.lastIndexOf(",") ? "." : ",", th = dec === "." ? "," : ".";
      push(body.split(th).join("").replace(dec, "."));
    } else if (dots + commas === 0) push(body);
    else {
      var sep = dots ? "." : ",", n = dots || commas, parts = body.split(sep);
      if (n > 1) { if (parts.slice(1).every(function (x) { return x.length === 3; })) push(parts.join("")); }
      else {
        push(parts[0] + "." + parts[1]);
        if (parts[1].length === 3) push(parts.join(""));
      }
    }
    return out;
  }
  function checkNumber(input, answer) {
    var a = numberReadings(answer), b = numberReadings(input);
    return a.some(function (x) { return b.some(function (y) { return Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x)); }); });
  }

  function Scene(host, sc, opts) {
    this.host = host; this.sc = sc; this.opts = opts || {};
    this.cur = -1; this.paused = false;
    this.answers = {}; this.revealed = {};
    /* two layers: Product (and any role whose lens hides the code column) starts with "Xem code" closed */
    var lens = this.opts.lens, r = this.opts.role || "";
    this.codeHidden = r === "pm" || !!(lens && typeof lens === "object" && lens[r] && /ẩn/i.test(String(lens[r])));
    this.codeOpen = !this.codeHidden;
    this.reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.build();
  }

  Scene.prototype.build = function () {
    var sc = this.sc, self = this, uid = "s" + Math.random().toString(36).slice(2, 8);
    this.uid = uid;
    /* layout: project every actor, fit the viewBox */
    var pos = {}, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    sc.actors.forEach(function (a) {
      var p = iso(a.x, a.y);
      pos[a.id] = p;
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    });
    this.pos = pos;
    this.layout();
    var bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    var grow = function (r) { bx0 = Math.min(bx0, r.x); by0 = Math.min(by0, r.y); bx1 = Math.max(bx1, r.x + r.w); by1 = Math.max(by1, r.y + r.h); };
    Object.keys(this.abox).forEach(function (k) { grow(self.abox[k]); grow(self.nbox[k]); });
    var pad = 34;
    this.vb = { x: bx0 - pad, y: by0 - pad, w: (bx1 - bx0) + pad * 2, h: (by1 - by0) + pad * 2 };
    var vb = this.vb;

    /* iso ground grid */
    var grid = "", gx0 = -3, gx1 = 10, gy0 = -3, gy1 = 8, i, a, b;
    for (i = gx0; i <= gx1; i++) { a = iso(i - 0.5, gy0 - 0.5); b = iso(i - 0.5, gy1 + 0.5); grid += "M" + a.x + " " + a.y + "L" + b.x + " " + b.y; }
    for (i = gy0; i <= gy1; i++) { a = iso(gx0 - 0.5, i - 0.5); b = iso(gx1 + 0.5, i - 0.5); grid += "M" + a.x + " " + a.y + "L" + b.x + " " + b.y; }

    var defs = "<defs>" + Object.keys(FLOW).map(function (k) {
      return '<marker id="' + uid + "-m-" + k + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="mk mk-' + k + '"/></marker>';
    }).join("") + '<clipPath id="' + uid + '-clip"><rect x="' + vb.x + '" y="' + vb.y + '" width="' + vb.w + '" height="' + vb.h + '"/></clipPath></defs>';

    var actors = sc.actors.slice().sort(function (a, b) { return pos[a.id].y - pos[b.id].y || pos[a.id].x - pos[b.id].x; }).map(function (ac) { return self.actorSvg(ac); }).join("");
    var names = sc.actors.map(function (ac) { return self.nameSvg(ac); }).join("");
    var svg = '<svg class="stage-svg" style="min-width:' + Math.round(vb.w * 0.72) + 'px" viewBox="' + vb.x + " " + vb.y + " " + vb.w + " " + vb.h + '" role="img" aria-label="' + esc(sc.title) + '" xmlns="http://www.w3.org/2000/svg">' + defs +
      '<g clip-path="url(#' + uid + '-clip)"><path class="grid" d="' + grid + '"/></g><g class="ghosts"></g><g class="flows"></g><g class="actors">' + actors + '</g><g class="names">' + names + '</g><g class="labels"></g></svg>';

    var metrics = (sc.metrics || []).map(function (m) {
      return '<div class="metric" data-m="' + esc(m.id) + '"><span class="ml">' + esc(m.label) + '</span><span class="mv">–</span>' + (m.unit ? '<span class="mu">' + esc(m.unit) + "</span>" : "") + "</div>";
    }).join("");
    var kinds = {};
    sc.steps.forEach(function (s) { (s.flows || []).forEach(function (f) { kinds[f.kind] = 1; }); });
    var legend = Object.keys(FLOW).filter(function (k) { return kinds[k]; }).map(function (k) { return '<span class="lg"><i class="dot k-' + k + '"></i>' + FLOW[k] + "</span>"; }).join("");
    var timeline = sc.steps.map(function (s, n) {
      return '<button type="button" class="tl" data-go="' + n + '" title="' + esc(s.title) + '"><span class="tn">' + (n + 1) + '</span><span class="ts">' + esc(s.short || "") + "</span></button>";
    }).join("");
    var learn = (sc.learn || []).map(function (t, n) { return '<li data-l="' + n + '"><span class="box"></span><span>' + textHtml(t) + "</span></li>"; }).join("");

    this.host.innerHTML =
      '<section class="scene" tabindex="0" aria-label="Câu chuyện từng bước: ' + esc(sc.title) + '">' +
      '<div class="scene-main">' +
      '<div class="scene-top"><div class="metrics">' + metrics + '</div><div class="scene-ctl"><button type="button" class="btn small" data-act="replay" title="Phát lại bước (R)">↻ Phát lại</button><button type="button" class="btn small" data-act="pause" title="Tạm dừng (Space)">❚❚ Dừng</button></div></div>' +
      '<div class="stage"><div class="stage-scroll">' + svg + '</div><div class="stage-card" hidden></div><div class="stage-hint">Bấm <b>Bắt đầu</b> hoặc phím → để đi từng bước</div></div>' +
      '<div class="scene-foot"><div class="legend">' + legend + '</div><div class="tl-head"><span>Trong câu chuyện này</span><span class="tl-pos"></span></div><div class="timeline">' + timeline + "</div></div>" +
      "</div>" +
      '<aside class="scene-side"><div class="panel"><div class="ph"><span class="pstep"></span><span class="ptag"></span></div><h3 class="ptitle"></h3><div class="ppredict" hidden></div><div class="puser" hidden></div>' +
      '<details class="pcode" hidden><summary><span class="pcode-t">Xem code</span>' + (this.codeHidden ? '<span class="pcode-note">Ẩn mặc định theo vai Product — bấm để mở</span>' : "") + '</summary><div class="pcode-body"></div></details>' +
      '<div class="pbody"></div><div class="pkey" hidden></div><div class="pchg" hidden></div><div class="pcite"></div>' +
      '<div class="pnav"><button type="button" class="btn" data-act="prev">← Trước</button><button type="button" class="btn primary" data-act="next">Bắt đầu</button></div><div class="keys"><kbd>←</kbd><kbd>→</kbd> bước · <kbd>R</kbd> phát lại · <kbd>Space</kbd> dừng</div></div>' +
      (learn ? '<div class="learn"><h4>Bạn sẽ hiểu</h4><ul>' + learn + "</ul></div>" : "") + "</aside></section>";

    this.root = this.host.querySelector(".scene");
    this.svg = this.root.querySelector(".stage-svg");
    this.codeEl = this.root.querySelector(".pcode");
    this.codeEl.open = this.codeOpen;
    this.codeEl.addEventListener("toggle", function () { self.codeOpen = self.codeEl.open; });
    this.root.addEventListener("submit", function (e) {
      var f = e.target.closest(".pnum");
      if (!f) return;
      e.preventDefault();
      var inp = f.querySelector("input"), v = inp.value.trim();
      if (!v) { inp.focus(); return; }
      self.answer(v);
    });
    this.root.addEventListener("click", function (e) {
      var po = e.target.closest(".popt");
      if (po && !po.disabled) { self.answer(+po.getAttribute("data-pi")); return; }
      var go = e.target.closest("[data-go]");
      if (go) { self.go(+go.getAttribute("data-go")); return; }
      var act = e.target.closest("[data-act]");
      if (!act) return;
      var k = act.getAttribute("data-act");
      if (k === "next") self.go(self.cur >= sc.steps.length - 1 ? 0 : self.cur + 1);
      if (k === "prev") self.go(Math.max(0, self.cur - 1));
      if (k === "replay") self.replay();
      if (k === "pause") self.togglePause();
      if (k === "skip-predict") self.skipPredict();
    });
    this.keyHandler = function (e) {
      if (!document.body.contains(self.root)) { document.removeEventListener("keydown", self.keyHandler); return; }
      var t = e.target, tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
      if (document.getElementById("dialog") && !document.getElementById("dialog").hidden) return;
      if (e.key === "ArrowRight") { e.preventDefault(); self.go(Math.min(sc.steps.length - 1, self.cur + 1)); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); self.go(Math.max(0, self.cur - 1)); }
      else if (e.key === "r" || e.key === "R") { self.replay(); }
      else if (e.key === " " && (t === self.root || self.root.contains(t) || t === document.body)) { e.preventDefault(); self.togglePause(); }
    };
    document.addEventListener("keydown", this.keyHandler);
    this.render(-1);
    var start = this.opts.start;
    if (typeof start === "number" && start >= 0 && start < sc.steps.length) this.go(start, true);
  };

  Scene.prototype.actorSvg = function (ac) {
    var p = this.pos[ac.id], w = SLAB_W, h = SLAB_H, d = SLAB_D;
    var top = "M" + p.x + " " + (p.y - h / 2) + " L" + (p.x + w / 2) + " " + p.y + " L" + p.x + " " + (p.y + h / 2) + " L" + (p.x - w / 2) + " " + p.y + "Z";
    var left = "M" + (p.x - w / 2) + " " + p.y + " L" + p.x + " " + (p.y + h / 2) + " L" + p.x + " " + (p.y + h / 2 + d) + " L" + (p.x - w / 2) + " " + (p.y + d) + "Z";
    var right = "M" + (p.x + w / 2) + " " + p.y + " L" + p.x + " " + (p.y + h / 2) + " L" + p.x + " " + (p.y + h / 2 + d) + " L" + (p.x + w / 2) + " " + (p.y + d) + "Z";
    var ic = ICON[ac.icon] || ICON.company;
    return '<g class="actor" data-a="' + esc(ac.id) + '" style="--ax:' + p.x + "px;--ay:" + p.y + 'px">' +
      '<ellipse class="shadow" cx="' + p.x + '" cy="' + (p.y + d + 4) + '" rx="' + (w * 0.55) + '" ry="' + (h * 0.42) + '"/>' +
      '<path class="ring" d="' + top + '"/>' +
      '<path class="f-left" d="' + left + '"/><path class="f-right" d="' + right + '"/><path class="f-top" d="' + top + '"/>' +
      '<g class="icon" transform="translate(' + (p.x - 15) + " " + (p.y - h / 2 - 30) + ') scale(1.25)"><rect class="ibg" x="-3" y="-3" width="30" height="30" rx="9"/><path d="' + ic + '"/></g>' +
      "<title>" + esc(ac.label + (ac.sub ? " — " + ac.sub : "")) + "</title></g>";
  };

  Scene.prototype.nameSvg = function (ac) {
    var b = this.nbox[ac.id], cx = b.x + b.w / 2;
    return '<g class="aname" data-a="' + esc(ac.id) + '"><rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="11"/><text class="nl" x="' + cx + '" y="' + (b.y + 16) + '" text-anchor="middle">' + esc(ac.label) + "</text>" +
      (ac.sub ? '<text class="ns" x="' + cx + '" y="' + (b.y + 30) + '" text-anchor="middle">' + esc(ac.sub) + "</text>" : "") + "</g>";
  };

  function overlap(a, b, m) {
    m = m || 0;
    var w = Math.min(a.x + a.w + m, b.x + b.w + m) - Math.max(a.x - m, b.x - m);
    var h = Math.min(a.y + a.h + m, b.y + b.h + m) - Math.max(a.y - m, b.y - m);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function textW(s, px) { return String(s || "").length * px; }

  /* Place each actor's body box (slab + icon) and choose a side for its name pill that touches nothing else. */
  Scene.prototype.layout = function () {
    var self = this, sc = this.sc;
    this.abox = {}; this.nbox = {};
    sc.actors.forEach(function (a) {
      var p = self.pos[a.id];
      self.abox[a.id] = { x: p.x - SLAB_W / 2 - 2, y: p.y - SLAB_H / 2 - ICON_UP, w: SLAB_W + 4, h: SLAB_H + SLAB_D + ICON_UP + 2 };
    });
    var placed = [];
    sc.actors.forEach(function (a) {
      var p = self.pos[a.id];
      var w = Math.max(72, Math.min(230, Math.max(textW(a.label, 7.4), textW(a.sub, 6.2)) + 24)), h = a.sub ? 38 : 24;
      var cands = [
        { x: p.x - w / 2, y: p.y + SLAB_H / 2 + SLAB_D + 8 },
        { x: p.x + SLAB_W / 2 + 10, y: p.y - h / 2 + 6 },
        { x: p.x - SLAB_W / 2 - 10 - w, y: p.y - h / 2 + 6 },
        { x: p.x - w / 2, y: p.y - SLAB_H / 2 - ICON_UP - 8 - h },
        { x: p.x + SLAB_W / 2 + 6, y: p.y + SLAB_H / 2 + SLAB_D - 4 },
        { x: p.x - SLAB_W / 2 - 6 - w, y: p.y + SLAB_H / 2 + SLAB_D - 4 }
      ];
      var best = null, bestCost = 1e18;
      cands.forEach(function (c, i) {
        var box = { x: c.x, y: c.y, w: w, h: h }, cost = i * 0.5;
        sc.actors.forEach(function (o) { if (o.id !== a.id) cost += overlap(box, self.abox[o.id], 6) * 10; });
        placed.forEach(function (q) { cost += overlap(box, q, 6) * 10; });
        if (cost < bestCost) { bestCost = cost; best = box; }
      });
      self.nbox[a.id] = best;
      placed.push(best);
    });
  };

  Scene.prototype.state = function (n) {
    /* actors visible, metric values and flow history after step n */
    var shown = {}, metrics = {}, ghosts = [], learned = {};
    for (var i = 0; i <= n; i++) {
      var s = this.sc.steps[i];
      (s.show || []).forEach(function (id) { shown[id] = true; });
      (s.hide || []).forEach(function (id) { delete shown[id]; });
      Object.keys(s.metrics || {}).forEach(function (k) { metrics[k] = s.metrics[k]; });
      (s.learned || []).forEach(function (k) { learned[k] = true; });
      if (i < n) (s.flows || []).forEach(function (f) { ghosts.push(f); });
    }
    return { shown: shown, metrics: metrics, ghosts: ghosts, learned: learned };
  };

  Scene.prototype.flowPath = function (f, k) {
    var a = this.pos[f.from], b = this.pos[f.to];
    if (!a || !b) return null;
    var ay = a.y - 6, by = b.y - 6;
    var dx = b.x - a.x, dy = by - ay, len = Math.sqrt(dx * dx + dy * dy) || 1;
    /* start and end at the slab edge, curve sideways so two-way flows do not overlap */
    var off = Math.min(46, SLAB_W * 0.5), sx = a.x + dx / len * off, sy = ay + dy / len * off * 0.6, ex = b.x - dx / len * off, ey = by - dy / len * off * 0.6;
    var bend = (k % 2 ? -1 : 1) * Math.min(60, len * 0.16), nx = -dy / len, ny = dx / len;
    var cx = (sx + ex) / 2 + nx * bend, cy = (sy + ey) / 2 + ny * bend;
    return { d: "M" + sx + " " + sy + " Q" + cx + " " + cy + " " + ex + " " + ey, sx: sx, sy: sy, cx: cx, cy: cy, ex: ex, ey: ey, nx: nx, ny: ny };
  };

  Scene.prototype.render = function (n) {
    var self = this, sc = this.sc, st = n >= 0 ? this.state(n) : { shown: {}, metrics: {}, ghosts: [], learned: {} };
    var step = n >= 0 ? sc.steps[n] : null, prevShown = n > 0 ? this.state(n - 1).shown : {};
    /* actors */
    this.root.querySelectorAll(".actor").forEach(function (g) {
      var id = g.getAttribute("data-a");
      var vis = !!st.shown[id];
      g.classList.toggle("on", vis);
      g.classList.toggle("enter", vis && !prevShown[id] && !self.reduce);
      g.classList.toggle("focus", !!(step && (step.focus || []).indexOf(id) >= 0));
      g.classList.toggle("alert", !!(step && (step.alert || []).indexOf(id) >= 0));
      g.classList.toggle("active", !!(step && (step.flows || []).some(function (f) { return f.from === id || f.to === id; })));
    });
    this.root.querySelectorAll(".aname").forEach(function (g) { g.classList.toggle("on", !!st.shown[g.getAttribute("data-a")]); });
    /* obstacles for flow labels: visible actors and their names */
    var obst = [];
    Object.keys(st.shown).forEach(function (id) { if (self.abox[id]) { obst.push(self.abox[id]); obst.push(self.nbox[id]); } });
    /* ghost flows (earlier steps), only between actors still on stage */
    var gh = "", seen = {};
    st.ghosts.forEach(function (f, k) {
      var key = f.from + ">" + f.to + ">" + f.kind;
      if (seen[key] || !st.shown[f.from] || !st.shown[f.to]) return;
      seen[key] = 1;
      var p = self.flowPath(f, k);
      if (p) gh += '<path class="ghost k-' + f.kind + '" d="' + p.d + '"/>';
    });
    this.svg.querySelector(".ghosts").innerHTML = gh;
    /* active flows with moving dots */
    var fl = "", lb = "";
    (step ? step.flows || [] : []).forEach(function (f, k) {
      var p = self.flowPath(f, k);
      if (!p) return;
      var pid = self.uid + "-p" + n + "-" + k;
      fl += '<path id="' + pid + '" class="flow k-' + f.kind + '" d="' + p.d + '" marker-end="url(#' + self.uid + "-m-" + f.kind + ')"/>';
      if (!self.reduce) {
        for (var j = 0; j < 3; j++) {
          fl += '<circle class="pk k-' + f.kind + '" r="' + (f.kind === "money" ? 5.5 : 4.5) + '"><animateMotion dur="2.4s" begin="' + (j * 0.8) + 's" repeatCount="indefinite" calcMode="linear"><mpath href="#' + pid + '"/></animateMotion></circle>';
        }
      }
      if (f.label) {
        var w = Math.max(56, f.label.length * 6.7 + 24), hgt = 24, vb = self.vb, best = null, bestCost = 1e18;
        [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82].forEach(function (t, ti) {
          var qx = (1 - t) * (1 - t) * p.sx + 2 * (1 - t) * t * p.cx + t * t * p.ex, qy = (1 - t) * (1 - t) * p.sy + 2 * (1 - t) * t * p.cy + t * t * p.ey;
          [0, 18, -18, 34, -34, 52, -52].forEach(function (o, oi) {
            var bx = { x: qx + p.nx * o - w / 2, y: qy + p.ny * o - hgt / 2, w: w, h: hgt };
            bx.x = Math.max(vb.x + 4, Math.min(vb.x + vb.w - w - 4, bx.x));
            bx.y = Math.max(vb.y + 4, Math.min(vb.y + vb.h - hgt - 4, bx.y));
            var cost = ti * 2 + oi * 3;
            obst.forEach(function (r) { cost += overlap(bx, r, 4) * 10; });
            if (cost < bestCost) { bestCost = cost; best = bx; }
          });
        });
        obst.push(best);
        lb += '<g class="fl-label k-' + f.kind + '"><rect x="' + best.x + '" y="' + best.y + '" width="' + w + '" height="' + hgt + '" rx="12"/><text x="' + (best.x + w / 2) + '" y="' + (best.y + 16.2) + '" text-anchor="middle">' + esc(f.label) + "</text></g>";
      }
    });
    this.svg.querySelector(".flows").innerHTML = fl;
    this.svg.querySelector(".labels").innerHTML = lb;
    if (this.paused && this.svg.pauseAnimations) this.svg.pauseAnimations();
    if (this.svg.setCurrentTime) { try { this.svg.setCurrentTime(0); } catch (e) { /* older engines */ } }
    /* metrics */
    var prev = n > 0 ? this.state(n - 1).metrics : {};
    this.root.querySelectorAll(".metric").forEach(function (m) {
      var id = m.getAttribute("data-m"), v = st.metrics[id];
      m.querySelector(".mv").textContent = v == null ? "–" : v;
      m.classList.toggle("set", v != null);
      m.classList.remove("bump");
      if (v != null && prev[id] !== v && n >= 0) { void m.offsetWidth; m.classList.add("bump"); }
    });
    /* timeline */
    this.root.querySelectorAll(".tl").forEach(function (b, k) { b.classList.toggle("on", k === n); b.classList.toggle("past", k < n); });
    this.root.querySelector(".tl-pos").textContent = n >= 0 ? "Bước " + (n + 1) + " / " + sc.steps.length : sc.steps.length + " bước";
    /* card */
    var card = this.root.querySelector(".stage-card");
    if (step && step.card) {
      card.hidden = false;
      card.innerHTML = "<h5>" + esc(step.card.title || "") + "</h5><table>" + (step.card.rows || []).map(function (r, k, all) {
        return "<tr" + (k === all.length - 1 && step.card.total ? ' class="tot"' : "") + "><td>" + textHtml(r[0]) + "</td><td>" + textHtml(r[1]) + "</td></tr>";
      }).join("") + "</table>" + (step.card.foot ? '<p>' + textHtml(step.card.foot) + "</p>" : "");
      this.placeCard(card);
    } else card.hidden = true;
    this.root.querySelector(".stage-hint").hidden = n >= 0;
    this.renderPanel(n);
    this.root.querySelectorAll(".learn li").forEach(function (li) { li.classList.toggle("ok", !!st.learned[+li.getAttribute("data-l")]); });
  };

  Scene.prototype.renderPanel = function (n) {
    var self = this, sc = this.sc, step = n >= 0 ? sc.steps[n] : null;
    var q = function (s) { return self.root.querySelector(s); };
    var panel = q(".panel"), pr = step && step.predict, pbox = q(".ppredict"), user = q(".puser"), code = this.codeEl;
    if (!step) {
      q(".pstep").textContent = "Trước khi bắt đầu";
      q(".ptag").className = "ptag"; q(".ptag").textContent = "";
      q(".ptitle").textContent = sc.title;
      q(".pbody").innerHTML = "<p>" + textHtml(sc.subtitle || "") + "</p>";
      q(".pkey").hidden = true; q(".pchg").hidden = true; q(".panel > .pcite").innerHTML = "";
      pbox.hidden = true; user.hidden = true; code.hidden = true; panel.classList.remove("gated");
      q('[data-act="next"]').textContent = "Bắt đầu →";
      q('[data-act="prev"]').disabled = true;
      return;
    }
    q(".pstep").textContent = "Bước " + (n + 1) + " / " + sc.steps.length;
    q(".ptag").className = "ptag t-" + step.tag; q(".ptag").textContent = TAGS[step.tag] || step.tag;
    q(".ptitle").textContent = step.title;
    q(".pbody").innerHTML = step.body || "";
    var key = q(".pkey");
    key.hidden = !step.key;
    key.innerHTML = step.key ? '<div class="kh">Ý chính</div><div>' + step.key + "</div>" : "";
    var chg = q(".pchg");
    chg.hidden = !(step.changes && step.changes.length);
    chg.innerHTML = step.changes && step.changes.length ? '<div class="kh">Điều vừa thay đổi</div><ul>' + step.changes.map(function (c) { return "<li>" + c + "</li>"; }).join("") + "</ul>" : "";
    /* layer 1: what the user sees on screen */
    user.hidden = !step.user_sees;
    user.innerHTML = step.user_sees ? '<div class="kh">Người dùng thấy gì</div><div>' + esc(step.user_sees) + "</div>" : "";
    /* layer 2: the code behind it, with the step's citations, in a drawer */
    var cites = step.cite && step.cite.length ? step.cite.join(" ") : "";
    if (step.code) {
      code.hidden = false;
      code.open = this.codeOpen;
      code.querySelector(".pcode-body").innerHTML = "<div>" + step.code + "</div>" + (cites ? '<div class="pcite"><div class="kh">Trong code</div>' + cites + "</div>" : "");
      q(".panel > .pcite").innerHTML = "";
    } else {
      code.hidden = true;
      q(".panel > .pcite").innerHTML = cites ? '<div class="kh">Trong code</div>' + cites : "";
    }
    /* guess before you look: the explanation stays folded until the learner answers or skips */
    if (pr) {
      var res = this.result(pr), open = !!res || !!this.revealed[pr.predict_id];
      pbox.hidden = false;
      pbox.innerHTML = this.predictHtml(pr, res, open);
      panel.classList.toggle("gated", !open);
    } else {
      pbox.hidden = true; pbox.innerHTML = "";
      panel.classList.remove("gated");
    }
    var nx = sc.steps[n + 1];
    q('[data-act="next"]').textContent = nx ? "Tiếp: " + (nx.short || "bước " + (n + 2)) + " →" : "Xem lại từ đầu ↺";
    q('[data-act="prev"]').disabled = n <= 0;
  };

  Scene.prototype.result = function (pr) {
    var id = pr.predict_id;
    if (this.answers[id]) return this.answers[id];
    var st = this.opts.predictState ? this.opts.predictState(id) : null;
    return st && st.value != null ? { value: st.value, ok: !!st.ok } : null;
  };

  Scene.prototype.predictHtml = function (pr, res, open) {
    var h = '<div class="kh">Đoán trước</div><p class="pq">' + esc(pr.question) + "</p>";
    if (pr.kind === "number") {
      h += '<form class="pnum" novalidate><input type="text" inputmode="decimal" autocomplete="off" aria-label="Con số bạn đoán" placeholder="Nhập một số"' +
        (res ? ' value="' + esc(res.value) + '" disabled' : "") + '><button type="submit" class="btn small primary"' + (res ? " disabled" : "") + ">Kiểm tra</button></form>";
    } else {
      h += '<div class="popts">' + pr.options.map(function (o, i) {
        var cls = "popt";
        if (res) { if (i === pr.answer) cls += " right"; else if (i === res.value) cls += " wrong"; }
        return '<button type="button" class="' + cls + '" data-pi="' + i + '"' + (res ? " disabled" : "") + "><b>" + "ABCDEFG".charAt(i) + "</b><span>" + esc(o) + "</span></button>";
      }).join("") + "</div>";
    }
    if (res) {
      h += '<div class="pres ' + (res.ok ? "ok" : "no") + '"><b>' + (res.ok ? "Đúng." : "Chưa đúng.") + "</b> " +
        (pr.kind === "number" && !res.ok ? "Đáp án: <b>" + esc(pr.answer) + "</b>. " : "") + esc(pr.explain) +
        (res.ok ? "" : '<div class="pnote">Câu này đã vào phần Ôn tập để hỏi lại.</div>') + "</div>";
    } else if (open) {
      h += '<div class="pres"><b>Đáp án:</b> ' + esc(pr.kind === "number" ? pr.answer : pr.options[pr.answer]) + ". " + esc(pr.explain) + "</div>";
    } else {
      h += '<div class="pgate"><span>Đoán trước rồi mới xem giải thích. Đoán sai cũng được: câu sai vào Ôn tập.</span><button type="button" class="btn small" data-act="skip-predict">Bỏ qua, xem giải thích</button></div>';
    }
    return h;
  };

  Scene.prototype.answer = function (v) {
    var step = this.sc.steps[this.cur], pr = step && step.predict;
    if (!pr || this.result(pr)) return;
    var ok = pr.kind === "number" ? checkNumber(v, pr.answer) : v === pr.answer;
    this.answers[pr.predict_id] = { value: v, ok: ok };
    if (this.opts.onPredict) this.opts.onPredict(pr, { value: v, ok: ok });
    this.renderPanel(this.cur);
    var res = this.root.querySelector(".pres");
    if (res && res.focus) { res.setAttribute("tabindex", "-1"); res.focus({ preventScroll: true }); }
  };

  Scene.prototype.skipPredict = function () {
    var step = this.sc.steps[this.cur], pr = step && step.predict;
    if (!pr) return;
    this.revealed[pr.predict_id] = true;
    this.renderPanel(this.cur);
  };

  /* Put the card in the stage corner that covers the fewest visible blocks, names and labels. */
  Scene.prototype.placeCard = function (card) {
    var stage = card.parentNode, self = this;
    card.classList.remove("inline");
    var corners = [{ right: "14px", bottom: "14px" }, { left: "14px", bottom: "14px" }, { right: "14px", top: "14px" }, { left: "14px", top: "14px" }];
    var items = [];
    this.svg.querySelectorAll(".actor.on, .aname.on, .fl-label").forEach(function (el) { items.push(el.getBoundingClientRect()); });
    var best = 0, bestCost = Infinity;
    corners.forEach(function (c, i) {
      card.style.left = card.style.right = card.style.top = card.style.bottom = "";
      Object.keys(c).forEach(function (k) { card.style[k] = c[k]; });
      var r = card.getBoundingClientRect(), cost = i * 10;
      items.forEach(function (b) {
        var w = Math.min(r.right, b.right) - Math.max(r.left, b.left), h = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
        if (w > 0 && h > 0) cost += w * h;
      });
      if (cost < bestCost) { bestCost = cost; best = i; }
    });
    card.style.left = card.style.right = card.style.top = card.style.bottom = "";
    Object.keys(corners[best]).forEach(function (k) { card.style[k] = corners[best][k]; });
    /* no free corner: show the card under the stage instead of on top of it */
    var inline = bestCost - best * 10 > 400;
    card.classList.toggle("inline", inline);
    if (inline) { card.style.left = card.style.right = card.style.top = card.style.bottom = ""; }
    self.cardCost = inline ? 0 : bestCost - best * 10;
  };

  Scene.prototype.go = function (n, silent) {
    this.cur = n;
    this.render(n);
    if (this.opts.onStep) this.opts.onStep(n, this.sc.steps.length, silent);
  };
  Scene.prototype.replay = function () { if (this.cur >= 0) { this.paused = false; this.setPauseLabel(); this.render(this.cur); } };
  Scene.prototype.togglePause = function () {
    this.paused = !this.paused;
    if (this.svg.pauseAnimations) { if (this.paused) this.svg.pauseAnimations(); else this.svg.unpauseAnimations(); }
    this.root.classList.toggle("paused", this.paused);
    this.setPauseLabel();
  };
  Scene.prototype.setPauseLabel = function () {
    var b = this.root.querySelector('[data-act="pause"]');
    b.textContent = this.paused ? "▶ Chạy tiếp" : "❚❚ Dừng";
    this.root.classList.toggle("paused", this.paused);
  };

  /* Walk every step and report boxes that overlap (for authors and tests). */
  Scene.prototype.audit = function () {
    var self = this, issues = [];
    var box = function (el) { var b = el.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    for (var n = 0; n < this.sc.steps.length; n++) {
      this.render(n);
      var items = [];
      this.root.querySelectorAll(".actor.on").forEach(function (g) { items.push({ k: "actor:" + g.getAttribute("data-a"), a: g.getAttribute("data-a"), b: box(g.querySelector(".f-left").parentNode) }); });
      this.root.querySelectorAll(".aname.on").forEach(function (g) { items.push({ k: "name:" + g.getAttribute("data-a"), a: g.getAttribute("data-a"), b: box(g) }); });
      this.root.querySelectorAll(".fl-label").forEach(function (g, i) { items.push({ k: "flow-label:" + g.textContent, a: null, b: box(g) }); });
      for (var i = 0; i < items.length; i++) for (var j = i + 1; j < items.length; j++) {
        if (items[i].a && items[i].a === items[j].a) continue;
        var o = overlap(items[i].b, items[j].b, 0);
        if (o > 20) issues.push({ step: n + 1, a: items[i].k, b: items[j].k, area: Math.round(o) });
      }
      if (this.cardCost > 400) issues.push({ step: n + 1, a: "card", b: "covers stage items", area: Math.round(this.cardCost) });
      this.cardCost = 0;
      var vb = this.vb;
      items.forEach(function (it) { var b = it.b; if (b.x < vb.x || b.y < vb.y || b.x + b.w > vb.x + vb.w || b.y + b.h > vb.y + vb.h) issues.push({ step: n + 1, a: it.k, b: "outside stage", area: 0 }); });
    }
    this.render(this.cur);
    return issues;
  };

  window.Scenes = { mount: function (host, sc, opts) { return new Scene(host, sc, opts); }, TAGS: TAGS, FLOW: FLOW, ICONS: Object.keys(ICON), checkNumber: checkNumber, numberReadings: numberReadings };
})();
