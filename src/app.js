/* TechCoop Academy: app shell, routing, progress, quizzes, review, team progress. */
(function () {
  "use strict";
  var D = window.Diagrams, esc = D.esc;
  var DATA = null, LESSONS = {}, ORDER = [], NODES = {}, TERMS = {};
  var main = document.getElementById("main");
  var LEVEL_N = { start: 0, foundation: 1, theory: 2, practice: 3, advanced: 4, mastery: 5 };
  var KIND_VI = { story: "Câu chuyện", concept: "Khái niệm", flow: "Luồng", lab: "Thực hành", reference: "Tra cứu", checkpoint: "Kiểm tra mốc" };
  var INTERVALS = [0, 0, 1, 3, 7, 16, 35]; /* days for Leitner boxes 1..6 */
  var DAY = 864e5;

  /* ------------------------------------------------------------------ storage (per viewer, best effort) */
  var mem = {};
  function load(k, d) { try { var v = localStorage.getItem("tca." + k); return v ? JSON.parse(v) : d; } catch (e) { return k in mem ? mem[k] : d; } }
  function save(k, v) { mem[k] = v; try { localStorage.setItem("tca." + k, JSON.stringify(v)); } catch (e) { /* private mode: keep in memory */ } }
  var P = load("progress", null) || { lessons: {}, steps: {}, srs: {} };
  function normP(x) { x.lessons = x.lessons || {}; x.steps = x.steps || {}; x.srs = x.srs || {}; x.predict = x.predict || {}; return x; }
  normP(P);
  var role = load("role", "");
  function persist() { save("progress", P); syncCloud(); updateChrome(); }

  /* ------------------------------------------------------------------ helpers */
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function roleObj(id) { var r = null; (DATA.curriculum.roles || []).forEach(function (x) { if (x.id === id) r = x; }); return r; }
  function levelObj(id) { var r = null; (DATA.curriculum.levels || []).forEach(function (x) { if (x.id === id) r = x; }); return r || { id: id, name: id }; }
  function partOf(lid) { var r = null; (DATA.curriculum.parts || []).forEach(function (p) { if (p.lessons.indexOf(lid) >= 0) r = p; }); return r; }
  function inRole(l, r) { return !r || l.roles.indexOf("all") >= 0 || l.roles.indexOf(r) >= 0; }
  function track(r) { return ORDER.map(function (id) { return LESSONS[id]; }).filter(function (l) { return inRole(l, r); }); }
  function isDone(id) { return !!(P.lessons[id] && P.lessons[id].done); }
  function fmtMin(m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + " giờ" + (r ? " " + r + " phút" : "") : r + " phút"; }
  function lvBars(level) {
    var n = LEVEL_N[level] || 0, h = '<span class="lv-bars" aria-hidden="true">';
    for (var i = 0; i < 5; i++) h += "<i" + (i < n ? ' class="on"' : "") + "></i>";
    return '<span class="lv">' + h + "</span>" + esc(levelObj(level).short || levelObj(level).name) + "</span>";
  }
  /* Deterministic option order per question: the same learner and every other learner see the same order,
     but the authored position of the right answer no longer leaks. Progress keeps the authored index. */
  function hash32(str) { var h = 0x811c9dc5; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  function seededOrder(seed, n) {
    var a = [], x = hash32(String(seed)) || 1;
    for (var i = 0; i < n; i++) a.push(i);
    var rnd = function () { x = (x + 0x6D2B79F5) | 0; var t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (var j = n - 1; j > 0; j--) { var k = Math.floor(rnd() * (j + 1)), tmp = a[j]; a[j] = a[k]; a[k] = tmp; }
    return a;
  }
  function optButtons(q, seed) {
    return seededOrder(seed, q.opts.length).map(function (j, pos) { return '<button type="button" class="opt" data-o="' + j + '"><b>' + "ABCDEFG".charAt(pos) + "</b><span>" + q.opts[j].t + "</span></button>"; }).join("");
  }
  function todayIso() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function addDays(iso, n) { var d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function fmtDate(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : (iso || "–"); }
  function ownerObj(id) { var r = null; (DATA.owners || []).forEach(function (o) { if (o.id === id) r = o; }); return r; }
  function ownerName(id) { var o = ownerObj(id); return o ? o.name : (id || "Chưa gán"); }
  /* Freshness: "over" when review_due or valid_until has passed, "soon" when review_due is within 30 days. */
  function freshness(l) {
    var t = todayIso(), why = [];
    if (l.valid_until && l.valid_until < t) why.push("Dữ kiện hết hiệu lực từ " + fmtDate(l.valid_until));
    if (l.review_due && l.review_due < t) why.push("Quá hạn rà lại từ " + fmtDate(l.review_due));
    if (why.length) return { state: "over", why: why };
    if (l.review_due && l.review_due <= addDays(t, 30)) return { state: "soon", why: ["Sắp tới hạn rà lại " + fmtDate(l.review_due)] };
    return { state: "ok", why: [] };
  }
  function kindChip(k) { return '<span class="kind k-' + k + '">' + esc(KIND_VI[k] || k) + "</span>"; }
  function statusIcon(id) {
    if (isDone(id)) return '<span class="done-tick" title="Đã xong"><svg viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7"/></svg></span>';
    var started = Object.keys(P.steps).some(function (k) { return k.indexOf(id + "#") === 0; }) || P.lessons[id];
    var v = started ? 0.35 : 0, c = 2 * Math.PI * 8;
    return '<svg class="status-ring" viewBox="0 0 22 22" aria-hidden="true"><circle class="t" cx="11" cy="11" r="8"/><circle class="v" cx="11" cy="11" r="8" stroke-dasharray="' + (c * v) + " " + c + '"/></svg>';
  }
  function nextLesson(r) {
    var t = track(r);
    for (var i = 0; i < t.length; i++) if (!isDone(t[i].id)) return t[i];
    return null;
  }
  function stats(list) {
    var done = list.filter(function (l) { return isDone(l.id); });
    var min = list.reduce(function (s, l) { return s + (+l.minutes || 0); }, 0);
    var left = list.filter(function (l) { return !isDone(l.id); }).reduce(function (s, l) { return s + (+l.minutes || 0); }, 0);
    return { total: list.length, done: done.length, min: min, left: left, pct: list.length ? Math.round(100 * done.length / list.length) : 0 };
  }
  /* Full-screen for diagrams, maps and stages: native Fullscreen API when the frame allows it, otherwise a fixed overlay. */
  var FS_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var FS_EXIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  function fsTarget(el) { return el.classList.contains("scene-ctl") ? el.closest(".scene") : el.closest(".blk-frame"); }
  function isFs(t) { return t.classList.contains("fs-on") || document.fullscreenElement === t; }
  function setFsButtons() {
    $$(".fs-btn").forEach(function (b) {
      var t = fsTarget(b.parentNode), on = !!(t && isFs(t));
      if (b.getAttribute("data-on") === String(on)) return;
      b.setAttribute("data-on", String(on));
      b.innerHTML = on ? FS_EXIT : FS_ICON;
      b.setAttribute("aria-label", on ? "Thoát toàn màn hình" : "Xem toàn màn hình");
      b.title = on ? "Thoát toàn màn hình (Esc)" : "Xem toàn màn hình";
    });
  }
  function toggleFs(t) {
    if (isFs(t)) {
      if (document.fullscreenElement === t && document.exitFullscreen) document.exitFullscreen().catch(function () { });
      t.classList.remove("fs-on"); document.body.classList.remove("fs-lock"); setFsButtons(); return;
    }
    var overlay = function () { t.classList.add("fs-on"); document.body.classList.add("fs-lock"); setFsButtons(); };
    if (t.requestFullscreen) t.requestFullscreen().then(setFsButtons, overlay); else overlay();
  }
  function addFsButtons(root) {
    var added = 0;
    $$(".blk-frame > .blk-head, .scene-ctl", root).forEach(function (head) {
      if (head.querySelector(":scope > .fs-btn") || head.closest(".quiz, .lab, .check")) return;
      added++;
      var b = document.createElement("button");
      b.type = "button"; b.className = "fs-btn";
      b.addEventListener("click", function (e) { e.stopPropagation(); var t = fsTarget(head); if (t) toggleFs(t); });
      head.appendChild(b);
    });
    if (added) setFsButtons();
  }
  document.addEventListener("fullscreenchange", setFsButtons);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var dl = document.getElementById("dialog");
    if (dl && !dl.hidden) { closeDialog(); return; }
    var t = $(".fs-on");
    if (t) { t.classList.remove("fs-on"); document.body.classList.remove("fs-lock"); setFsButtons(); }
  });
  new MutationObserver(function () { addFsButtons(main); }).observe(main, { childList: true, subtree: true });

  function addCopyButtons(root) {
    $$("pre.code", root).forEach(function (pre) {
      if ($(".copy", pre)) return;
      var b = document.createElement("button");
      b.className = "copy"; b.type = "button"; b.textContent = "Chép";
      b.addEventListener("click", function () {
        var txt = pre.querySelector("code").textContent.replace(/^\$ /gm, "");
        var done = function () { b.textContent = "Đã chép"; setTimeout(function () { b.textContent = "Chép"; }, 1400); };
        try { navigator.clipboard.writeText(txt).then(done, function () { selectText(pre); }); } catch (e) { selectText(pre); }
      });
      pre.appendChild(b);
    });
  }
  function selectText(el) { var r = document.createRange(); r.selectNodeContents(el.querySelector("code") || el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Đã chọn sẵn, bấm Cmd+C để chép"); }

  /* ------------------------------------------------------------------ chrome */
  function updateChrome() {
    var r = roleObj(role);
    $("#roleLabel").textContent = r ? r.name : "Chọn vai trò";
    var t = track(role), s = stats(t);
    $("#sideProgress").innerHTML = '<div class="sp-title">' + esc(r ? "Lộ trình " + r.short : "Toàn bộ khoá học") + '</div><div class="sp-num">' + s.done + "/" + s.total + ' bài</div><div class="meter" style="margin:8px 0 6px"><i style="width:' + s.pct + '%"></i></div><div class="muted" style="font-size:12.5px">Còn khoảng ' + fmtMin(s.left) + "</div>";
    var due = dueCards().length, rc = $("#reviewCount");
    rc.hidden = !due; rc.textContent = due;
  }
  function setNav(route) {
    var key = route.indexOf("l-") === 0 ? "path" : route.indexOf("svc-") === 0 ? "services" : route.indexOf("g-") === 0 ? "glossary" : route;
    $$(".nav-link").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-nav") === key); });
  }

  /* ------------------------------------------------------------------ role dialog */
  function roleDialog() {
    var dlg = document.getElementById("dialog");
    var roles = DATA.curriculum.roles || [];
    dlg.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlgTitle"><h2 id="dlgTitle">Bạn vào TechCoop với vai trò nào?</h2><p class="muted" style="margin:0">Lộ trình sẽ chỉ hiện các bài cần cho vai trò này. Có thể đổi bất cứ lúc nào.</p><div class="grid c2">' +
      roles.map(function (r) {
        var t = stats(track(r.id));
        return '<button type="button" class="role-card' + (r.id === role ? " on" : "") + '" data-role="' + r.id + '"><h3>' + esc(r.name) + "</h3><p>" + esc(r.desc) + '</p><span class="meta">' + t.total + " bài · khoảng " + fmtMin(t.min) + "</span></button>";
      }).join("") + '</div><div class="row" style="margin-top:18px;justify-content:space-between"><button type="button" class="btn" data-role="">Xem toàn bộ khoá học</button><button type="button" class="btn" data-close="1">Đóng</button></div></div>';
    dlg.hidden = false;
    var first = $(".role-card", dlg);
    if (first) first.focus();
    dlg.onclick = function (e) {
      var b = e.target.closest("[data-role]");
      if (b) { role = b.getAttribute("data-role"); save("role", role); dlg.hidden = true; persist(); route(); return; }
      if (e.target === dlg || e.target.closest("[data-close]")) dlg.hidden = true;
    };
    dlg.onkeydown = function (e) { if (e.key === "Escape") dlg.hidden = true; };
  }

  /* ------------------------------------------------------------------ views */
  function viewHome() {
    var r = roleObj(role), t = track(role), s = stats(t), nx = nextLesson(role);
    var all = stats(track(""));
    var svcCount = DATA.system.nodes.filter(function (n) { return n.service; }).length;
    var flows = ORDER.filter(function (id) { return LESSONS[id].kind === "flow"; }).length;
    var h = '<div class="page"><section class="hero"><div class="eyebrow">Học viện kỹ thuật TechCoop</div><h1>Từ ngày đầu đến khi tự ship được thay đổi xuyên hệ thống</h1>' +
      "<p>Một lộ trình có thứ tự cho người mới vào team Tech: hiểu nghiệp vụ, đọc được kiến trúc, đi theo từng luồng dữ liệu qua code thật, rồi tự làm lab trên máy mình. Mọi khẳng định đều dẫn về file trong repo.</p>" +
      '<div class="row">' + (nx ? '<a class="btn primary" href="#l-' + nx.id + '">' + (s.done ? "Học tiếp: " : "Bắt đầu: ") + esc(nx.title) + "</a>" : "") +
      '<a class="btn" href="#map">Xem bản đồ hệ thống</a><button class="btn" type="button" id="pickRole">' + (r ? "Đổi vai trò (" + esc(r.short) + ")" : "Chọn vai trò") + "</button></div>" +
      '<div class="hero-stats"><div><b>' + all.total + "</b><span>bài học</span></div><div><b>" + (all.min >= 60 ? Math.round(all.min / 60) + " giờ" : all.min + " phút") + "</b><span>tổng thời lượng</span></div><div><b>" + flows + "</b><span>luồng end-to-end</span></div><div><b>" + svcCount +
      "</b><span>hệ thống</span></div><div><b>" + DATA.glossary.length + "</b><span>thuật ngữ</span></div></div></section>";

    if (!r) {
      h += '<section class="section"><div class="section-head"><div><div class="eyebrow">Bước 1</div><h2>Chọn vai trò để có lộ trình riêng</h2></div></div><div class="grid c3">' +
        (DATA.curriculum.roles || []).map(function (x) {
          var tt = stats(track(x.id));
          return '<button type="button" class="role-card" data-role="' + x.id + '"><h3>' + esc(x.name) + "</h3><p>" + esc(x.desc) + '</p><span class="meta">' + tt.total + " bài · khoảng " + fmtMin(tt.min) + "</span></button>";
        }).join("") + "</div></section>";
    } else if (nx) {
      var p = partOf(nx.id);
      h += '<section class="section"><div class="card next-card"><div><div class="row">' + lvBars(nx.level) + kindChip(nx.kind) + '<span class="muted" style="font-size:13px">' + nx.minutes + " phút" + (p ? " · " + esc(p.title) : "") + "</span></div><h3>" + esc(nx.title) + '</h3><p class="muted" style="margin:0">' + esc(nx.summary) +
        '</p></div><a class="btn primary" href="#l-' + nx.id + '">Học bài này →</a></div></section>';
    } else {
      h += '<section class="section"><div class="card next-card"><div><div class="eyebrow">Hoàn thành</div><h3>Bạn đã xong toàn bộ lộ trình ' + esc(r.short) + '</h3><p class="muted" style="margin:0">Giữ kiến thức bằng phần Ôn tập, hoặc mở rộng sang lộ trình của vai trò khác.</p></div><a class="btn primary" href="#review">Ôn tập →</a></div></section>';
    }

    h += '<section class="section"><div class="section-head"><div><div class="eyebrow">Đường cong học</div><h2>Sáu chặng, từ định hướng đến làm chủ</h2></div><a href="#path">Mở lộ trình chi tiết →</a></div><div class="ladder">' +
      (DATA.curriculum.levels || []).map(function (lv, i) {
        var lt = t.filter(function (l) { return l.level === lv.id; }), ls = stats(lt);
        return '<a href="#path" data-level="' + lv.id + '"><div class="n">N' + i + "</div><h3>" + esc(lv.name) + "</h3><p>" + esc(lv.desc) + '</p><div class="meter"><i style="width:' + ls.pct + '%"></i></div><div class="m">' + ls.done + "/" + ls.total + " bài · " + fmtMin(ls.min) + "</div></a>";
      }).join("") + "</div></section>";

    h += '<section class="section"><div class="section-head"><div><div class="eyebrow">Các phần của khoá</div><h2>Nội dung theo chủ đề</h2></div></div><div class="grid c3">' +
      (DATA.curriculum.parts || []).map(function (p) {
        var pl = p.lessons.map(function (id) { return LESSONS[id]; }).filter(Boolean), ps = stats(pl), mine = pl.filter(function (l) { return inRole(l, role); }).length;
        return '<a class="card svc-card" href="#l-' + (pl[0] ? pl[0].id : "") + '"><div class="eyebrow">' + esc(p.code || "") + "</div><h3>" + esc(p.title) + "</h3><p>" + esc(p.desc || "") + '</p><div class="meter" style="margin-top:6px"><i style="width:' + ps.pct + '%"></i></div><span class="stack">' + pl.length + " bài" + (role ? " · " + mine + " trong lộ trình của bạn" : "") + " · " + fmtMin(ps.min) + "</span></a>";
      }).join("") + "</div></section></div>";
    main.innerHTML = h;
    var pr = $("#pickRole");
    if (pr) pr.onclick = roleDialog;
    $$(".role-card[data-role]", main).forEach(function (b) { b.onclick = function () { role = b.getAttribute("data-role"); save("role", role); persist(); route(); }; });
  }

  var pathFilter = "";
  var LAYER_VI = { start: "Orientation", mong: "Business", khung: "Systems", phong: "Tracks", mai: "Milestones" };
  function partLessons(p) { return p.lessons.map(function (id) { return LESSONS[id]; }).filter(Boolean); }
  function electives(r) { var ro = roleObj(r); return ro && ro.branch && ro.branch.electives ? ro.branch.electives : []; }
  function fitText(s, max) { s = String(s || ""); var lim = Math.floor(max / 7.2); return s.length > lim ? s.slice(0, lim - 1) + "…" : s; }

  /* The curriculum as a top-down tree: orientation, business, systems, engineering core, tracks, milestones. */
  function houseSvg(r) {
    var parts = DATA.curriculum.parts || [], byLayer = {};
    parts.forEach(function (p) { var k = p.layer || "phong"; (byLayer[k] = byLayer[k] || []).push(p); });
    var corridor = (byLayer.phong || []).filter(function (p) { return p.id === "r0"; });
    var wings = (byLayer.phong || []).filter(function (p) { return p.id !== "r0"; });
    var rows = [["start", byLayer.start || []], ["mong", byLayer.mong || []], ["khung", byLayer.khung || []], ["corridor", corridor], ["wings", wings], ["mai", byLayer.mai || []]].filter(function (x) { return x[1].length; });
    var W = 1000, rowH = 92, bh = 58, top = 14, out = "", centers = [];
    var ro = roleObj(r), home = ro && ro.branch ? ro.branch.home_wing : "";
    rows.forEach(function (row, ri) {
      var list = row[1], n = list.length, gap = 12, labelW = 92, avail = W - labelW - 10, bw = Math.min(210, (avail - gap * (n - 1)) / n);
      var total = n * bw + (n - 1) * gap, x0 = labelW + (avail - total) / 2, y = top + ri * rowH, cs = [];
      var lname = row[0] === "corridor" ? "Tracks" : row[0] === "wings" ? "" : LAYER_VI[row[0]];
      if (lname) out += '<text class="hl" x="8" y="' + (y + bh / 2 + 4) + '">' + esc(lname) + "</text>";
      list.forEach(function (p, k) {
        var x = x0 + k * (bw + gap), pl = partLessons(p), mine = pl.filter(function (l) { return inRole(l, r); }), st = stats(mine);
        var cls = "hb" + (r && !mine.length ? " off" : "") + (p.id === home ? " home" : "") + (st.total && st.done === st.total ? " full" : "");
        out += '<g class="' + cls + '" data-part="' + p.id + '" tabindex="0" role="button" aria-label="' + esc(p.title + ": " + st.done + "/" + st.total) + '">' +
          '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="10"/>' +
          '<text class="hc" x="' + (x + 10) + '" y="' + (y + 17) + '">' + esc(p.code || "") + (p.id === home ? " · track của bạn" : "") + "</text>" +
          '<text class="ht" x="' + (x + 10) + '" y="' + (y + 34) + '">' + esc(fitText(p.short || p.title, bw - 20)) + "</text>" +
          '<rect class="hm" x="' + (x + 10) + '" y="' + (y + 43) + '" width="' + (bw - 20) + '" height="5" rx="2.5"/><rect class="hv" x="' + (x + 10) + '" y="' + (y + 43) + '" width="' + ((bw - 20) * (st.total ? st.done / st.total : 0)) + '" height="5" rx="2.5"/>' +
          "<title>" + esc(p.title + " — " + (mine.length ? st.done + "/" + st.total + " bài trong lộ trình của bạn" : "không có bài cho vai trò này")) + "</title></g>";
        cs.push({ x: x + bw / 2, y: y, b: y + bh, off: r && !mine.length });
      });
      centers.push(cs);
    });
    var lines = "";
    for (var i = 1; i < centers.length; i++) {
      var prev = centers[i - 1], cur = centers[i], py = prev[0].b, cy = cur[0].y, my = (py + cy) / 2;
      var px0 = prev[0].x, px1 = prev[prev.length - 1].x, mid = (px0 + px1) / 2;
      lines += '<path class="hk" d="M' + px0 + " " + my + " H" + px1 + '"/>';
      prev.forEach(function (c) { lines += '<path class="hk" d="M' + c.x + " " + py + " V" + my + '"/>'; });
      lines += '<path class="hk" d="M' + Math.min(cur[0].x, mid) + " " + my + " H" + Math.max(cur[cur.length - 1].x, mid) + '"/>';
      cur.forEach(function (c) { lines += '<path class="hk' + (c.off ? " off" : "") + '" d="M' + c.x + " " + my + " V" + cy + '"/>'; });
    }
    var H = top + rows.length * rowH - (rowH - bh) + 8;
    return '<svg class="house" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Lộ trình khoá học: Orientation, Business, Systems, Tracks, Milestones">' + lines + out + "</svg>";
  }

  function viewPath() {
    var r = roleObj(role), t = track(role), s = stats(t), el = electives(role);
    var parts = DATA.curriculum.parts || [];
    var h = '<div class="page"><div class="eyebrow">Lộ trình</div><h1 style="margin:6px 0 8px">' + esc(r ? r.name : "Toàn bộ khoá học") + '</h1><p class="lead">' +
      esc(r ? (r.branch && r.branch.diverges) || r.path || r.desc : "Ai cũng đi qua Orientation, Business và Systems. Sau đó mỗi vai trò rẽ vào track của mình. Chọn vai trò để thấy đúng nhánh.") + "</p>" +
      '<div class="row" style="margin:14px 0 6px"><span class="chip brand">' + s.done + "/" + s.total + ' bài xong</span><span class="chip">Còn khoảng ' + fmtMin(s.left) + "</span>" +
      (r && r.branch && r.branch.hours_realistic ? '<span class="chip">Thực tế khoảng ' + esc(r.branch.hours_realistic) + " giờ kể cả làm lab</span>" : "") +
      '<button class="btn small" type="button" id="pickRole2">' + (r ? "Đổi vai trò" : "Chọn vai trò") + "</button></div>" +
      '<div class="blk-frame house-frame"><div class="blk-head"><div><span class="tag">Lộ trình</span><span class="ttl">Đi từ trên xuống: phần chung cho mọi người, rồi rẽ vào track của bạn</span></div></div><div class="blk-body scroll-x">' + houseSvg(role) + "</div></div>";
    var layer = "";
    parts.forEach(function (p) {
      var lt = partLessons(p).filter(function (l) { return inRole(l, role); });
      if (!lt.length) return;
      var ps = stats(lt);
      if (p.layer !== layer) { layer = p.layer; h += '<h2 class="layer-title">' + esc(LAYER_VI[layer] || "") + "</h2>"; }
      h += '<section class="track-level" id="part-' + p.id + '"><div class="track-level-head"><div class="lvn">' + esc(p.code || "") + "</div><div><h2>" + esc(p.title) + "</h2><p>" + esc(p.desc || "") + " · " + ps.done + "/" + ps.total + " · " + fmtMin(ps.min) + '</p></div></div><ul class="lesson-list">';
      lt.forEach(function (l) {
        var miss = l.prereq.filter(function (x) { return !isDone(x) && LESSONS[x]; });
        h += '<li><a class="lesson-row" href="#l-' + l.id + '">' + statusIcon(l.id) + '<div><div class="t">' + esc(l.title) + (el.indexOf(l.id) >= 0 ? ' <span class="chip">Tự chọn</span>' : "") + '</div><div class="s">' + esc(l.summary || "") +
          (miss.length && !isDone(l.id) ? ' <span class="chip warn" title="Nên học trước">cần học trước ' + miss.length + " bài</span>" : "") + '</div></div><div class="r">' + kindChip(l.kind) + "<span>" + l.minutes + "′</span></div></a></li>";
      });
      h += "</ul></section>";
    });
    main.innerHTML = h + "</div>";
    $("#pickRole2").onclick = roleDialog;
    $$(".house .hb", main).forEach(function (g) {
      var go = function () { var target = document.getElementById("part-" + g.getAttribute("data-part")); if (target) target.scrollIntoView({ behavior: "smooth", block: "start" }); };
      g.addEventListener("click", go);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  function viewMap() {
    main.innerHTML = '<div class="page"><div class="eyebrow">Kiến trúc</div><h1 style="margin:6px 0 8px">Bản đồ hệ thống</h1><p class="lead">Toàn cảnh các sản phẩm, service và cách chúng nói chuyện với nhau, theo <a class="cite" href="https://github.com/Techcoop-vn/techcoop-architecture/blob/main/system-map.md" target="_blank" rel="noopener"><span class="cite-repo">techcoop-architecture</span><code>system-map.md</code></a>. Đọc từ trên xuống: người dùng → giao diện → backend → lõi dữ liệu → hạ tầng và hệ thống ngoài.</p><div id="bigmap" class="blk"></div>' +
      '<div class="grid c2" style="margin-top:8px">' + (DATA.system.rules || []).map(function (x) { return '<div class="card" style="padding:16px 18px"><div class="eyebrow">' + esc(x.k) + '</div><p style="margin:6px 0 0;color:var(--fg)">' + esc(x.v) + "</p></div>"; }).join("") + "</div></div>";
    D.systemMap($("#bigmap"), DATA.system, {});
  }

  function viewFlows() {
    var fl = ORDER.map(function (id) { return LESSONS[id]; }).filter(function (l) { return l.kind === "flow"; });
    var h = '<div class="page-narrow"><div class="eyebrow">Đi theo dữ liệu</div><h1 style="margin:6px 0 8px">Luồng nghiệp vụ end-to-end</h1><p class="lead">Mỗi bài đi theo một yêu cầu thật qua nhiều hệ thống: ai bấm gì, request đi qua service nào, ghi vào bảng nào, phát sự kiện gì. Có sơ đồ tuần tự bấm từng bước và đường dẫn tới code.</p><ul class="lesson-list" style="margin-top:20px">';
    fl.forEach(function (l) {
      var nd = l.blocks.filter(function (b) { return b.type === "seq" || b.type === "tour" || b.type === "states"; }).length;
      h += '<li><a class="lesson-row" href="#l-' + l.id + '">' + statusIcon(l.id) + '<div><div class="t">' + esc(l.title) + '</div><div class="s">' + esc(l.summary || "") + '</div></div><div class="r">' + lvBars(l.level) + "<span>" + nd + " sơ đồ</span><span>" + l.minutes + "′</span></div></a></li>";
    });
    main.innerHTML = h + "</ul></div>";
  }

  function viewServices() {
    var groups = {}, order = [];
    DATA.system.nodes.filter(function (n) { return n.service; }).forEach(function (n) {
      var g = n.group || "Khác";
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(n);
    });
    var h = '<div class="page"><div class="eyebrow">Danh mục</div><h1 style="margin:6px 0 8px">Các hệ thống và service</h1><p class="lead">Mỗi trang nói một service dùng để làm gì, sở hữu dữ liệu nào, gọi ai, ai gọi nó, điều gì không được đặt trong nó, và các bài học liên quan.</p>';
    order.forEach(function (g) {
      h += '<section class="svc-group"><h2>' + esc(g) + '</h2><div class="grid c3">' + groups[g].map(function (n) {
        return '<a class="card svc-card" href="#svc-' + n.id + '"><h3>' + esc(n.label) + "</h3><p>" + esc(n.purpose) + '</p><span class="stack">' + esc(n.stack || "") + "</span></a>";
      }).join("") + "</div></section>";
    });
    main.innerHTML = h + "</div>";
  }

  function relatedLessons(id) {
    var n = NODES[id] || {}, ids = (n.lessons || []).slice();
    ORDER.forEach(function (lid) {
      var l = LESSONS[lid];
      if (ids.indexOf(lid) >= 0) return;
      var hit = l.blocks.some(function (b) {
        if (b.type === "map") return b.focus.indexOf(id) >= 0;
        if (b.type === "tour") return b.steps.some(function (s) { return s.from === id || s.to === id; });
        return false;
      });
      if (hit) ids.push(lid);
    });
    return ids.filter(function (x) { return LESSONS[x]; }).map(function (x) { return LESSONS[x]; });
  }

  function viewService(id) {
    var n = NODES[id];
    if (!n) return notFound();
    var rows = [["Dùng để làm gì", n.purpose], ["Ai dùng", n.users], ["Công nghệ", n.stack], ["Sở hữu dữ liệu", n.owns], ["Cung cấp", n.exposes], ["Gọi tới", n.consumes], ["Không được đặt ở đây", n.mustNot], ["Lệch so với kiến trúc", n.deviations]];
    var h = '<div class="page"><div class="crumbs"><a href="#services">Danh mục service</a><span>›</span><span>' + esc(n.label) + '</span></div><h1 style="margin:10px 0 8px">' + esc(n.label) + '</h1><p class="lead">' + esc(n.purpose) + "</p>" +
      '<dl class="facts">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + linkify(r[1]) + "</dd>"; }).join("") +
      (n.code ? "<dt>Code</dt><dd>" + n.code.map(function (c) { return citeLink(c); }).join(" ") + "</dd>" : "") + "</dl>";
    h += '<div id="svcmap" class="blk"></div>';
    var rel = relatedLessons(id);
    if (rel.length) {
      h += '<h2 style="margin-top:34px;font-size:20px">Bài học về ' + esc(n.label) + '</h2><ul class="lesson-list">' + rel.map(function (l) {
        return '<li><a class="lesson-row" href="#l-' + l.id + '">' + statusIcon(l.id) + '<div><div class="t">' + esc(l.title) + '</div><div class="s">' + esc(l.summary || "") + '</div></div><div class="r">' + kindChip(l.kind) + "<span>" + l.minutes + "′</span></div></a></li>";
      }).join("") + "</ul>";
    }
    main.innerHTML = h + "</div>";
    D.systemMap($("#svcmap"), DATA.system, { focus: [id], title: "Vị trí của " + n.label + " trong hệ thống" });
  }
  function linkify(s) {
    /* service facts are plain text with `code` spans */
    return esc(s).replace(/`([^`]+)`/g, function (m, c) { return "<code>" + c + "</code>"; });
  }
  function citeLink(c) {
    var m = /^(?:([\w-]+):)?(.+)$/.exec(c), repo = DATA.meta.repos[m[1]] ? m[1] : "tc-api", path = DATA.meta.repos[m[1]] ? m[2] : c;
    var gh = DATA.meta.repos[repo];
    var isDir = /\/$/.test(path) || !/\.[\w]+$/.test(path.split("/").pop());
    return '<a class="cite" href="https://github.com/' + gh + "/" + (isDir ? "tree" : "blob") + "/main/" + esc(path.replace(/\/$/, "")) + '" target="_blank" rel="noopener">' + (repo !== "tc-api" ? '<span class="cite-repo">' + esc(gh.split("/")[1]) + "</span>" : "") + "<code>" + esc(path) + "</code></a>";
  }

  var glQuery = "", glArea = "";
  function viewGlossary(focus) {
    var areas = [];
    DATA.glossary.forEach(function (t) { if (t.area && areas.indexOf(t.area) < 0) areas.push(t.area); });
    var h = '<div class="page-narrow"><div class="eyebrow">Ngôn ngữ chung</div><h1 style="margin:6px 0 8px">Thuật ngữ</h1><p class="lead">Từ ngữ nghiệp vụ và kỹ thuật bạn sẽ gặp trong ticket, code và Slack. Một từ chỉ có một nghĩa trong toàn khoá học.</p>' +
      '<div class="gl-tools"><input id="glq" type="search" placeholder="Lọc thuật ngữ…" aria-label="Lọc thuật ngữ" value="' + esc(glQuery) + '"><div class="part-filter"><button type="button" data-area="" class="' + (glArea ? "" : "on") + '">Tất cả</button>' +
      areas.map(function (a) { return '<button type="button" data-area="' + esc(a) + '" class="' + (glArea === a ? "on" : "") + '">' + esc(a) + "</button>"; }).join("") + '</div></div><div class="gl-list" id="gll"></div></div>';
    main.innerHTML = h;
    function draw() {
      var q = glQuery.toLowerCase();
      var list = DATA.glossary.filter(function (t) {
        if (glArea && t.area !== glArea) return false;
        if (!q) return true;
        return (t.term + " " + t.aka.join(" ") + " " + t.def).toLowerCase().indexOf(q) >= 0;
      });
      $("#gll").innerHTML = list.length ? list.map(function (t) {
        return '<div class="gl-item' + (focus === t.id ? " on" : "") + '" id="g-' + t.id + '"><h3>' + esc(t.term) + (t.aka.length ? '<span class="aka">' + esc(t.aka.join(" · ")) + "</span>" : "") + (t.area ? '<span class="chip">' + esc(t.area) + "</span>" : "") + "</h3><p>" + t.def + "</p>" +
          (t.see.length ? '<div class="see">Xem thêm: ' + t.see.map(function (s) { var x = null; DATA.glossary.forEach(function (y) { if (y.term === s) x = y; }); return x ? '<a href="#g-' + x.id + '">' + esc(s) + "</a>" : esc(s); }).join(", ") + "</div>" : "") + "</div>";
      }).join("") : '<div class="empty">Không có thuật ngữ khớp.</div>';
    }
    draw();
    $("#glq").addEventListener("input", function (e) { glQuery = e.target.value; draw(); });
    $$("[data-area]", main).forEach(function (b) { b.onclick = function () { glArea = b.getAttribute("data-area"); viewGlossary(); }; });
    if (focus) { var el = document.getElementById("g-" + focus); if (el) el.scrollIntoView({ block: "center" }); }
  }

  var searchQ = "";
  function viewSearch() {
    var q = searchQ.trim(), ql = q.toLowerCase();
    var h = '<div class="page-narrow"><div class="eyebrow">Tìm kiếm</div><h1 style="margin:6px 0 16px">' + (q ? "Kết quả cho “" + esc(q) + "”" : "Gõ vào ô tìm kiếm ở trên") + "</h1>";
    if (q.length >= 2) {
      var hits = [];
      ORDER.forEach(function (id) {
        var l = LESSONS[id], hay = (l.title + " " + l.summary + " " + l.text).toLowerCase(), i = hay.indexOf(ql);
        if (i < 0) return;
        var score = (l.title.toLowerCase().indexOf(ql) >= 0 ? 10 : 0) + (hay.split(ql).length - 1);
        var raw = l.title + " " + l.summary + " " + l.text, j = raw.toLowerCase().indexOf(ql), a = Math.max(0, j - 70);
        var snip = (a ? "…" : "") + raw.slice(a, j + ql.length + 110) + "…";
        hits.push({ s: score, h: '<a class="result" href="#l-' + id + '"><b>' + esc(l.title) + '</b> <span class="muted" style="font-size:12.5px">' + esc(KIND_VI[l.kind]) + "</span><p>" + mark(snip, q) + "</p></a>" });
      });
      DATA.glossary.forEach(function (t) {
        var hay = (t.term + " " + t.aka.join(" ") + " " + t.def).toLowerCase();
        if (hay.indexOf(ql) >= 0) hits.push({ s: t.term.toLowerCase().indexOf(ql) >= 0 ? 12 : 3, h: '<a class="result" href="#g-' + t.id + '"><b>' + esc(t.term) + '</b> <span class="muted" style="font-size:12.5px">Thuật ngữ</span><p>' + mark(t.def.replace(/<[^>]+>/g, ""), q) + "</p></a>" });
      });
      DATA.system.nodes.forEach(function (n) {
        if (!n.service) return;
        if ((n.label + " " + n.purpose + " " + (n.stack || "")).toLowerCase().indexOf(ql) >= 0) hits.push({ s: n.label.toLowerCase().indexOf(ql) >= 0 ? 14 : 2, h: '<a class="result" href="#svc-' + n.id + '"><b>' + esc(n.label) + '</b> <span class="muted" style="font-size:12.5px">Service</span><p>' + mark(n.purpose, q) + "</p></a>" });
      });
      hits.sort(function (a, b) { return b.s - a.s; });
      h += hits.length ? '<div class="card" style="overflow:hidden">' + hits.slice(0, 60).map(function (x) { return x.h; }).join("").replace('class="result"', 'class="result" style="border-top:0"') + "</div>" : '<div class="empty">Không tìm thấy. Thử từ khoá ngắn hơn, hoặc tên service, tên bảng, tên trạng thái.</div>';
    }
    main.innerHTML = h + "</div>";
  }
  function mark(s, q) {
    var e = esc(s), qe = esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return e.replace(new RegExp(qe, "ig"), function (m) { return "<mark>" + m + "</mark>"; });
  }

  /* ------------------------------------------------------------------ lesson */
  function viewLesson(id) {
    var l = LESSONS[id];
    sceneNow = null;
    if (!l) return notFound();
    var t = track(role).map(function (x) { return x.id; }), seq = t.indexOf(id) >= 0 ? t : ORDER, i = seq.indexOf(id);
    var prev = i > 0 ? LESSONS[seq[i - 1]] : null, next = i >= 0 && i < seq.length - 1 ? LESSONS[seq[i + 1]] : null;
    var p = partOf(id), miss = l.prereq.filter(function (x) { return !isDone(x); });
    var sc = l.scene && DATA.scenes ? DATA.scenes[l.scene] : null;
    var crumbs = '<div class="crumbs"><a href="#path">Lộ trình</a><span>›</span><span>' + esc(p ? (p.code ? p.code + " · " : "") + p.title : "") + "</span></div>";
    var h = (sc ? '<div class="lesson-story">' + crumbs + '<header class="lesson-head"><h1>' + esc(l.title) + '</h1><p class="sub">' + (sc.subtitle || esc(l.summary)) + '</p><div class="row">' + lvBars(l.level) + kindChip(l.kind) + '<span class="chip">' + l.minutes + " phút</span><span class=\"chip\">" + sc.steps.length + ' bước</span></div>' + govBar(l) + '</header><div id="sceneHost"></div></div>' : "") +
      '<div class="lesson-layout"><article>' + (sc ? "" : crumbs) +
      '<header class="lesson-head"' + (sc ? ' hidden' : "") + '><h1>' + esc(l.title) + '</h1><div class="row">' + lvBars(l.level) + kindChip(l.kind) + '<span class="chip">' + l.minutes + " phút</span>" +
      l.roles.map(function (r) { var ro = roleObj(r); return r === "all" ? '<span class="chip brand">Mọi vai trò</span>' : ro ? '<span class="chip' + (r === role ? " brand" : "") + '">' + esc(ro.short) + "</span>" : ""; }).join("") +
      "</div>" + (sc ? "" : govBar(l)) +
      (miss.length ? '<p class="prereq">Nên học trước: ' + miss.map(function (x) { return '<a href="#l-' + x + '">' + esc(LESSONS[x] ? LESSONS[x].title : x) + "</a>"; }).join(", ") + "</p>" : "") + "</header>" +
      (l.goals.length ? '<section class="goals"><h2>Sau bài này bạn làm được</h2><ul>' + l.goals.map(function (g) { return "<li>" + g + "</li>"; }).join("") + "</ul></section>" : "") +
      '<div class="prose" id="prose">' + l.html + "</div>" +
      '<footer class="lesson-foot"><div class="complete-box' + (isDone(id) ? " done" : "") + '" id="completeBox"></div>' + askBox() +
      (l.sources.length ? '<div class="sources"><b>Nguồn đã đối chiếu</b><ul>' + l.sources.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ul></div>" : "") +
      '<nav class="pn" aria-label="Bài trước và bài sau">' + (prev ? '<a href="#l-' + prev.id + '"><small>← Bài trước</small><b>' + esc(prev.title) + "</b></a>" : "<span></span>") +
      (next ? '<a class="next" href="#l-' + next.id + '"><small>Bài tiếp theo →</small><b>' + esc(next.title) + "</b></a>" : "") + "</nav></footer></article>" +
      '<aside class="toc" aria-label="Mục lục bài"><h4>Trong bài này</h4>' + l.toc.map(function (x) { return '<a href="#' + "l-" + id + '" data-target="' + x.id + '">' + esc(x.t) + "</a>"; }).join("") + "</aside></div>";
    main.innerHTML = h;
    if (sc && window.Scenes) {
      var sk = id + "#scene", saved = P.steps[sk];
      sceneNow = window.Scenes.mount($("#sceneHost"), sc, {
        start: typeof saved === "number" ? saved : -1,
        role: role,
        lens: l.lens,
        predictState: function (pid) { var x = P.predict[pid]; return x ? { value: x.last, ok: x.ok } : null; },
        onPredict: function (pr, res) { recordPredict(pr, res); },
        onStep: function (n, total, silent) {
          if (silent) return;
          P.steps[sk] = n;
          if (n === total - 1) P.steps[id + "#scene-done"] = 1;
          persist();
        }
      });
    }
    var rb = $("#reportBtn");
    if (rb) rb.onclick = function () { reportDialog(l, rb); };
    hydrate(l);
    drawComplete(l);
    wireToc();
    wireAsk(l);
    addCopyButtons(main);
    if (!P.lessons[id]) { P.lessons[id] = { opened: Date.now() }; save("progress", P); }
  }

  function govBar(l) {
    var f = freshness(l), o = ownerObj(l.owner_team);
    var badge = f.state === "over" ? '<span class="gov-badge over" title="' + esc(f.why.join("; ")) + '">' + esc(f.why[0]) + "</span>" :
      f.state === "soon" ? '<span class="gov-badge soon">' + esc(f.why[0]) + "</span>" : "";
    return '<div class="gov" aria-label="Thông tin quản lý bài">' +
      '<span class="gov-i"><span class="gov-k">Phụ trách</span><b title="' + esc(l.owner_team || "") + '">' + esc(o ? o.name : ownerName(l.owner_team)) + "</b></span>" +
      '<span class="gov-i"><span class="gov-k">Đã kiểm</span><b>' + esc(fmtDate(l.verified)) + "</b></span>" +
      '<span class="gov-i"><span class="gov-k">Hạn rà lại</span><b>' + esc(fmtDate(l.review_due)) + "</b>" + badge + "</span>" +
      (l.fact_owner ? '<span class="gov-i"><span class="gov-k">Chủ dữ kiện</span><b>' + esc(l.fact_owner) + "</b>" + (l.valid_until ? '<span class="gov-note">hiệu lực tới ' + esc(fmtDate(l.valid_until)) + "</span>" : "") + "</span>" : "") +
      '<button type="button" class="btn small gov-report" id="reportBtn" aria-haspopup="dialog">Báo bài sai</button></div>';
  }

  function drawComplete(l) {
    var box = $("#completeBox"), done = isDone(l.id), q = quizScore(l);
    box.className = "complete-box" + (done ? " done" : "");
    box.innerHTML = "<div><b style=\"color:var(--fg)\">" + (done ? "Đã hoàn thành bài này" : "Xong bài này chưa?") + '</b><div class="muted" style="font-size:13.5px">' +
      (q.total ? "Quiz: " + q.right + "/" + q.total + " câu đúng lần đầu. " : "") + (done ? "Các câu hỏi đã vào phần Ôn tập để nhắc lại theo lịch." : "Đánh dấu xong khi đã làm phần Thực hành và Tự kiểm tra.") + "</div></div>" +
      '<button class="btn ' + (done ? "" : "primary") + '" type="button" id="doneBtn">' + (done ? "Đánh dấu chưa xong" : "Đánh dấu đã xong") + "</button>";
    $("#doneBtn").onclick = function () {
      P.lessons[l.id] = P.lessons[l.id] || {};
      if (isDone(l.id)) delete P.lessons[l.id].done;
      else {
        P.lessons[l.id].done = Date.now();
        enrollQuiz(l);
        var nx = nextLesson(role);
        toast(nx ? "Xong. Bài tiếp theo: " + nx.title : "Xong bài cuối của lộ trình");
      }
      persist();
      drawComplete(l);
    };
  }

  function wireToc() {
    var links = $$(".toc a"), heads = links.map(function (a) { return document.getElementById(a.getAttribute("data-target")); });
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var el = document.getElementById(a.getAttribute("data-target"));
        if (el) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      });
    });
    if (!("IntersectionObserver" in window) || !heads.length) return;
    var io = new IntersectionObserver(function () {
      var best = 0;
      heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 140) best = i; });
      links.forEach(function (a, i) { a.classList.toggle("on", i === best); });
    }, { rootMargin: "0px 0px -60% 0px" });
    heads.forEach(function (h) { if (h) io.observe(h); });
  }

  /* blocks */
  function hydrate(l) {
    $$(".blk[data-blk]", main).forEach(function (el) {
      var n = +el.getAttribute("data-blk"), b = l.blocks[n];
      if (!b) return;
      try {
        if (b.type === "seq") D.seq(el, b);
        else if (b.type === "states") D.states(el, b);
        else if (b.type === "tree") D.tree(el, b);
        else if (b.type === "layers") D.layers(el, b);
        else if (b.type === "calendar") D.calendar(el, b);
        else if (b.type === "facts") D.facts(el, b);
        else if (b.type === "tour") D.tour(el, b, DATA.system);
        else if (b.type === "map") { D.systemMap(el, DATA.system, { focus: b.focus }); if (b.caption) el.insertAdjacentHTML("beforeend", '<p class="muted" style="font-size:13.5px;margin:8px 2px 0">' + b.caption + "</p>"); }
        else if (b.type === "quiz") quiz(el, b, l, n);
        else if (b.type === "lab") lab(el, b, l, n);
        else if (b.type === "check") check(el, b, l, n);
        else if (b.type === "reveal") el.innerHTML = '<details class="reveal"><summary>' + esc(b.title) + "</summary><div>" + b.html + "</div></details>";
      } catch (err) {
        el.innerHTML = '<div class="empty">Không vẽ được khối này: ' + esc(err.message) + "</div>";
      }
    });
  }

  function qkey(l, n, i) { return l.id + "#" + n + "." + i; }
  function quizScore(l) {
    var r = 0, t = 0;
    l.blocks.forEach(function (b, n) {
      if (b.type !== "quiz") return;
      b.qs.forEach(function (q, i) { var s = P.steps[qkey(l, n, i)]; if (s && s.first != null) { t++; if (s.first) r++; } });
    });
    return { right: r, total: t };
  }
  function enrollQuiz(l) {
    var now = Date.now();
    l.blocks.forEach(function (b, n) {
      if (b.type !== "quiz") return;
      b.qs.forEach(function (q, i) {
        var k = qkey(l, n, i);
        if (P.srs[k]) return;
        var st = P.steps[k], right = st && st.first;
        P.srs[k] = { box: right ? 2 : 1, due: now + (right ? INTERVALS[2] : 0) * DAY };
      });
    });
  }
  function quiz(el, b, l, n) {
    el.innerHTML = '<div class="blk-frame quiz"><div class="blk-head"><div><span class="tag">Tự kiểm tra</span><span class="ttl">' + b.qs.length + ' câu, chọn một đáp án</span></div><span class="score"></span></div><div class="blk-body">' +
      b.qs.map(function (q, i) {
        return '<div class="q" data-q="' + i + '"><div class="qt"><span>' + (i + 1) + ".</span><div>" + q.q + '</div></div><div class="opts">' +
          optButtons(q, q.question_id || qkey(l, n, i)) + '</div><div class="why" hidden></div></div>';
      }).join("") + "</div></div>";
    function paint(i, chosen) {
      var q = b.qs[i], box = $('.q[data-q="' + i + '"]', el), right = q.opts[chosen] && q.opts[chosen].ok;
      $$(".opt", box).forEach(function (btn) {
        var j = +btn.getAttribute("data-o");
        btn.disabled = true;
        if (q.opts[j].ok) btn.classList.add("right");
        else if (j === chosen) btn.classList.add("wrong");
      });
      var w = $(".why", box);
      w.hidden = false; w.className = "why " + (right ? "ok" : "no");
      w.innerHTML = "<b>" + (right ? "Đúng." : "Chưa đúng.") + "</b> " + q.why;
      var retry = document.createElement("button");
      retry.type = "button"; retry.className = "btn small"; retry.style.marginTop = "8px"; retry.textContent = "Làm lại câu này";
      retry.onclick = function () {
        $$(".opt", box).forEach(function (x) { x.disabled = false; x.classList.remove("right", "wrong"); });
        w.hidden = true;
      };
      w.appendChild(document.createElement("br"));
      w.appendChild(retry);
      score();
    }
    function score() {
      var s = quizScore(l), mine = 0, tot = 0;
      b.qs.forEach(function (q, i) { var st = P.steps[qkey(l, n, i)]; if (st && st.first != null) { tot++; if (st.first) mine++; } });
      $(".score", el).textContent = tot ? mine + "/" + b.qs.length + " đúng lần đầu" : "";
      return s;
    }
    b.qs.forEach(function (q, i) {
      var st = P.steps[qkey(l, n, i)];
      if (st && st.last != null) paint(i, st.last);
    });
    el.addEventListener("click", function (e) {
      var o = e.target.closest(".opt");
      if (!o || o.disabled) return;
      var i = +o.closest(".q").getAttribute("data-q"), j = +o.getAttribute("data-o"), k = qkey(l, n, i);
      var st = P.steps[k] || {};
      if (st.first == null) st.first = !!b.qs[i].opts[j].ok;
      st.last = j;
      P.steps[k] = st;
      if (P.srs[k] && !b.qs[i].opts[j].ok) P.srs[k] = { box: 1, due: Date.now() };
      persist();
      paint(i, j);
      if ($("#completeBox")) drawComplete(l);
    });
  }

  function lab(el, b, l, n) {
    var h = '<div class="blk-frame lab"><div class="blk-head"><div><span class="tag">Lab</span><span class="ttl">' + esc(b.title || "Làm trên máy của bạn") + '</span></div><span class="muted lab-count" style="font-size:13px"></span></div><div class="blk-body">' +
      (b.env ? '<div class="env"><b>Môi trường:</b> ' + b.env + "</div>" : "") + "<ol>";
    b.steps.forEach(function (s, i) {
      var k = l.id + "#lab" + n + "." + i;
      h += '<li class="' + (P.steps[k] ? "done" : "") + '" data-k="' + esc(k) + '"><div class="st"><p>' + s.text + "</p>" +
        (s.cmd.length ? '<pre class="code" data-lang="bash"><code>' + esc(s.cmd.join("\n")) + "</code></pre>" : "") +
        (s.expect ? '<div class="expect">' + s.expect + "</div>" : "") +
        (s.hint ? "<details><summary>Gợi ý khi bị kẹt</summary>" + s.hint + "</details>" : "") +
        '<button type="button" class="btn small mark">' + (P.steps[k] ? "Đã làm ✓" : "Đánh dấu đã làm") + "</button></div></li>";
    });
    el.innerHTML = h + "</ol></div></div>";
    function count() { var d = $$("li.done", el).length; $(".lab-count", el).textContent = d + "/" + b.steps.length + " bước"; }
    count();
    el.addEventListener("click", function (e) {
      var m = e.target.closest(".mark");
      if (!m) return;
      var li = m.closest("li"), k = li.getAttribute("data-k");
      if (P.steps[k]) delete P.steps[k]; else P.steps[k] = 1;
      li.classList.toggle("done", !!P.steps[k]);
      m.textContent = P.steps[k] ? "Đã làm ✓" : "Đánh dấu đã làm";
      persist(); count();
    });
  }

  function check(el, b, l, n) {
    var h = '<div class="blk-frame check"><div class="blk-head"><div><span class="tag">Checklist</span><span class="ttl">' + esc(b.title || "") + '</span></div><span class="muted ck-count" style="font-size:13px"></span></div><div class="blk-body"><ul>';
    b.items.forEach(function (it, i) {
      var k = l.id + "#ck" + n + "." + i, id = "ck-" + l.id + "-" + n + "-" + i;
      h += '<li><label for="' + id + '"><input type="checkbox" id="' + id + '" data-k="' + esc(k) + '"' + (P.steps[k] ? " checked" : "") + "><span><span>" + it.t + "</span>" + (it.hint ? '<span class="hint">' + it.hint + "</span>" : "") + "</span></label></li>";
    });
    el.innerHTML = h + "</ul></div></div>";
    function count() { $(".ck-count", el).textContent = $$("input:checked", el).length + "/" + b.items.length; }
    count();
    el.addEventListener("change", function (e) {
      var k = e.target.getAttribute("data-k");
      if (!k) return;
      if (e.target.checked) P.steps[k] = 1; else delete P.steps[k];
      persist(); count();
    });
  }

  /* ------------------------------------------------------------------ review (spaced repetition) */
  function allQuestions() {
    var out = {}, sceneSeen = {};
    ORDER.forEach(function (id) {
      var l = LESSONS[id];
      l.blocks.forEach(function (b, n) { if (b.type === "quiz") b.qs.forEach(function (q, i) { out[qkey(l, n, i)] = { q: q, l: l, seed: q.question_id || qkey(l, n, i) }; }); });
      var sc = l.scene && DATA.scenes ? DATA.scenes[l.scene] : null;
      if (!sc || sceneSeen[l.scene]) return;
      sceneSeen[l.scene] = 1;
      sc.steps.forEach(function (st) {
        var pr = st.predict;
        if (!pr) return;
        out[pr.predict_id] = { l: l, seed: pr.predict_id, predict: pr, q: { q: esc(pr.question), why: esc(pr.explain), opts: (pr.options || []).map(function (o, i) { return { t: esc(o), ok: i === pr.answer }; }) } };
      });
    });
    return out;
  }
  /* A wrong "guess before you look" goes into spaced repetition straight away, like a wrong quiz answer. */
  function recordPredict(pr, res) {
    var id = pr.predict_id, x = P.predict[id] || {};
    if (x.first == null) x.first = res.ok;
    x.last = res.value; x.ok = res.ok; x.at = Date.now();
    P.predict[id] = x;
    if (!res.ok) P.srs[id] = { box: 1, due: Date.now() };
    persist();
    if (!res.ok) toast("Đã thêm câu này vào Ôn tập");
  }
  function dueCards() {
    if (!DATA) return [];
    var all = allQuestions(), now = Date.now();
    return Object.keys(P.srs).filter(function (k) { return all[k] && P.srs[k].due <= now; }).sort(function (a, b) { return P.srs[a].due - P.srs[b].due; });
  }
  function viewReview() {
    var all = allQuestions(), due = dueCards(), boxes = [0, 0, 0, 0, 0, 0];
    Object.keys(P.srs).forEach(function (k) { if (all[k]) boxes[Math.min(6, P.srs[k].box) - 1]++; });
    var h = '<div class="page-narrow"><div class="eyebrow">Ghi nhớ lâu</div><h1 style="margin:6px 0 8px">Ôn tập</h1><p class="lead">Câu hỏi của các bài bạn đã đánh dấu xong quay lại theo lịch giãn dần: trả lời đúng thì câu đó lùi xa hơn (1, 3, 7, 16, 35 ngày), sai thì quay về đầu. Nhớ lại khó một chút là cách để nhớ lâu.</p>' +
      '<div class="boxes" style="margin:18px 0">' + boxes.map(function (c, i) { return "<div><b>" + c + "</b><span>Hộp " + (i + 1) + (i ? " · " + INTERVALS[i + 1] + " ngày" : " · hôm nay") + "</span></div>"; }).join("") + '</div><div id="rv"></div></div>';
    main.innerHTML = h;
    var rv = $("#rv");
    if (!Object.keys(P.srs).length) { rv.innerHTML = '<div class="empty">Chưa có câu nào. Học xong một bài và bấm "Đánh dấu đã xong", câu hỏi của bài sẽ vào đây.</div>'; return; }
    if (!due.length) {
      var nextDue = Object.keys(P.srs).filter(function (k) { return all[k]; }).map(function (k) { return P.srs[k].due; }).sort()[0];
      rv.innerHTML = '<div class="empty">Hôm nay đã ôn hết. Lượt tiếp theo: ' + (nextDue ? new Date(nextDue).toLocaleDateString("vi-VN") : "chưa có") + ".</div>";
      return;
    }
    var k = due[0], item = all[k], q = item.q, num = item.predict && item.predict.kind === "number";
    rv.innerHTML = '<div class="card review-card quiz"><div class="from">' + (item.predict ? "Đoán trước trong " : "Từ bài ") + '<a href="#l-' + item.l.id + '">' + esc(item.l.title) + "</a> · còn " + due.length + ' câu hôm nay</div><div class="q" style="border:0;padding:0"><div class="qt"><div>' + q.q + "</div></div>" +
      (num ? '<form class="rv-num row"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Con số bạn đoán" placeholder="Nhập một số"><button type="submit" class="btn small primary">Kiểm tra</button></form>' :
        '<div class="opts">' + optButtons(q, item.seed) + "</div>") + '<div class="why" hidden></div></div></div>';
    function grade(right, extra) {
      var s = P.srs[k];
      s.box = right ? Math.min(6, s.box + 1) : 1;
      s.due = Date.now() + (right ? INTERVALS[s.box] : 0) * DAY + (right ? 0 : 60e3);
      persist();
      var w = $(".why", rv);
      w.hidden = false; w.className = "why " + (right ? "ok" : "no");
      w.innerHTML = "<b>" + (right ? "Đúng." : "Chưa đúng.") + "</b> " + (extra || "") + q.why + '<div style="margin-top:10px"><button type="button" class="btn small primary" id="rvNext">Câu tiếp →</button></div>';
      $("#rvNext").onclick = viewReview;
      $("#rvNext").focus();
    }
    rv.onsubmit = function (e) {
      e.preventDefault();
      var inp = $(".rv-num input", rv), v = inp.value.trim();
      if (!v) { inp.focus(); return; }
      var right = window.Scenes.checkNumber(v, item.predict.answer);
      inp.disabled = true; $(".rv-num button", rv).disabled = true;
      grade(right, right ? "" : "Đáp án: <b>" + esc(item.predict.answer) + "</b>. ");
    };
    rv.onclick = function (e) {
      var o = e.target.closest(".opt");
      if (!o || o.disabled) return;
      var j = +o.getAttribute("data-o"), right = !!q.opts[j].ok;
      $$(".opt", rv).forEach(function (b) { var i = +b.getAttribute("data-o"); b.disabled = true; if (q.opts[i].ok) b.classList.add("right"); else if (i === j) b.classList.add("wrong"); });
      grade(right);
    };
  }

  /* ------------------------------------------------------------------ dialogs (one at a time, Esc closes, focus returns) */
  var dlgOpener = null;
  function openDialog(html, opener) {
    var dlg = document.getElementById("dialog");
    dlgOpener = opener || document.activeElement;
    dlg.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">' + html + "</div>";
    dlg.hidden = false;
    dlg.onclick = function (e) { if (e.target === dlg || e.target.closest("[data-close]")) closeDialog(); };
    dlg.onkeydown = function (e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeDialog(); return; }
      if (e.key !== "Tab") return;
      var f = $$('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', dlg).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    var first = $("[autofocus]", dlg) || $("button, select, textarea, input", dlg);
    if (first) first.focus();
    return dlg;
  }
  function closeDialog() {
    var dlg = document.getElementById("dialog");
    if (dlg.hidden) return;
    dlg.hidden = true; dlg.innerHTML = "";
    if (dlgOpener && document.body.contains(dlgOpener) && dlgOpener.focus) dlgOpener.focus();
    dlgOpener = null;
  }
  function copyText(text, area) {
    var ok = function () { toast("Đã chép báo cáo. Dán vào Slack hoặc Plane."); };
    var fallback = function () {
      if (area) { area.focus(); area.select(); }
      var done = false;
      try { done = document.execCommand("copy"); } catch (e) { done = false; }
      if (done) ok(); else toast("Đã chọn sẵn, bấm Cmd+C (hoặc Ctrl+C) để chép");
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback(); } catch (e) { fallback(); }
  }

  /* ------------------------------------------------------------------ "Báo bài sai": an internal report, never a public issue link */
  var sceneNow = null;
  function reportDialog(l, opener) {
    var o = ownerObj(l.owner_team), sc = l.scene && DATA.scenes ? DATA.scenes[l.scene] : null, f = freshness(l);
    var cur = sceneNow && sceneNow.cur >= 0 ? sceneNow.cur : (typeof P.steps[l.id + "#scene"] === "number" ? P.steps[l.id + "#scene"] : -1);
    var opts = '<option value="">Cả bài</option>' +
      (sc ? sc.steps.map(function (s, i) { return '<option value="scene:' + i + '"' + (i === cur ? " selected" : "") + ">Bước " + (i + 1) + ": " + esc(s.title) + "</option>"; }).join("") : "") +
      l.toc.map(function (x) { return '<option value="sec:' + esc(x.id) + '">Mục: ' + esc(x.t) + "</option>"; }).join("");
    var html = '<h2 id="dlgTitle">Báo bài sai</h2><p class="muted" style="margin:0 0 14px">Báo cáo này gửi nội bộ: dán vào kênh Slack của team phụ trách hoặc tạo ticket Plane. Repo học viện đang công khai trên GitHub, nên không mở issue công khai để tránh lộ chi tiết nội bộ.</p>' +
      '<dl class="rep-ctx"><dt>Bài</dt><dd>' + esc(l.title) + ' <code>' + esc(l.id) + "</code></dd><dt>Team phụ trách</dt><dd>" + esc(o ? o.name : ownerName(l.owner_team)) + " <code>" + esc(l.owner_team || "") + "</code></dd>" +
      (l.fact_owner ? "<dt>Chủ dữ kiện</dt><dd>" + esc(l.fact_owner) + "</dd>" : "") + "<dt>Đã kiểm · hạn rà lại</dt><dd>" + esc(fmtDate(l.verified)) + " · " + esc(fmtDate(l.review_due)) + (f.state === "over" ? ' <span class="gov-badge over">' + esc(f.why[0]) + "</span>" : "") + "</dd></dl>" +
      '<label class="fld"><span>Chỗ sai</span><select id="repWhere">' + opts + "</select></label>" +
      '<label class="fld"><span>Sai thế nào (bài nói gì, code hoặc thực tế ra sao, file nào)</span><textarea id="repDesc" rows="4" placeholder="Ví dụ: bài nói cron chạy 2 phút, file .env.prod.example đặt 5 phút."></textarea></label>' +
      '<label class="fld"><span>Báo cáo để dán vào Slack / Plane</span><textarea id="repOut" class="rep-out" rows="10" readonly></textarea></label>' +
      '<div class="row" style="justify-content:space-between;margin-top:6px"><button type="button" class="btn primary" id="repCopy">Chép báo cáo Slack/Plane</button><button type="button" class="btn" data-close="1">Đóng</button></div>';
    var dlg = openDialog(html, opener);
    function text() {
      var w = $("#repWhere", dlg), where = w.options[w.selectedIndex] ? w.options[w.selectedIndex].text : "Cả bài";
      var reviewers = o && o.reviewers && o.reviewers.length ? o.reviewers.join(", ") : "";
      var head = ["[Báo bài sai] " + l.title,
        "- lesson_id: " + l.id,
        "- Team phụ trách (owner_team): " + (o ? o.name + " (" + l.owner_team + ")" : (l.owner_team || "chưa gán")),
        reviewers ? "- Người review code của team: " + reviewers : "",
        l.fact_owner ? "- Chủ dữ kiện (fact_owner): " + l.fact_owner + (l.valid_until ? ", hiệu lực tới " + l.valid_until : "") : "",
        "- Đã kiểm: " + (l.verified || "–") + " · Hạn rà lại: " + (l.review_due || "–") + (f.state === "over" ? " (" + f.why.join("; ") + ")" : ""),
        "- Chỗ sai: " + where,
        "- Bản nội dung: " + String(DATA.meta.contentHash || "").slice(0, 19) + " · build " + (DATA.meta.builtAt || ""),
        "- Mở bài: #l-" + l.id].filter(Boolean);
      return head.join("\n") + "\n\nMô tả:\n" + ($("#repDesc", dlg).value.trim() || "(chưa mô tả)");
    }
    function draw() { $("#repOut", dlg).value = text(); }
    draw();
    $("#repWhere", dlg).onchange = draw;
    $("#repDesc", dlg).oninput = draw;
    $("#repCopy", dlg).onclick = function () { draw(); copyText($("#repOut", dlg).value, $("#repOut", dlg)); };
    $("#repDesc", dlg).focus();
  }

  /* ------------------------------------------------------------------ progress backup: tca-progress/1 */
  var FORMAT = "tca-progress/1";
  var QID = null;
  function questionIndex() {
    if (QID) return QID;
    QID = { byKey: {}, byId: {} };
    ORDER.forEach(function (id) {
      var l = LESSONS[id];
      l.blocks.forEach(function (b, n) {
        if (b.type !== "quiz") return;
        b.qs.forEach(function (q, i) { if (!q.question_id) return; var k = qkey(l, n, i); QID.byKey[k] = q.question_id; QID.byId[q.question_id] = k; });
      });
    });
    return QID;
  }
  function exportDoc() {
    var qi = questionIndex(), map = {};
    Object.keys(P.steps).concat(Object.keys(P.srs)).forEach(function (k) { if (qi.byKey[k]) map[k] = qi.byKey[k]; });
    var doc = { format: FORMAT, exported_at: new Date().toISOString(), content_hash: DATA.meta.contentHash || "", role: role || "", progress: P, question_map: map };
    var name = load("learner", "");
    if (name) doc.learner = name;
    return doc;
  }
  function exportProgress() {
    var doc = exportDoc(), json = JSON.stringify(doc, null, 1);
    var fname = "techcoop-academy-progress-" + todayIso() + ".json";
    var url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    var a = document.createElement("a");
    a.href = url; a.download = fname; a.style.display = "none";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
    toast("Đã tải " + fname);
    return doc;
  }
  /* Validate a file and bring its question keys to this build: a key whose question_id now lives elsewhere moves there. */
  function parseProgress(text) {
    var doc;
    try { doc = JSON.parse(text); } catch (e) { return { error: "File không phải JSON hợp lệ." }; }
    if (!doc || typeof doc !== "object" || doc.format !== FORMAT) return { error: "File không đúng định dạng " + FORMAT + "." };
    if (!doc.progress || typeof doc.progress !== "object") return { error: "File thiếu phần progress." };
    var qi = questionIndex(), qmap = doc.question_map && typeof doc.question_map === "object" ? doc.question_map : {}, moved = 0, lost = 0;
    var remap = function (k) {
      var qid = qmap[k];
      if (!qid) return k;
      var now = qi.byId[qid];
      if (!now) { lost++; return k; }
      if (now !== k) moved++;
      return now;
    };
    var src = normP(JSON.parse(JSON.stringify(doc.progress))), out = { lessons: src.lessons, steps: {}, srs: {}, predict: src.predict };
    Object.keys(src.steps).forEach(function (k) { out.steps[remap(k)] = src.steps[k]; });
    Object.keys(src.srs).forEach(function (k) { out.srs[remap(k)] = src.srs[k]; });
    return { doc: doc, progress: out, moved: moved, lost: lost, sameBuild: !doc.content_hash || doc.content_hash === DATA.meta.contentHash };
  }
  function mergeProgress(a, b) {
    var out = normP(JSON.parse(JSON.stringify(a)));
    Object.keys(b.lessons).forEach(function (k) {
      var x = out.lessons[k] || {}, y = b.lessons[k] || {};
      out.lessons[k] = { opened: Math.max(x.opened || 0, y.opened || 0) || undefined, done: Math.max(x.done || 0, y.done || 0) || undefined };
    });
    Object.keys(b.steps).forEach(function (k) { if (!(k in out.steps)) out.steps[k] = b.steps[k]; });
    Object.keys(b.srs).forEach(function (k) { if (!out.srs[k] || (b.srs[k] && b.srs[k].box > out.srs[k].box)) out.srs[k] = b.srs[k]; });
    Object.keys(b.predict).forEach(function (k) { if (!out.predict[k]) out.predict[k] = b.predict[k]; });
    return out;
  }
  function backupDialog(opener) {
    var s = stats(track(role));
    var html = '<h2 id="dlgTitle">Sao lưu / Nạp tiến độ</h2><p class="muted" style="margin:0 0 14px">Tiến độ chỉ nằm trên trình duyệt này. Tải file sao lưu để chuyển máy, hoặc gửi mentor xem ở trang <a href="#mentor" data-close="1">Mentor</a>.</p>' +
      '<div class="bk-grid"><section class="card bk"><h3>Sao lưu</h3><p class="muted">' + s.done + "/" + s.total + " bài trong lộ trình hiện tại, " + Object.keys(P.srs).length + ' câu đang ôn.</p><label class="fld"><span>Tên hiện với mentor (không bắt buộc)</span><input id="bkName" type="text" autocomplete="name" value="' + esc(load("learner", "")) + '"></label><button type="button" class="btn primary" id="bkExport">Tải file tiến độ (.json)</button></section>' +
      '<section class="card bk"><h3>Nạp tiến độ</h3><p class="muted">Chọn một file <code>' + FORMAT + '</code> đã tải trước đó.</p><label class="btn" for="bkFile">Chọn file…</label><input id="bkFile" class="sr" type="file" accept=".json,application/json"><div id="bkStatus" class="bk-status" aria-live="polite"></div></section></div>' +
      '<div class="row" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn" data-close="1">Đóng</button></div>';
    var dlg = openDialog(html, opener);
    $("#bkName", dlg).onchange = function () { save("learner", this.value.trim()); };
    $("#bkExport", dlg).onclick = function () { save("learner", $("#bkName", dlg).value.trim()); exportProgress(); };
    $("#bkFile", dlg).onchange = function () {
      var file = this.files && this.files[0], st = $("#bkStatus", dlg);
      if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        var r = parseProgress(String(rd.result || ""));
        if (r.error) { st.innerHTML = '<div class="msg no">' + esc(r.error) + "</div>"; return; }
        var done = Object.keys(r.progress.lessons).filter(function (k) { return r.progress.lessons[k] && r.progress.lessons[k].done && LESSONS[k]; }).length, ro = roleObj(r.doc.role);
        st.innerHTML = '<div class="msg ' + (r.sameBuild ? "ok" : "warn") + '"><b>' + esc(file.name) + "</b><br>Xuất lúc " + esc(new Date(r.doc.exported_at || 0).toLocaleString("vi-VN")) + " · vai " + esc(ro ? ro.short : "chưa chọn") + " · " + done + " bài xong · " + Object.keys(r.progress.srs).length + " câu ôn" +
          (r.sameBuild ? "" : '<br><b>Khác bản nội dung hiện tại.</b> Câu hỏi được khớp theo question_id' + (r.moved ? " (" + r.moved + " câu đổi vị trí)" : "") + (r.lost ? "; " + r.lost + " câu không còn trong bài" : "") + ".") +
          '</div><div class="row" style="margin-top:10px"><button type="button" class="btn primary" id="bkMerge">Gộp với tiến độ hiện tại</button><button type="button" class="btn" id="bkReplace">Thay thế toàn bộ</button></div>';
        var apply = function (mode) {
          P = mode === "replace" ? normP(r.progress) : mergeProgress(P, r.progress);
          if (r.doc.role && roleObj(r.doc.role) && (mode === "replace" || !role)) { role = r.doc.role; save("role", role); }
          if (r.doc.learner && !load("learner", "")) save("learner", r.doc.learner);
          persist();
          closeDialog();
          toast(mode === "replace" ? "Đã thay bằng tiến độ trong file" : "Đã gộp tiến độ từ file");
          route();
        };
        $("#bkMerge", dlg).onclick = function () { apply("merge"); };
        /* two clicks instead of window.confirm, which sandboxed frames may block */
        $("#bkReplace", dlg).onclick = function () {
          if (this.getAttribute("data-armed")) { apply("replace"); return; }
          this.setAttribute("data-armed", "1");
          this.textContent = "Bấm lần nữa: xoá tiến độ hiện tại và thay bằng file";
          this.classList.add("danger");
        };
      };
      rd.readAsText(file);
    };
  }

  /* ------------------------------------------------------------------ mentor dashboard (works offline: tracks, owners, freshness, learner files) */
  var MILESTONES = [["day7", 7], ["day21", 21], ["day30", 30], ["day60", 60], ["day90", 90]];
  function milestoneLesson(key, r) {
    var ms = DATA.meta.milestones || {}, id = ms[key] || "";
    if (id.indexOf("<role>") < 0) return LESSONS[id] ? id : null;
    var pre = id.split("<role>")[0], hit = null;
    ORDER.forEach(function (x) { if (!hit && x.indexOf(pre) === 0 && LESSONS[x].roles.indexOf(r) >= 0) hit = x; });
    return hit;
  }
  function roleTrackSummary(r) {
    var t = track(r.id), el = electives(r.id), opt = t.filter(function (l) { return l.optional || el.indexOf(l.id) >= 0; });
    var min = t.reduce(function (s, l) { return s + (+l.minutes || 0); }, 0);
    var ms = MILESTONES.map(function (m) {
      var id = milestoneLesson(m[0], r.id), i = -1;
      t.forEach(function (l, k) { if (l.id === id) i = k; });
      var upto = i >= 0 ? t.slice(0, i + 1) : [];
      return { day: m[1], id: id, n: upto.length, min: upto.reduce(function (s, l) { return s + (+l.minutes || 0); }, 0) };
    });
    return { total: t.length, core: t.length - opt.length, optional: opt.length, min: min, ms: ms };
  }
  function learnerRow(name, r) {
    var doc = r.doc, prog = r.progress, ro = roleObj(doc.role), t = track(doc.role || "");
    var isD = function (id) { return !!(prog.lessons[id] && prog.lessons[id].done); };
    var done = t.filter(function (l) { return isD(l.id); }).length, pct = t.length ? Math.round(100 * done / t.length) : 0;
    var fr = 0, ft = 0, all = allQuestions();
    Object.keys(prog.steps).forEach(function (k) { var x = prog.steps[k]; if (all[k] && x && typeof x === "object" && x.first != null) { ft++; if (x.first) fr++; } });
    var nx = null;
    for (var i = 0; i < t.length; i++) if (!isD(t[i].id)) { nx = t[i]; break; }
    var ms = MILESTONES.map(function (m) {
      var id = milestoneLesson(m[0], doc.role), ok = id && isD(id);
      return '<span class="ms ' + (ok ? "ok" : "") + '" title="Mốc ' + m[1] + " ngày: " + esc(id && LESSONS[id] ? LESSONS[id].title : "chưa chọn vai") + (ok ? " (đã xong)" : "") + '">' + m[1] + "</span>";
    }).join("");
    return "<tr><td><b>" + esc(doc.learner || name) + "</b>" + (doc.learner ? '<div class="muted" style="font-size:12px">' + esc(name) + "</div>" : "") + (r.sameBuild ? "" : '<div><span class="chip warn" title="content_hash khác bản đang mở">khác bản nội dung</span></div>') + "</td><td>" + esc(ro ? ro.short : "Chưa chọn") + "</td><td>" + done + "/" + t.length + " (" + pct + '%)<div class="meter"><i style="width:' + pct + '%"></i></div></td><td><div class="ms-row">' + ms + "</div></td><td>" +
      (ft ? Math.round(100 * fr / ft) + "% (" + ft + " câu)" : "–") + "</td><td>" + (nx ? '<a href="#l-' + nx.id + '">' + esc(nx.title) + "</a>" : "Hoàn thành") + "</td><td>" + esc(doc.exported_at ? new Date(doc.exported_at).toLocaleDateString("vi-VN") : "–") + "</td></tr>";
  }
  var inspected = [];
  function drawInspector() {
    var box = $("#inspect");
    if (!box) return;
    if (!inspected.length) { box.innerHTML = '<div class="empty">Chưa nạp file nào. Người học tải file ở <b>Sao lưu / Nạp tiến độ</b> rồi gửi cho mentor.</div>'; return; }
    var bad = inspected.filter(function (x) { return x.error; }), good = inspected.filter(function (x) { return !x.error; });
    box.innerHTML = (bad.length ? '<div class="msg no" style="margin-bottom:10px">' + bad.map(function (x) { return "<b>" + esc(x.name) + "</b>: " + esc(x.error); }).join("<br>") + "</div>" : "") +
      (good.length ? '<div class="tbl team-table"><table><thead><tr><th>Người học</th><th>Vai trò</th><th>Tiến độ lộ trình</th><th>Mốc 7/21/30/60/90</th><th>Quiz đúng lần đầu</th><th>Bài tiếp theo</th><th>Ngày xuất</th></tr></thead><tbody>' +
        good.map(function (x) { return learnerRow(x.name, x.r); }).join("") + "</tbody></table></div>" : "");
  }
  function inspectFiles(files) {
    var list = Array.prototype.slice.call(files || []), left = list.length;
    if (!left) return;
    list.forEach(function (file) {
      var rd = new FileReader();
      rd.onload = function () {
        var r = parseProgress(String(rd.result || ""));
        inspected = inspected.filter(function (x) { return x.name !== file.name; });
        inspected.push(r.error ? { name: file.name, error: r.error } : { name: file.name, r: r });
        if (--left === 0) drawInspector();
      };
      rd.onerror = function () { inspected.push({ name: file.name, error: "Không đọc được file." }); if (--left === 0) drawInspector(); };
      rd.readAsText(file);
    });
  }
  function mentorDashboard() {
    var roles = DATA.curriculum.roles || [], t = todayIso();
    var stale = ORDER.map(function (id) { return LESSONS[id]; }).filter(function (l) { return freshness(l).state === "over"; });
    var h = '<section class="section"><div class="section-head"><div><div class="eyebrow">Lộ trình</div><h2>Tổng quan ' + roles.length + ' lộ trình và mốc 7/21/30/60/90 ngày</h2></div></div>' +
      '<p class="muted" style="margin-top:-6px">Mỗi ô mốc là số bài (và giờ nội dung) người học của vai đó cần xong tới cổng ấy. Giờ thực tế gồm cả chạy lab.</p>' +
      '<div class="tbl"><table class="tracks"><thead><tr><th>Vai trò</th><th>Bài (chính / tự chọn)</th><th>Giờ nội dung</th><th>Giờ thực tế</th>' + MILESTONES.map(function (m) { return "<th>Mốc " + m[1] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      roles.map(function (r) {
        var s = roleTrackSummary(r);
        return "<tr><td><b>" + esc(r.name) + "</b></td><td>" + s.total + " (" + s.core + " / " + s.optional + ")</td><td>" + (Math.round(s.min / 6) / 10) + " giờ</td><td>" + esc(r.branch && r.branch.hours_realistic ? "khoảng " + r.branch.hours_realistic + " giờ" : "–") + "</td>" +
          s.ms.map(function (m) { return "<td>" + (m.n ? (m.id ? '<a href="#l-' + m.id + '">' + m.n + " bài</a>" : m.n + " bài") + '<div class="muted" style="font-size:12px">' + fmtMin(m.min) + "</div>" : "–") + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div></section>";
    var owners = DATA.owners || [];
    h += '<section class="section"><div class="section-head"><div><div class="eyebrow">Phân công và độ mới</div><h2>' + owners.length + " nhóm phụ trách nội dung</h2></div></div>" +
      (stale.length ? '<div class="stale-alert" role="alert"><b>' + stale.length + " bài đã quá hạn rà lại hoặc hết hiệu lực dữ kiện:</b><ul>" + stale.map(function (l) {
        return '<li><a href="#l-' + l.id + '">' + esc(l.title) + "</a> <code>" + esc(l.id) + "</code> · " + esc(freshness(l).why.join("; ")) + (l.fact_owner ? " · " + esc(l.fact_owner) + " cần xác nhận" : "") + " · phụ trách " + esc(ownerName(l.owner_team)) + "</li>";
      }).join("") + "</ul></div>" : '<div class="msg ok">Mọi bài đều còn trong hạn rà lại hôm ' + esc(fmtDate(t)) + ".</div>") +
      '<div class="tbl"><table class="owners"><thead><tr><th>Nhóm phụ trách</th><th>Trạng thái</th><th>Số bài</th><th>Quá hạn</th><th>Tới hạn trong 30 ngày</th><th>Bài cần rà</th></tr></thead><tbody>' +
      owners.map(function (o) {
        var ls = ORDER.map(function (id) { return LESSONS[id]; }).filter(function (l) { return l.owner_team === o.id; });
        var over = ls.filter(function (l) { return freshness(l).state === "over"; }), soon = ls.filter(function (l) { return freshness(l).state === "soon"; });
        return '<tr data-owner="' + esc(o.id) + '"><td><b>' + esc(o.name) + '</b><div class="muted" style="font-size:12px"><code>' + esc(o.id) + "</code></div></td><td>" + esc(o.status || "") + "</td><td>" + ls.length + "</td><td>" + (over.length ? '<span class="chip bad">' + over.length + "</span>" : "0") + "</td><td>" + (soon.length ? '<span class="chip warn">' + soon.length + "</span>" : "0") + "</td><td>" +
          (over.concat(soon).map(function (l) { return '<a href="#l-' + l.id + '">' + esc(l.id) + "</a>"; }).join(", ") || '<span class="muted">–</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";
    h += '<section class="section"><div class="section-head"><div><div class="eyebrow">Trình kiểm tra tiến độ người học</div><h2>Nạp file tiến độ (.json)</h2></div><button type="button" class="btn small" id="mBackup">Sao lưu / Nạp tiến độ của tôi</button></div>' +
      '<label class="drop" id="drop" for="mFiles"><input id="mFiles" class="sr" type="file" accept=".json,application/json" multiple><b>Kéo thả</b> một hoặc nhiều file <code>' + FORMAT + '</code> vào đây, hoặc <u>chọn file</u>. File chỉ đọc trong trình duyệt này, không gửi đi đâu.</label><div id="inspect"></div></section>';
    return h;
  }

  /* ------------------------------------------------------------------ team progress (db + user capabilities) */
  var cloud = { tried: false, db: null, user: null, uid: null, admin: false, last: "" };
  function initCloud() {
    if (cloud.tried) return Promise.resolve(cloud);
    cloud.tried = true;
    if (!window.claude || !window.claude.use) return Promise.resolve(cloud);
    return Promise.all([window.claude.use("db"), window.claude.use("user")]).then(function (r) {
      cloud.db = r[0]; cloud.user = r[1];
      if (!cloud.db || !cloud.user) return cloud;
      return Promise.all([cloud.user.id(), cloud.user.canEdit()]).then(function (x) { cloud.uid = x[0]; cloud.admin = !!x[1]; syncCloud(); return cloud; });
    }).catch(function () { return cloud; });
  }
  var syncT = null;
  function syncCloud() {
    if (!cloud.db || !cloud.uid) return;
    clearTimeout(syncT);
    syncT = setTimeout(function () {
      var done = ORDER.filter(isDone), q = 0, qr = 0;
      Object.keys(P.steps).forEach(function (k) { var s = P.steps[k]; if (s && typeof s === "object" && s.first != null) { q++; if (s.first) qr++; } });
      var last = null, lastAt = 0;
      Object.keys(P.lessons).forEach(function (k) { var x = P.lessons[k]; var at = Math.max(x.done || 0, x.opened || 0); if (at > lastAt && LESSONS[k]) { lastAt = at; last = k; } });
      var doc = { role: role || "", done: done, quizRight: qr, quizTotal: q, last: last || "", lastAt: lastAt ? new Date(lastAt).toISOString() : "" };
      var sig = JSON.stringify(doc);
      if (sig === cloud.last) return;
      cloud.last = sig;
      doc.updatedAt = new Date().toISOString();
      cloud.db.doc("progress/" + cloud.uid).set(doc).catch(function () { cloud.last = ""; });
    }, 2500);
  }
  function viewMentor() {
    var cloudOn = !!(window.claude && window.claude.use);
    main.innerHTML = '<div class="page"><div class="eyebrow">Mentor</div><h1 style="margin:6px 0 8px">Mentor và lộ trình nhóm</h1><p class="lead">Toàn cảnh các lộ trình, ai phụ trách bài nào và bài nào cần rà lại, cùng tiến độ người học từ file họ gửi. ' +
      (cloudOn ? "Trong claude.ai, tiến độ nhóm còn được đồng bộ tự động ở bảng đầu tiên." : "Trang tĩnh không có kho dữ liệu chung: người học gửi file tiến độ, mentor nạp vào bảng bên dưới.") + "</p>" +
      (cloudOn ? '<section class="section"><div class="section-head"><div><div class="eyebrow">claude.ai</div><h2>Tiến độ nhóm đồng bộ</h2></div></div><div id="team"><div class="empty">Đang kết nối…</div></div></section>' : "") +
      mentorDashboard() + "</div>";
    $("#mBackup").onclick = function () { backupDialog(this); };
    var inp = $("#mFiles"), drop = $("#drop");
    inp.onchange = function () { inspectFiles(inp.files); inp.value = ""; };
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
    drop.addEventListener("drop", function (e) { if (e.dataTransfer) inspectFiles(e.dataTransfer.files); });
    drawInspector();
    if (!cloudOn) return;
    var box = $("#team"), timer = setTimeout(function () { if (box.textContent.indexOf("Đang kết nối") >= 0) box.innerHTML = '<div class="empty">Chưa kết nối được kho dữ liệu chung. Tiến độ của bạn vẫn được lưu trên trình duyệt này.</div>'; }, 10000);
    initCloud().then(function () {
      if (!cloud.db || !cloud.uid) {
        clearTimeout(timer);
        box.innerHTML = '<div class="empty">Bạn chưa đăng nhập claude.ai, nên không có tiến độ nhóm đồng bộ. Dùng bảng nạp file bên dưới.</div>';
        return;
      }
      cloud.db.collection("progress").onSnapshot(function (snap) {
        clearTimeout(timer);
        var docs = snap.docs.filter(function (d) { return d.exists; });
        var ids = docs.map(function (d) { return d.id; });
        cloud.user.profiles(ids).then(function (ps) { drawTeam(box, docs, ps); });
      }, function () { clearTimeout(timer); box.innerHTML = '<div class="empty">Không đọc được tiến độ nhóm lúc này.</div>'; });
    });
  }
  function drawTeam(box, docs, ps) {
    if (!docs.length) { box.innerHTML = '<div class="empty">Chưa có ai lưu tiến độ. Khi người học mở trang này trong claude.ai, tiến độ của họ sẽ hiện ở đây.</div>'; return; }
    var rows = docs.map(function (d) {
      var x = d.data() || {}, p = ps[d.id] || {}, done = (x.done || []).filter(function (id) { return LESSONS[id]; });
      var tr = track(x.role || ""), s = { total: tr.length, done: tr.filter(function (l) { return done.indexOf(l.id) >= 0; }).length };
      var pct = s.total ? Math.round(100 * s.done / s.total) : 0, ro = roleObj(x.role);
      var nx = null;
      for (var i = 0; i < tr.length; i++) if (done.indexOf(tr[i].id) < 0) { nx = tr[i]; break; }
      return "<tr><td><div class=\"person\"><img alt=\"\" src=\"" + esc(p.avatarUrl || "") + "\"><span>" + esc(p.name || "Người học") + (p.isMe ? " (bạn)" : "") + "</span></div></td><td>" + esc(ro ? ro.short : "Chưa chọn") + "</td><td>" + s.done + "/" + s.total + '<div class="meter"><i style="width:' + pct + '%"></i></div></td><td>' +
        (x.quizTotal ? Math.round(100 * x.quizRight / x.quizTotal) + "% (" + x.quizTotal + " câu)" : "–") + "</td><td>" + (nx ? '<a href="#l-' + nx.id + '">' + esc(nx.title) + "</a>" : "Hoàn thành") + "</td><td>" + esc(x.lastAt ? new Date(x.lastAt).toLocaleDateString("vi-VN") : "") + "</td></tr>";
    });
    box.innerHTML = (cloud.admin ? "" : '<p class="muted" style="font-size:13.5px">Bạn đang thấy tiến độ của riêng bạn. Mentor và người có quyền chỉnh sửa trang thấy cả nhóm.</p>') +
      '<div class="tbl team-table"><table><thead><tr><th>Người học</th><th>Vai trò</th><th>Tiến độ lộ trình</th><th>Quiz đúng lần đầu</th><th>Bài tiếp theo</th><th>Hoạt động gần nhất</th></tr></thead><tbody>' + rows.join("") + "</tbody></table></div>";
  }

  /* ------------------------------------------------------------------ ask Claude about a lesson (sample capability) */
  function askBox() {
    return '<div class="ask" id="askBox" hidden><b style="color:var(--fg)">Hỏi Bảo An về bài này</b><div class="muted" style="font-size:13px">Câu trả lời dựa trên nội dung bài và dùng hạn mức Claude của bạn. Code vẫn là nguồn đúng nhất; hãy mở file được dẫn để kiểm tra.</div><textarea id="askQ" placeholder="Ví dụ: vì sao FarmHub không được đọc thẳng database của FarmNet?"></textarea><div class="row"><button class="btn primary small" type="button" id="askGo">Hỏi</button><button class="btn small" type="button" id="askStop" hidden>Dừng</button></div><div class="ask-out" id="askOut"></div></div>';
  }
  var sampleFn = null, sampleTried = false;
  function wireAsk(l) {
    var box = $("#askBox");
    function ready(s) {
      if (!s) return;
      sampleFn = s;
      box.hidden = false;
      var ctl = null;
      $("#askGo").onclick = function () {
        var q = $("#askQ").value.trim(), out = $("#askOut");
        if (!q) { $("#askQ").focus(); return; }
        ctl = new AbortController();
        out.textContent = "Đang nghĩ…";
        $("#askGo").disabled = true; $("#askStop").hidden = false;
        var prompt = "Bạn là Bảo An, buddy onboarding của team Tech TechCoop. Trả lời bằng tiếng Việt, ngắn gọn, chỉ dựa trên nội dung bài học dưới đây. Nếu bài không đủ để trả lời, nói rõ là chưa chắc và gợi ý file code hoặc người nên hỏi. Không bịa đường dẫn, lệnh hay số liệu.\n\nBÀI: " + l.title + "\n\n" + l.text.slice(0, 14000) + "\n\nCÂU HỎI: " + q;
        sampleFn(prompt, { signal: ctl.signal, onText: function (u) { out.textContent = u.text; } }).then(function () { }, function (e) {
          if (e && e.code === "cancelled") { out.textContent = e.text || ""; return; }
          if (e && (e.code === "not_granted" || e.code === "sampling_disabled" || e.code === "not_declared")) { box.hidden = true; return; }
          out.textContent = (e && e.text ? e.text + "\n\n" : "") + (e && e.code === "rate_limited" ? "Đang bị giới hạn lượt hỏi, thử lại sau ít phút." : "Chưa hỏi được lúc này, thử lại sau.");
        }).then(function () { $("#askGo").disabled = false; $("#askStop").hidden = true; });
      };
      $("#askStop").onclick = function () { if (ctl) ctl.abort(); };
    }
    if (sampleFn) { ready(sampleFn); return; }
    if (sampleTried || !window.claude || !window.claude.use) return;
    sampleTried = true;
    window.claude.use("sample").then(ready, function () { });
  }

  /* ------------------------------------------------------------------ guide */
  function viewGuide() {
    var g = DATA.curriculum.guide || {};
    main.innerHTML = '<div class="page-narrow"><div class="eyebrow">Hướng dẫn</div><h1 style="margin:6px 0 8px">Cách học và cách đóng góp</h1><div class="prose">' + (g.html || "") + "</div></div>";
    addCopyButtons(main);
  }
  function notFound() { main.innerHTML = '<div class="page-narrow"><h1>Không tìm thấy trang</h1><p><a href="#home">Về trang tổng quan</a></p></div>'; }

  /* ------------------------------------------------------------------ router */
  function route() {
    var h = (location.hash || "#home").slice(1) || "home";
    setNav(h);
    $("#shell").classList.remove("nav-open");
    $("#navToggle").setAttribute("aria-expanded", "false");
    if (h === "home") viewHome();
    else if (h === "path") viewPath();
    else if (h === "map") viewMap();
    else if (h === "flows") viewFlows();
    else if (h === "services") viewServices();
    else if (h === "glossary") viewGlossary();
    else if (h === "review") viewReview();
    else if (h === "mentor") viewMentor();
    else if (h === "search") viewSearch();
    else if (h === "guide") viewGuide();
    else if (h.indexOf("l-") === 0) viewLesson(h.slice(2));
    else if (h.indexOf("svc-") === 0) viewService(h.slice(4));
    else if (h.indexOf("g-") === 0) viewGlossary(h.slice(2));
    else notFound();
    updateChrome();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }

  function start(data) {
    DATA = data;
    DATA.lessons.forEach(function (l) { LESSONS[l.id] = l; });
    (DATA.curriculum.parts || []).forEach(function (p) { p.lessons.forEach(function (id) { if (LESSONS[id] && ORDER.indexOf(id) < 0) ORDER.push(id); }); });
    DATA.lessons.forEach(function (l) { if (ORDER.indexOf(l.id) < 0) ORDER.push(l.id); });
    DATA.system.nodes.forEach(function (n) { NODES[n.id] = n; });
    DATA.glossary.forEach(function (t) { TERMS[t.id] = t; });
    if (role && !roleObj(role)) role = "";
    $("#roleBtn").onclick = roleDialog;
    $$("[data-backup]").forEach(function (b) { b.onclick = function () { $("#shell").classList.remove("nav-open"); backupDialog(b); }; });
    $("#navToggle").onclick = function () {
      var open = $("#shell").classList.toggle("nav-open");
      this.setAttribute("aria-expanded", open ? "true" : "false");
    };
    var si = $("#searchInput"), st = null;
    $("#searchForm").addEventListener("submit", function (e) { e.preventDefault(); searchQ = si.value; if (location.hash === "#search") viewSearch(); else location.hash = "search"; });
    si.addEventListener("input", function () {
      clearTimeout(st);
      st = setTimeout(function () { searchQ = si.value; if (searchQ.trim().length >= 2) { if (location.hash === "#search") viewSearch(); else location.hash = "search"; } }, 220);
    });
    window.addEventListener("hashchange", route);
    route();
    initCloud();
  }

  var inline = document.getElementById("academy-data");
  if (inline) start(JSON.parse(inline.textContent));
  else fetch("data/content.json").then(function (r) { return r.json(); }).then(start, function () {
    main.innerHTML = '<div class="page-narrow"><h1>Không tải được nội dung</h1><p>Mở file <code>dist/standalone.html</code> nếu bạn đang xem trực tiếp từ ổ đĩa.</p></div>';
  });
})();
