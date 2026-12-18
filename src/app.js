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
  P.lessons = P.lessons || {}; P.steps = P.steps || {}; P.srs = P.srs || {};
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
    var key = route.indexOf("l-") === 0 || route.indexOf("preview-") === 0 ? "path" : route.indexOf("svc-") === 0 ? "services" : route.indexOf("g-") === 0 ? "glossary" : route;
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
    if (!l) return notFound();
    var t = track(role).map(function (x) { return x.id; }), seq = t.indexOf(id) >= 0 ? t : ORDER, i = seq.indexOf(id);
    var prev = i > 0 ? LESSONS[seq[i - 1]] : null, next = i >= 0 && i < seq.length - 1 ? LESSONS[seq[i + 1]] : null;
    var p = partOf(id), miss = l.prereq.filter(function (x) { return !isDone(x); });
    var sc = l.scene && DATA.scenes ? DATA.scenes[l.scene] : null;
    var crumbs = '<div class="crumbs"><a href="#path">Lộ trình</a><span>›</span><span>' + esc(p ? (p.code ? p.code + " · " : "") + p.title : "") + "</span></div>";
    var previewLink = sc && window.LessonPlayerPreview && window.LessonPlayerPreview.supports(id)
      ? '<p class="lesson-player-preview-link"><a href="#preview-' + id + '">Xem thử trình phát mới</a> · không ghi tiến độ</p>' : "";
    var h = (sc ? '<div class="lesson-story">' + crumbs + '<header class="lesson-head"><h1>' + esc(l.title) + '</h1><p class="sub">' + (sc.subtitle || esc(l.summary)) + '</p><div class="row">' + lvBars(l.level) + kindChip(l.kind) + '<span class="chip">' + l.minutes + " phút</span><span class=\"chip\">" + sc.steps.length + ' bước</span></div></header>' + previewLink + '<div id="sceneHost"></div></div>' : "") +
      '<div class="lesson-layout"><article>' + (sc ? "" : crumbs) +
      '<header class="lesson-head"' + (sc ? ' hidden' : "") + '><h1>' + esc(l.title) + '</h1><div class="row">' + lvBars(l.level) + kindChip(l.kind) + '<span class="chip">' + l.minutes + " phút</span>" +
      l.roles.map(function (r) { var ro = roleObj(r); return r === "all" ? '<span class="chip brand">Mọi vai trò</span>' : ro ? '<span class="chip' + (r === role ? " brand" : "") + '">' + esc(ro.short) + "</span>" : ""; }).join("") +
      (l.verified ? '<span class="chip ok" title="Ngày đối chiếu nội dung với code">Đối chiếu code ' + esc(l.verified) + "</span>" : "") + "</div>" +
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
      window.Scenes.mount($("#sceneHost"), sc, {
        start: typeof saved === "number" ? saved : -1,
        onStep: function (n, total, silent) {
          if (silent) return;
          P.steps[sk] = n;
          if (n === total - 1) P.steps[id + "#scene-done"] = 1;
          persist();
        }
      });
    }
    hydrate(l);
    drawComplete(l);
    wireToc();
    wireAsk(l);
    addCopyButtons(main);
    if (!P.lessons[id]) { P.lessons[id] = { opened: Date.now() }; save("progress", P); }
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
    var letters = "ABCDEFG";
    el.innerHTML = '<div class="blk-frame quiz"><div class="blk-head"><div><span class="tag">Tự kiểm tra</span><span class="ttl">' + b.qs.length + ' câu, chọn một đáp án</span></div><span class="score"></span></div><div class="blk-body">' +
      b.qs.map(function (q, i) {
        return '<div class="q" data-q="' + i + '"><div class="qt"><span>' + (i + 1) + ".</span><div>" + q.q + '</div></div><div class="opts">' +
          q.opts.map(function (o, j) { return '<button type="button" class="opt" data-o="' + j + '"><b>' + letters[j] + "</b><span>" + o.t + "</span></button>"; }).join("") + '</div><div class="why" hidden></div></div>';
      }).join("") + "</div></div>";
    function paint(i, chosen) {
      var q = b.qs[i], box = $('.q[data-q="' + i + '"]', el), right = q.opts[chosen] && q.opts[chosen].ok;
      $$(".opt", box).forEach(function (btn, j) {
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
    var out = {};
    ORDER.forEach(function (id) {
      var l = LESSONS[id];
      l.blocks.forEach(function (b, n) { if (b.type === "quiz") b.qs.forEach(function (q, i) { out[qkey(l, n, i)] = { q: q, l: l }; }); });
    });
    return out;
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
    var k = due[0], item = all[k], q = item.q, letters = "ABCDEFG";
    rv.innerHTML = '<div class="card review-card quiz"><div class="from">Từ bài <a href="#l-' + item.l.id + '">' + esc(item.l.title) + "</a> · còn " + due.length + ' câu hôm nay</div><div class="q" style="border:0;padding:0"><div class="qt"><div>' + q.q + '</div></div><div class="opts">' +
      q.opts.map(function (o, j) { return '<button type="button" class="opt" data-o="' + j + '"><b>' + letters[j] + "</b><span>" + o.t + "</span></button>"; }).join("") + '</div><div class="why" hidden></div></div></div>';
    rv.onclick = function (e) {
      var o = e.target.closest(".opt");
      if (!o || o.disabled) return;
      var j = +o.getAttribute("data-o"), right = !!q.opts[j].ok, s = P.srs[k];
      $$(".opt", rv).forEach(function (b, i) { b.disabled = true; if (q.opts[i].ok) b.classList.add("right"); else if (i === j) b.classList.add("wrong"); });
      s.box = right ? Math.min(6, s.box + 1) : 1;
      s.due = Date.now() + (right ? INTERVALS[s.box] : 0) * DAY + (right ? 0 : 60e3);
      persist();
      var w = $(".why", rv);
      w.hidden = false; w.className = "why " + (right ? "ok" : "no");
      w.innerHTML = "<b>" + (right ? "Đúng." : "Chưa đúng.") + "</b> " + q.why + '<div style="margin-top:10px"><button type="button" class="btn small primary" id="rvNext">Câu tiếp →</button></div>';
      $("#rvNext").onclick = viewReview;
      $("#rvNext").focus();
    };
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
    main.innerHTML = '<div class="page"><div class="eyebrow">Mentor</div><h1 style="margin:6px 0 8px">Tiến độ nhóm</h1><p class="lead">Mỗi người học tự lưu tiến độ của mình vào học viện; người có quyền chỉnh sửa trang (mentor, lead) thấy tiến độ của cả nhóm để biết ai đang kẹt ở đâu.</p><div id="team" style="margin-top:18px"><div class="empty">Đang kết nối…</div></div></div>';
    var box = $("#team"), timer = setTimeout(function () { if (box.textContent.indexOf("Đang kết nối") >= 0) box.innerHTML = '<div class="empty">Chưa kết nối được kho dữ liệu chung. Tiến độ của bạn vẫn được lưu trên trình duyệt này.</div>'; }, 10000);
    initCloud().then(function () {
      if (!cloud.db || !cloud.uid) {
        clearTimeout(timer);
        box.innerHTML = '<div class="empty">Trang này đang mở ngoài claude.ai (hoặc bạn chưa đăng nhập), nên không có tiến độ nhóm. Tiến độ của bạn vẫn được lưu trên trình duyệt này.</div>';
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
    if (window.LessonPlayerPreview) window.LessonPlayerPreview.destroy();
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
    else if (h.indexOf("preview-") === 0 && window.LessonPlayerPreview && window.LessonPlayerPreview.supports(h.slice(8))) {
      var previewLesson = LESSONS[h.slice(8)];
      if (previewLesson && DATA.scenes && DATA.scenes[previewLesson.scene])
        window.LessonPlayerPreview.mount(main, previewLesson, DATA.scenes[previewLesson.scene], DATA.curriculum.levels);
      else notFound();
    }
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
