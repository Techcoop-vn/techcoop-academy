/* TechCoop Academy: diagram renderers (inline SVG, no libraries).
   Each renderer takes a host element and a block object produced by build.py. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function textOf(html) {
    var d = document.createElement("div");
    d.innerHTML = html || "";
    return d.textContent || "";
  }
  /* rough text width at a font size, good enough to size boxes */
  function tw(s, size) {
    var w = 0, i, c;
    s = String(s || "");
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      w += c === 32 ? 0.3 : (c >= 65 && c <= 90) || c === 87 || c === 77 ? 0.66 : c < 128 ? 0.55 : 0.58;
    }
    return w * size;
  }
  function fit(s, max, size) {
    s = String(s || "");
    if (tw(s, size) <= max) return s;
    while (s.length > 1 && tw(s + "…", size) > max) s = s.slice(0, -1);
    return s + "…";
  }
  function svg(w, h, cls, label, inner) {
    return '<svg class="diagram ' + (cls || "") + '" viewBox="0 0 ' + w + " " + h + '" width="' + w + '" role="img" aria-label="' + esc(label) +
      '" style="max-width:100%;height:auto" xmlns="' + NS + '">' + inner + "</svg>";
  }
  function arrowHead(x, y, dir, cls) {
    /* dir: +1 points right, -1 points left, "down", "up" */
    var p;
    if (dir === 1) p = [x, y, x - 8, y - 4.5, x - 8, y + 4.5];
    else if (dir === -1) p = [x, y, x + 8, y - 4.5, x + 8, y + 4.5];
    else if (dir === "down") p = [x, y, x - 4.5, y - 8, x + 4.5, y - 8];
    else p = [x, y, x - 4.5, y + 8, x + 4.5, y + 8];
    return '<polygon class="head ' + (cls || "") + '" points="' + p.join(",") + '"/>';
  }
  function frame(title, tag, body, extraHead) {
    return '<div class="blk-frame">' + (title || tag ? '<div class="blk-head"><div><span class="tag">' + esc(tag || "") + '</span><span class="ttl">' + esc(title || "") +
      "</span></div>" + (extraHead || "") + "</div>" : "") + body + "</div>";
  }

  /* ------------------------------------------------------------------ sequence */
  function seq(host, b) {
    var actors = b.actors, n = actors.length;
    var col = Math.max(150, Math.min(210, 980 / n));
    var left = 20, top = 16, headH = 40, row = 46, noteRow = 40, sepRow = 34;
    var W = Math.max(560, left * 2 + col * n);
    var xs = {};
    actors.forEach(function (a, i) { xs[a.id] = left + col * i + col / 2; });
    var y = top + headH + 22, parts = [], stepIdx = 0, rows = [];
    b.steps.forEach(function (s) {
      if (s.sep) {
        parts.push('<g class="sep"><line x1="8" x2="' + (W - 8) + '" y1="' + (y + 10) + '" y2="' + (y + 10) + '" stroke-dasharray="2 4"/><text x="12" y="' + (y + 5) + '">' + esc(s.sep) + "</text></g>");
        y += sepRow;
        return;
      }
      if (s.note) {
        var xsN = s.over.map(function (id) { return xs[id]; });
        var x1 = Math.min.apply(null, xsN) - col / 2 + 12, x2 = Math.max.apply(null, xsN) + col / 2 - 12;
        var t = textOf(s.note);
        parts.push('<g class="note"><rect x="' + x1 + '" y="' + (y - 4) + '" width="' + (x2 - x1) + '" height="28" rx="6"/><text x="' + ((x1 + x2) / 2) +
          '" y="' + (y + 14) + '" text-anchor="middle">' + esc(fit(t, x2 - x1 - 16, 11.5)) + "</text><title>" + esc(t) + "</title></g>");
        y += noteRow;
        return;
      }
      stepIdx += 1;
      var ax = xs[s.from], bx = xs[s.to], self = s.from === s.to, dir = bx >= ax ? 1 : -1;
      var lineY = y + 16, g = '<g class="step ' + s.kind + '" data-i="' + (stepIdx - 1) + '" tabindex="0" role="button" aria-label="Bước ' + stepIdx + ": " + esc(s.label) + '">';
      g += '<rect class="hit" x="0" y="' + (y - 10) + '" width="' + W + '" height="' + row + '" rx="4"/>';
      var span = self ? col - 40 : Math.abs(bx - ax) - 30;
      if (self) {
        g += '<path class="arr" d="M' + ax + " " + (lineY - 6) + " h40 v16 h-34" + '"/>' + arrowHead(ax + 2, lineY + 10, -1);
        g += '<text class="lbl" x="' + (ax + 46) + '" y="' + (lineY + 6) + '">' + esc(fit(s.label, col - 56, 12)) + "</text>";
      } else {
        g += '<line x1="' + ax + '" y1="' + lineY + '" x2="' + (bx - dir * 2) + '" y2="' + lineY + '"/>' + arrowHead(bx - dir * 1, lineY, dir);
        g += '<text class="lbl" x="' + ((ax + bx) / 2) + '" y="' + (lineY - 7) + '" text-anchor="middle">' + esc(fit(s.label, span, 12)) + "</text>";
      }
      var nx = Math.min(ax, self ? ax : bx) - 14;
      if (nx < 12) nx = 12;
      g += '<g class="num"><circle cx="' + nx + '" cy="' + lineY + '" r="9"/><text x="' + nx + '" y="' + (lineY + 3.6) + '" text-anchor="middle">' + stepIdx + "</text></g>";
      g += "<title>" + esc(stepIdx + ". " + s.label) + "</title></g>";
      parts.push(g);
      rows.push(s);
      y += row;
    });
    var H = y + 10, heads = "", lifes = "";
    actors.forEach(function (a) {
      var x = xs[a.id], w = col - 22;
      lifes += '<line class="life" x1="' + x + '" x2="' + x + '" y1="' + (top + headH) + '" y2="' + (H - 6) + '"/>';
      heads += '<g class="actor"><rect x="' + (x - w / 2) + '" y="' + top + '" width="' + w + '" height="' + headH + '" rx="8"/><text x="' + x + '" y="' + (top + 25) +
        '" text-anchor="middle">' + esc(fit(a.name, w - 14, 12.5)) + "</text><title>" + esc(a.name) + "</title></g>";
    });
    var label = (b.title || "Sơ đồ tuần tự") + ": " + rows.map(function (s, i) { return (i + 1) + ". " + s.label; }).join("; ");
    var legend = '<div class="legend"><span><i style="border-color:var(--k-http)"></i>gọi (request)</span><span><i style="border-color:var(--muted);border-top-style:dashed"></i>trả về</span><span><i style="border-color:var(--k-event);border-top-style:dotted"></i>sự kiện bất đồng bộ</span></div>';
    var panel = '<div class="seq-panel"><div class="now"><b class="pos">0/' + rows.length + '</b><span class="txt">Bấm "Bắt đầu" để đi từng bước, hoặc bấm vào một mũi tên.</span></div><div class="det"></div><div class="cite-line"></div>' +
      '<div class="row"><button class="btn small" data-act="prev" type="button">← Trước</button><button class="btn small primary" data-act="next" type="button">Bắt đầu</button><button class="btn small" data-act="all" type="button">Xem toàn bộ</button>' + legend + "</div></div>";
    host.innerHTML = frame(b.title, "Sơ đồ tuần tự", '<div class="seq"><div class="scroll-x blk-body">' + svg(W, H, "", label, lifes + heads + parts.join("")) + "</div>" + panel + "</div>");
    var root = host.querySelector(".seq"), cur = -1;
    function show(i) {
      cur = i;
      root.classList.toggle("stepping", i >= 0);
      root.querySelectorAll(".step").forEach(function (g) {
        var k = +g.getAttribute("data-i");
        g.classList.toggle("on", k === i);
        g.classList.toggle("past", i >= 0 && k < i);
      });
      var pos = root.querySelector(".pos"), txt = root.querySelector(".txt"), det = root.querySelector(".det"), cl = root.querySelector(".cite-line");
      var next = root.querySelector('[data-act="next"]');
      if (i < 0) {
        pos.textContent = "0/" + rows.length; txt.textContent = "Bấm \"Bắt đầu\" để đi từng bước, hoặc bấm vào một mũi tên."; det.innerHTML = ""; cl.innerHTML = ""; next.textContent = "Bắt đầu";
        return;
      }
      var s = rows[i], an = actorName(s.from), bn = actorName(s.to);
      pos.textContent = (i + 1) + "/" + rows.length;
      txt.textContent = an + " → " + bn + ": " + s.label;
      det.innerHTML = s.detail || "";
      cl.innerHTML = s.cite ? '<span class="muted" style="font-size:13px">Code: </span>' + s.cite : "";
      next.textContent = i >= rows.length - 1 ? "Xong" : "Tiếp →";
      var g = root.querySelector('.step[data-i="' + i + '"]');
      if (g && g.scrollIntoView) {
        var sc = root.querySelector(".scroll-x"), bb = g.getBoundingClientRect(), sb = sc.getBoundingClientRect();
        if (bb.top < sb.top || bb.bottom > sb.bottom) { /* the frame scrolls with the page; nothing to do */ }
      }
    }
    function actorName(id) { for (var k = 0; k < actors.length; k++) if (actors[k].id === id) return actors[k].name; return id; }
    root.addEventListener("click", function (e) {
      var st = e.target.closest(".step");
      if (st) { show(+st.getAttribute("data-i")); return; }
      var act = e.target.closest("[data-act]");
      if (!act) return;
      var a = act.getAttribute("data-act");
      if (a === "next") show(cur >= rows.length - 1 ? -1 : cur + 1);
      if (a === "prev") show(Math.max(-1, cur - 1));
      if (a === "all") show(-1);
    });
    root.addEventListener("keydown", function (e) {
      var st = e.target.closest && e.target.closest(".step");
      if (st && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); show(+st.getAttribute("data-i")); }
    });
  }

  /* ------------------------------------------------------------------ state machine */
  function states(host, b) {
    var flow = b.flow, labels = b.labels || {}, notes = b.notes || {};
    var all = flow.slice();
    (b.side || []).forEach(function (s) { [s.from, s.to].forEach(function (k) { if (all.indexOf(k) < 0) all.push(k); }); });
    var gap = 34, h = 54, pad = 14, x = 16, y = 26, pos = {}, boxes = "";
    all.forEach(function (k, i) {
      var lbl = labels[k] || k, w = Math.max(tw(lbl, 13), tw(k, 11)) + pad * 2;
      w = Math.max(92, Math.min(200, w));
      var isFlow = flow.indexOf(k) >= 0;
      var yy = isFlow ? y : y + 150;
      if (!isFlow) {
        /* off-flow states (cancel, refused...) sit under the state they branch from */
        var from = null;
        (b.side || []).forEach(function (s) { if (s.to === k && pos[s.from] && !from) from = pos[s.from]; });
        var xx = from ? from.x : x;
        pos[k] = { x: xx, y: yy, w: w };
      } else {
        pos[k] = { x: x, y: yy, w: w };
        x += w + gap;
      }
    });
    /* avoid overlap between side states */
    var sideKeys = all.filter(function (k) { return flow.indexOf(k) < 0; }).sort(function (a, c) { return pos[a].x - pos[c].x; });
    var lastR = -1e9;
    sideKeys.forEach(function (k) { if (pos[k].x < lastR + 16) pos[k].x = lastR + 16; lastR = pos[k].x + pos[k].w; });
    var W = 16, H = y + h + 30;
    all.forEach(function (k) { W = Math.max(W, pos[k].x + pos[k].w + 16); if (flow.indexOf(k) < 0) H = Math.max(H, pos[k].y + h + 20); });
    var arrows = "";
    for (var i = 0; i < flow.length - 1; i++) {
      var a = pos[flow[i]], c = pos[flow[i + 1]], yy = y + h / 2;
      arrows += '<path class="tr" d="M' + (a.x + a.w) + " " + yy + " H" + (c.x - 3) + '"/>' + arrowHead(c.x - 1, yy, 1);
    }
    var sl = "";
    (b.side || []).forEach(function (s, j) {
      var a = pos[s.from], c = pos[s.to];
      if (!a || !c) return;
      var ax = a.x + a.w / 2, ay = a.y + h, cx = c.x + c.w / 2, cy = c.y;
      if (c.y < a.y) { ay = a.y; cy = c.y + h; }
      if (c.y === a.y) {
        /* backward or skip transition on the main row: arc above */
        var top = a.y - 18 - (j % 3) * 7;
        arrows += '<path class="side" d="M' + ax + " " + a.y + " C" + ax + " " + top + " " + cx + " " + top + " " + cx + " " + (c.y - 3) + '"/>' + arrowHead(cx, c.y - 1, "down", "side");
        sl += '<text class="sl" x="' + ((ax + cx) / 2) + '" y="' + (top + 2) + '" text-anchor="middle">' + esc(s.label) + "</text>";
        return;
      }
      var my = (ay + cy) / 2;
      arrows += '<path class="side" d="M' + ax + " " + ay + " C" + ax + " " + my + " " + cx + " " + my + " " + cx + " " + (cy > ay ? cy - 3 : cy + 3) + '"/>' + arrowHead(cx, cy > ay ? cy - 1 : cy + 1, cy > ay ? "down" : "up", "side");
      if (s.label) sl += '<text class="sl" x="' + (Math.max(ax, cx) + 6) + '" y="' + (my + 4) + '">' + esc(s.label) + "</text>";
    });
    all.forEach(function (k) {
      var p = pos[k], lbl = labels[k] || k, term = flow.indexOf(k) === flow.length - 1;
      boxes += '<g class="st' + (term ? " term" : "") + '" data-k="' + esc(k) + '" tabindex="0" role="button"><rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + h + '" rx="10"/>' +
        '<text class="l" x="' + (p.x + p.w / 2) + '" y="' + (p.y + 23) + '" text-anchor="middle">' + esc(fit(lbl, p.w - 12, 13)) + "</text>" +
        '<text class="k" x="' + (p.x + p.w / 2) + '" y="' + (p.y + 41) + '" text-anchor="middle">' + esc(fit(k, p.w - 12, 11)) + "</text><title>" + esc(lbl + " (" + k + ")" + (notes[k] ? ": " + notes[k] : "")) + "</title></g>";
    });
    var label = (b.title || "Trạng thái") + ": " + flow.map(function (k) { return (labels[k] || k) + " (" + k + ")"; }).join(" → ");
    var panel = '<div class="seq-panel"><div class="det st-note">Bấm vào một trạng thái để xem ý nghĩa.</div></div>';
    host.innerHTML = frame(b.title, "Vòng đời trạng thái", '<div class="states"><div class="scroll-x blk-body">' + svg(W, H, "", label, arrows + sl + boxes) + "</div>" + panel + "</div>");
    var root = host.querySelector(".states");
    root.addEventListener("click", function (e) {
      var g = e.target.closest(".st");
      if (!g) return;
      root.querySelectorAll(".st").forEach(function (x) { x.classList.toggle("on", x === g); });
      var k = g.getAttribute("data-k"), out = root.querySelector(".st-note");
      out.innerHTML = "<b>" + esc(labels[k] || k) + '</b> <code>' + esc(k) + "</code>" + (notes[k] ? ": " + esc(notes[k]) : "");
    });
  }

  /* ------------------------------------------------------------------ top-down tree */
  function tree(host, b) {
    var nodeW = 150, nodeH = 46, hGap = 16, vGap = 46, leaves = 0;
    function measure(n, d) {
      n.d = d;
      if (!n.kids.length) { n.leaf = leaves++; n.span = 1; return 1; }
      n.span = n.kids.reduce(function (s, k) { return s + measure(k, d + 1); }, 0);
      return n.span;
    }
    measure(b.root, 0);
    var depth = 0;
    function place(n, x0) {
      depth = Math.max(depth, n.d);
      if (!n.kids.length) { n.x = x0 + nodeW / 2; }
      else {
        var x = x0;
        n.kids.forEach(function (k) { place(k, x); x += k.span * (nodeW + hGap); });
        n.x = (n.kids[0].x + n.kids[n.kids.length - 1].x) / 2;
      }
      n.y = 14 + n.d * (nodeH + vGap);
    }
    place(b.root, 14);
    var W = 28 + leaves * (nodeW + hGap) - hGap, H = 28 + (depth + 1) * (nodeH + vGap) - vGap;
    var edges = "", nodes = "";
    (function walk(n) {
      n.kids.forEach(function (k) {
        var my = n.y + nodeH + vGap / 2;
        edges += '<path class="e" d="M' + n.x + " " + (n.y + nodeH) + " V" + my + " H" + k.x + " V" + k.y + '"/>';
        walk(k);
      });
      var w = nodeW;
      nodes += '<g class="nd' + (n.d === 0 ? " root" : "") + '"><rect x="' + (n.x - w / 2) + '" y="' + n.y + '" width="' + w + '" height="' + nodeH + '" rx="9"/>' +
        '<text class="l" x="' + n.x + '" y="' + (n.y + (n.sub ? 20 : 27)) + '" text-anchor="middle">' + esc(fit(n.label, w - 12, 12.5)) + "</text>" +
        (n.sub ? '<text class="s" x="' + n.x + '" y="' + (n.y + 36) + '" text-anchor="middle">' + esc(fit(n.sub, w - 12, 10.5)) + "</text>" : "") +
        "<title>" + esc(n.label + (n.sub ? " — " + n.sub : "")) + "</title></g>";
    })(b.root);
    var flat = [];
    (function walk(n, p) { flat.push((p ? p + " › " : "") + n.label); n.kids.forEach(function (k) { walk(k, n.label); }); })(b.root, "");
    host.innerHTML = frame(b.title, "Cây", '<div class="tree scroll-x blk-body">' + svg(W, H, "", (b.title || "Cây") + ": " + flat.join("; "), edges + nodes) + "</div>");
  }

  /* ------------------------------------------------------------------ layer stack (HTML) */
  function layers(host, b) {
    var h = '<div class="layers blk-body">';
    b.rows.forEach(function (r) {
      h += '<div class="layer"><div class="layer-name">' + esc(r.name) + '</div><div class="layer-boxes">';
      r.boxes.forEach(function (x) { h += '<div class="layer-box"><b>' + esc(x.label) + "</b>" + (x.sub ? "<span>" + esc(x.sub) + "</span>" : "") + "</div>"; });
      h += "</div></div>";
    });
    host.innerHTML = frame(b.title, "Các tầng", h + "</div>");
  }

  /* ------------------------------------------------------------------ system map */
  var KIND_LABEL = { use: "Người dùng thao tác", grpc: "gRPC (mTLS)", http: "HTTP / JSON", event: "Sự kiện (Service Bus)", db: "Đọc thẳng database", rpc: "Odoo RPC", ext: "Hệ thống ngoài" };

  function mapSvg(sys, o) {
    o = o || {};
    var W = sys.width || 1400, H = sys.height || 760, nodes = {}, out = "";
    sys.nodes.forEach(function (n) { nodes[n.id] = n; });
    (sys.groups || []).forEach(function (g) {
      out += '<g class="band"><rect x="0" y="' + g.y + '" width="' + W + '" height="' + g.h + '" rx="0"/><text x="14" y="' + (g.y + 18) + '">' + esc(g.label) + "</text></g>";
    });
    var nw = sys.nodeW || 124, nh = sys.nodeH || 46;
    sys.edges.forEach(function (e, i) {
      var a = nodes[e.from], c = nodes[e.to];
      if (!a || !c) return;
      var aw = (a.w || nw) / 2, cw = (c.w || nw) / 2, x1 = a.x, y1 = a.y, x2 = c.x, y2 = c.y;
      var clamp = function (v, m) { return Math.max(-m, Math.min(m, v)); };
      if (Math.abs(c.y - a.y) > nh) {
        /* fan the ends out along the top and bottom sides so arrows into a busy node do not share one point */
        var down = c.y > a.y;
        x1 = a.x + clamp((c.x - a.x) * 0.3, aw - 14);
        x2 = c.x + clamp((a.x - c.x) * 0.3, cw - 14);
        y1 = a.y + (down ? nh / 2 : -nh / 2);
        y2 = c.y + (down ? -nh / 2 : nh / 2);
      } else {
        var right = c.x > a.x;
        x1 = a.x + (right ? aw : -aw);
        x2 = c.x + (right ? -cw : cw);
      }
      var bend = e.bend || 0, mx = (x1 + x2) / 2 + bend, my = (y1 + y2) / 2;
      var d = "M" + x1 + " " + y1 + " Q" + mx + " " + my + " " + x2 + " " + y2;
      var lx = (x1 + 2 * mx + x2) / 4, ly = (y1 + 2 * my + y2) / 4, lw = tw(e.label, 10.5) + 12;
      out += '<g class="edge k-' + e.kind + '" data-i="' + i + '" data-from="' + e.from + '" data-to="' + e.to + '"><path d="' + d + '" marker-end="url(#m-' + e.kind + ')"/>' +
        '<g class="lbl"><rect x="' + (lx - lw / 2) + '" y="' + (ly - 9) + '" width="' + lw + '" height="18" rx="9"/><text x="' + lx + '" y="' + (ly + 3.6) + '" text-anchor="middle">' + esc(e.label) + "</text></g><title>" +
        esc((nodes[e.from].label) + " → " + (nodes[e.to].label) + ": " + e.label + " (" + (KIND_LABEL[e.kind] || e.kind) + ")") + "</title></g>";
    });
    sys.nodes.forEach(function (n) {
      var w = n.w || nw;
      out += '<g class="node t-' + (n.tier || "svc") + '" data-id="' + n.id + '" tabindex="0" role="button" aria-label="' + esc(n.label + ". " + (n.purpose || "")) + '">' +
        '<rect x="' + (n.x - w / 2) + '" y="' + (n.y - nh / 2) + '" width="' + w + '" height="' + nh + '" rx="10"/>' +
        '<text class="l" x="' + n.x + '" y="' + (n.y + (n.sub ? -2 : 4)) + '" text-anchor="middle">' + esc(fit(n.label, w - 10, 12)) + "</text>" +
        (n.sub ? '<text class="s" x="' + n.x + '" y="' + (n.y + 12) + '" text-anchor="middle">' + esc(fit(n.sub, w - 10, 10)) + "</text>" : "") + "</g>";
    });
    var defs = "<defs>" + Object.keys(KIND_LABEL).map(function (k) {
      return '<marker id="m-' + k + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--k-' + k + ')"/></marker>';
    }).join("") + "</defs>";
    return svg(W, H, "", o.label || "Bản đồ hệ thống TechCoop", defs + out + '<g class="temp"></g><g class="bubble-layer"></g>');
  }

  function legendToggles() {
    return '<div class="legend legend-toggle">' + Object.keys(KIND_LABEL).map(function (k) {
      return '<button type="button" data-kind="' + k + '" aria-pressed="true"><i style="border-color:var(--k-' + k + ')"></i>' + esc(KIND_LABEL[k]) + "</button>";
    }).join("") + "</div>";
  }

  function mapHighlight(root, ids, edgeIdx) {
    var set = {}, eset = {};
    (ids || []).forEach(function (x) { set[x] = true; });
    (edgeIdx || []).forEach(function (x) { eset[x] = true; });
    var any = ids && ids.length;
    root.querySelectorAll(".node").forEach(function (g) {
      var id = g.getAttribute("data-id");
      g.classList.toggle("hl", !!set[id]);
      g.classList.toggle("dim", !!any && !set[id]);
    });
    /* node boxes count as taken space too, or a label between two close boxes ends up under them */
    var placed = [];
    if (any) root.querySelectorAll(".node rect").forEach(function (r) {
      placed.push({ x: +r.getAttribute("x"), y: +r.getAttribute("y"), w: +r.getAttribute("width"), h: +r.getAttribute("height") });
    });
    root.querySelectorAll(".edge").forEach(function (g) {
      var i = g.getAttribute("data-i"), lbl = g.querySelector(".lbl");
      g.classList.toggle("hl", !!eset[i]);
      g.classList.toggle("dim", !!any && !eset[i]);
      if (!lbl) return;
      lbl.removeAttribute("transform");
      if (!eset[i] || g.style.display === "none") return;
      /* shown labels must not cover each other: nudge each one up or down to the nearest free slot */
      var r = lbl.querySelector("rect"), x = +r.getAttribute("x"), y = +r.getAttribute("y"), w = +r.getAttribute("width"), h = +r.getAttribute("height");
      var tries = [0, -20, 20, -30, 30, -40, 40, -50, 50, -60, 60, -80, 80], dy = 0;
      for (var t = 0; t < tries.length; t++) {
        var yy = y + tries[t], hit = placed.some(function (p) { return x < p.x + p.w + 4 && p.x < x + w + 4 && yy < p.y + p.h + 2 && p.y < yy + h + 2; });
        if (!hit) { dy = tries[t]; break; }
      }
      placed.push({ x: x, y: y + dy, w: w, h: h });
      if (dy) lbl.setAttribute("transform", "translate(0 " + dy + ")");
    });
  }

  function connectedEdges(sys, id) {
    var r = [];
    sys.edges.forEach(function (e, i) { if (e.from === id || e.to === id) r.push(i); });
    return r;
  }

  /* full interactive map with a side panel (used by #map and service pages) */
  function systemMap(host, sys, opts) {
    opts = opts || {};
    var HINT = '<div class="eyebrow">Cách đọc</div><h3>Bấm vào một ô</h3><p>Mỗi ô là một hệ thống hoặc nhóm người dùng. Bấm vào ô để thấy nó nói chuyện với ai, bằng giao thức nào. Bấm vào nhãn ở chú giải để ẩn hoặc hiện một loại kết nối. Bấm lại ô đó, bấm chỗ trống hoặc Esc để bỏ chọn.</p>';
    host.innerHTML = '<div class="blk-frame sysmap"><div class="blk-head"><div><span class="tag">Bản đồ</span><span class="ttl">' + esc(opts.title || "Hệ thống TechCoop: ai gọi ai") + "</span></div>" + legendToggles() + '</div><p class="map-hint">Bản đồ rộng: vuốt ngang để xem hết.</p><div class="map-layout"><div class="scroll-x">' +
      mapSvg(sys, opts) + '</div><aside class="map-side" aria-live="polite">' + HINT + "</aside></div></div>";
    var root = host.querySelector(".sysmap"), aside = root.querySelector(".map-side"), hidden = {}, cur = null;
    /* the map holds focusable buttons, so it is a group, not an image */
    root.querySelector("svg.diagram").setAttribute("role", "group");
    function visible(i) { return !hidden[sys.edges[i].kind]; }
    function showFocus() {
      var f = opts.focus || [], eidx = [];
      if (f.length > 1) sys.edges.forEach(function (e, i) { if (f.indexOf(e.from) >= 0 && f.indexOf(e.to) >= 0 && visible(i)) eidx.push(i); });
      mapHighlight(root, f.length > 1 ? f : [], eidx);
    }
    function clear() {
      cur = null;
      root.querySelectorAll(".node.sel").forEach(function (g) { g.classList.remove("sel"); });
      aside.innerHTML = HINT;
      showFocus();
    }
    function select(id) {
      var n = null;
      sys.nodes.forEach(function (x) { if (x.id === id) n = x; });
      if (!n) return;
      cur = id;
      var eidx = connectedEdges(sys, id).filter(visible);
      var ids = [id];
      eidx.forEach(function (i) { ids.push(sys.edges[i].from, sys.edges[i].to); });
      mapHighlight(root, ids, eidx);
      root.querySelectorAll(".node").forEach(function (g) { g.classList.toggle("sel", g.getAttribute("data-id") === id); });
      var conns = eidx.map(function (i) {
        var e = sys.edges[i], other = e.from === id ? e.to : e.from, on = null;
        sys.nodes.forEach(function (x) { if (x.id === other) on = x; });
        return '<div class="conn"><i style="width:14px;border-top:2.5px solid var(--k-' + e.kind + ');display:inline-block;transform:translateY(-3px)"></i><span>' + (e.from === id ? "→ " : "← ") + "<b>" + esc(on ? on.label : other) + "</b>: " + esc(e.label) + "</span></div>";
      }).join("");
      aside.innerHTML = '<div class="eyebrow">' + esc(n.tierLabel || "") + "</div><h3>" + esc(n.label) + "</h3><p>" + esc(n.purpose || "") + "</p>" +
        (n.stack ? "<dl><dt>Công nghệ</dt><dd>" + esc(n.stack) + "</dd></dl>" : "") +
        (conns ? '<dl><dt>Kết nối</dt><dd class="conns">' + conns + "</dd></dl>" : '<p class="muted">Không có kết nối nào đang hiện. Bật lại loại kết nối ở chú giải.</p>') +
        (n.service ? '<p style="margin-top:14px"><a class="btn small primary" href="#svc-' + n.id + '">Mở trang ' + esc(n.label) + " →</a></p>" : "");
      if (opts.onSelect) opts.onSelect(id);
    }
    function reveal() {
      /* the panel sits under the map outside full screen: bring it into view without jumping */
      if (root.classList.contains("fs-on") || document.fullscreenElement === root) return;
      var r = aside.getBoundingClientRect();
      if (r.bottom > window.innerHeight || r.top < 0) aside.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    /* a second click on the selected box turns it off again */
    function toggle(id) { if (id === cur) clear(); else { select(id); reveal(); } }
    root.addEventListener("click", function (e) {
      var g = e.target.closest(".node");
      if (g) { toggle(g.getAttribute("data-id")); return; }
      var t = e.target.closest("[data-kind]");
      if (t) {
        var k = t.getAttribute("data-kind");
        hidden[k] = !hidden[k];
        t.classList.toggle("off", !!hidden[k]);
        t.setAttribute("aria-pressed", hidden[k] ? "false" : "true");
        root.querySelectorAll(".edge.k-" + k).forEach(function (x) { x.style.display = hidden[k] ? "none" : ""; });
        if (cur) select(cur); else showFocus();
        return;
      }
      if (cur && e.target.closest("svg.diagram")) clear();
    });
    root.addEventListener("keydown", function (e) {
      var g = e.target.closest && e.target.closest(".node");
      if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(g.getAttribute("data-id")); }
      else if (e.key === "Escape" && cur && !root.classList.contains("fs-on")) clear();
    });
    if (opts.focus && opts.focus.length === 1) select(opts.focus[0]);
    else showFocus();
    return { select: select, clear: clear };
  }

  /* guided tour over the system map */
  function tour(host, b, sys) {
    var steps = b.steps;
    host.innerHTML = '<div class="blk-frame sysmap"><div class="blk-head"><div><span class="tag">Đi theo luồng</span><span class="ttl">' + esc(b.title || "") + '</span></div><div class="tour-steps">' +
      steps.map(function (s, i) { return '<button type="button" data-go="' + i + '" aria-label="Bước ' + (i + 1) + '">' + (i + 1) + "</button>"; }).join("") + '</div></div><div class="scroll-x">' +
      mapSvg(sys, { label: (b.title || "Luồng") + ": " + steps.map(function (s, i) { return (i + 1) + ". " + textOf(s.label); }).join("; ") }) +
      '</div><div class="tour-caption"><div class="cap">Bấm "Bắt đầu" để đi qua từng chặng của luồng trên bản đồ.</div><div class="det"></div><div class="cl"></div><div class="row"><button class="btn small" data-act="prev" type="button">← Trước</button><button class="btn small primary" data-act="next" type="button">Bắt đầu</button></div></div></div>';
    var root = host.querySelector(".sysmap"), cur = -1, temp = root.querySelector(".temp"), bub = root.querySelector(".bubble-layer");
    var nodes = {};
    sys.nodes.forEach(function (n) { nodes[n.id] = n; });
    function go(i) {
      cur = i;
      temp.innerHTML = ""; bub.innerHTML = "";
      root.querySelectorAll(".tour-steps button").forEach(function (x, k) { x.classList.toggle("on", k === i); x.classList.toggle("past", k < i); });
      var cap = root.querySelector(".cap"), det = root.querySelector(".det"), cl = root.querySelector(".cl"), nx = root.querySelector('[data-act="next"]');
      if (i < 0) { mapHighlight(root, [], []); cap.textContent = 'Bấm "Bắt đầu" để đi qua từng chặng của luồng trên bản đồ.'; det.innerHTML = ""; cl.innerHTML = ""; nx.textContent = "Bắt đầu"; return; }
      var s = steps[i], eidx = [];
      sys.edges.forEach(function (e, k) { if (e.from === s.from && e.to === s.to) eidx.push(k); });
      /* only fall back to the reverse edge when the step's own direction is not drawn */
      if (!eidx.length) sys.edges.forEach(function (e, k) { if (e.from === s.to && e.to === s.from) eidx.push(k); });
      var seen = [];
      for (var k = 0; k < i; k++) { seen.push(steps[k].from, steps[k].to); }
      mapHighlight(root, seen.concat([s.from, s.to]), eidx);
      root.querySelectorAll(".node").forEach(function (g) { var id = g.getAttribute("data-id"); g.classList.toggle("sel", id === s.to); });
      var a = nodes[s.from], c = nodes[s.to];
      if (!eidx.length && a && c && a !== c) {
        temp.innerHTML = '<path d="M' + a.x + " " + a.y + " L" + c.x + " " + c.y + '"/>';
      }
      if (a && c) {
        var t = (i + 1) + ". " + textOf(s.label), w = Math.min(360, tw(t, 11.5) + 20), x = (a.x + c.x) / 2 - w / 2, y = (a.y + c.y) / 2 - 30;
        x = Math.max(6, Math.min((sys.width || 1400) - w - 6, x));
        bub.innerHTML = '<g class="bubble"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="24" rx="12"/><text x="' + (x + w / 2) + '" y="' + (y + 16) + '" text-anchor="middle">' + esc(fit(t, w - 16, 11.5)) + "</text></g>";
      }
      cap.innerHTML = (i + 1) + "/" + steps.length + " · " + s.label;
      det.innerHTML = s.detail || "";
      cl.innerHTML = s.cite ? '<span class="muted" style="font-size:13px">Code: </span>' + s.cite : "";
      nx.textContent = i >= steps.length - 1 ? "Làm lại" : "Tiếp →";
    }
    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-go]");
      if (t) { go(+t.getAttribute("data-go")); return; }
      var a = e.target.closest("[data-act]");
      if (!a) return;
      if (a.getAttribute("data-act") === "next") go(cur >= steps.length - 1 ? -1 : cur + 1);
      else go(Math.max(-1, cur - 1));
    });
  }

  /* ------------------------------------------------------------------ calendar + facts */
  var MONTHS = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];
  function calendar(host, b) {
    var h = '<div class="cal blk-body" role="table" aria-label="' + esc(b.title || "Lịch") + '"><div class="cal-row cal-head" role="row"><div class="cal-name"></div>' +
      MONTHS.map(function (m) { return '<div class="cal-m" role="columnheader">' + m + "</div>"; }).join("") + "</div>";
    b.rows.forEach(function (r) {
      var lab = r.name + ": tháng " + r.months.join(", ") + (r.note ? " (" + r.note + ")" : "");
      h += '<div class="cal-row' + (r.hot ? " hot" : "") + '" role="row" aria-label="' + esc(lab) + '"><div class="cal-name"><b>' + esc(r.name) + "</b>" + (r.note ? "<span>" + esc(r.note) + "</span>" : "") + "</div>";
      for (var m = 1; m <= 12; m++) {
        var on = r.months.indexOf(m) >= 0, L = on && r.months.indexOf(m === 1 ? 12 : m - 1) < 0, R = on && r.months.indexOf(m === 12 ? 1 : m + 1) < 0;
        h += '<div class="cal-c' + (on ? " on" : "") + (L ? " l" : "") + (R ? " r" : "") + '"></div>';
      }
      h += "</div>";
    });
    host.innerHTML = frame(b.title, "Lịch", h + "</div>");
  }

  function facts(host, b) {
    var h = '<div class="facts blk-body">' + b.items.map(function (x) {
      return '<div class="fact' + (x.tone ? " " + x.tone : "") + '"><b>' + esc(x.v) + "</b><span>" + x.t + "</span></div>";
    }).join("") + "</div>";
    host.innerHTML = b.title ? frame(b.title, "Con số", h) : h;
  }

  window.Diagrams = { calendar: calendar, facts: facts, seq: seq, states: states, tree: tree, layers: layers, systemMap: systemMap, tour: tour, esc: esc, KIND_LABEL: KIND_LABEL };
})();
