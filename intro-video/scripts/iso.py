"""Isometric story stage from the Academy app (src/scene.js), as static, seekable SVG for HyperFrames.

Geometry, labels and per-step state come from assets/ui/iso.json (scripts/capture-iso.mjs reads the
live app). The app animates flows with CSS and SMIL; here every moving part is an element with an id
that the scene's GSAP timeline drives, so any frame can be seeked."""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
ISO = json.loads((ROOT / "assets/ui/iso.json").read_text())
KINDS = ["money", "goods", "doc", "data", "request", "event", "risk"]
TAGS = {"Vấn đề": "t-problem", "Khái niệm": "t-concept", "Cách làm": "t-how", "Tình huống": "t-case", "Rủi ro": "t-risk", "Tổng kết": "t-recap"}


def css(scope):
    s = scope + " .stage-svg"
    return f"""
{scope} {{ --st-bg:#f1efeb; --st-grid:rgba(28,25,23,.07); --st-top:#ffffff; --st-left:#d9d5cf; --st-right:#c9c4bc; --st-edge:#a8a29e; --st-ink:#292524;
  --f-money:#15803d; --f-goods:#c2620a; --f-doc:#2f6fd0; --f-data:#008282; --f-request:#78716c; --f-event:#7a55c7; --f-risk:#c0262d; --bad-bg:#fdecec; }}
{s} {{ display:block; overflow:visible; }}
{s} .grid {{ fill:none; stroke:var(--st-grid); stroke-width:1; }}
{s} .shadow {{ fill:rgba(0,0,0,.1); }}
{s} .f-top {{ fill:var(--st-top); stroke:var(--st-edge); stroke-width:1.2; stroke-linejoin:round; }}
{s} .f-left {{ fill:var(--st-left); stroke:var(--st-edge); stroke-width:1.2; stroke-linejoin:round; }}
{s} .f-right {{ fill:var(--st-right); stroke:var(--st-edge); stroke-width:1.2; stroke-linejoin:round; }}
{s} .ring {{ fill:none; stroke:transparent; stroke-width:10; }}
{s} .icon {{ color:var(--st-ink); }}
{s} .icon path {{ fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; }}
{s} .icon .ibg {{ fill:var(--surface); stroke:var(--st-edge); stroke-width:1; }}
{s} .actor.active .f-top {{ fill:var(--brand-soft); stroke:var(--brand); }}
{s} .actor.focus .f-top {{ fill:var(--brand-tint); stroke:var(--brand); stroke-width:2; }}
{s} .actor.focus .ring {{ stroke:rgba(0,130,130,.22); }}
{s} .actor.focus .icon .ibg {{ stroke:var(--brand); }}
{s} .actor.alert .f-top {{ fill:var(--bad-bg); stroke:var(--bad); stroke-width:2; }}
{s} .actor.alert .ring {{ stroke:rgba(192,38,45,.28); }}
{s} .aname rect {{ fill:var(--surface); stroke:var(--st-edge); stroke-width:1; }}
{s} .aname .nl {{ font-family:"InterV"; font-size:12.5px; font-weight:700; fill:var(--st-ink); }}
{s} .aname .ns {{ font-family:"InterV"; font-size:10.5px; fill:var(--muted); }}
{s} .ghost {{ fill:none; stroke-width:1.4; stroke-dasharray:3 5; opacity:.45; }}
{s} .flow {{ fill:none; stroke-width:2.4; stroke-dasharray:7 6; }}
{s} .pk {{ stroke:var(--st-bg); stroke-width:1.5; }}
{s} .fl-label rect {{ fill:var(--surface); stroke-width:1.4; }}
{s} .fl-label text {{ font-family:"InterV"; font-size:11.5px; font-weight:600; stroke:none; }}
{s} .mk {{ stroke:none; }}
""" + "".join(f"{s} .k-{k} {{ stroke:var(--f-{k}); fill:var(--f-{k}); color:var(--f-{k}); }}\n{s} .mk-{k} {{ fill:var(--f-{k}); }}\n" for k in KINDS) + f"""
{s} path.flow, {s} path.ghost {{ fill:none; }}
{s} .fl-label rect {{ fill:var(--surface); }}
{scope} .metric {{ display:grid; align-content:start; padding:10px 18px 12px; border-radius:14px; border:1.5px solid var(--rule-strong); background:var(--surface-2); }}
{scope} .metric .ml {{ font-size:16px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); white-space:nowrap; }}
{scope} .metric .mv {{ font-family:"JBM"; font-size:32px; font-weight:600; color:var(--fg); font-variant-numeric:tabular-nums; line-height:1.3; white-space:nowrap; }}
{scope} .metric .mu {{ font-size:16px; color:var(--muted); white-space:nowrap; }}
{scope} .ptag {{ font-size:17px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; padding:3px 14px; border-radius:999px; border:1.5px solid; }}
{scope} .ptag.t-problem, {scope} .ptag.t-risk {{ color:var(--bad); border-color:var(--bad); }}
{scope} .ptag.t-concept {{ color:#0056ba; border-color:#0056ba; }}
{scope} .ptag.t-how, {scope} .ptag.t-recap {{ color:var(--brand-ink); border-color:var(--brand); }}
{scope} .ptag.t-case {{ color:#a35a00; border-color:#a35a00; }}
"""


def _rect(h):
    m = re.search(r'<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"', h)
    x, y, w, hh = map(float, m.groups())
    return x + w / 2, y + hh / 2


def _ext(d, by=14):
    """The flow path run a little past its end, so the mask also uncovers the arrowhead (butt caps, no stray dot)."""
    sx, sy, cx, cy, ex, ey = map(float, re.findall(r"[-\d.]+", d))
    tx, ty = ex - cx, ey - cy
    n = (tx * tx + ty * ty) ** 0.5 or 1
    return f"{d} L{ex + tx / n * by:.2f} {ey + ty / n * by:.2f}"


def _ov(a, b, m):
    w = min(a[0] + a[2] + m, b[0] + b[2] + m) - max(a[0] - m, b[0] - m)
    h = min(a[1] + a[3] + m, b[1] + b[3] + m) - max(a[1] - m, b[1] - m)
    return w * h if w > 0 and h > 0 else 0


def place_labels(key, i, name_scale, ls):
    """The app's label placement (scene.js render), redone for labels and names drawn larger in the video."""
    sc, st = ISO[key], ISO[key]["steps"][i]
    vx, vy, vw, vh = map(float, sc["viewBox"].split())
    on = {a["id"] for a in st["actors"] if "on" in a["cls"]}
    obst = []
    for a in sc["actors"]:
        if a["id"] in on:
            obst.append((a["ax"] - 50, a["ay"] - 68, 100, 114))
    for n in sc["names"]:
        if n["id"] in on:
            m = re.search(r'<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"', n["html"])
            x, y, w, h = map(float, m.groups())
            cx, cy = x + w / 2, y + h / 2
            obst.append((cx - w * name_scale / 2, cy - h * name_scale / 2, w * name_scale, h * name_scale))
    out = []
    for f, l in zip([f for f in st["flows"]], st["labels"]):
        sx, sy, cx, cy, ex, ey = map(float, re.findall(r"[-\d.]+", f["d"]))
        dx, dy = ex - sx, ey - sy
        ln = (dx * dx + dy * dy) ** 0.5 or 1
        nx, ny = -dy / ln, dx / ln
        w, h = l["w"] * ls, l["h"] * ls
        best, bc = None, 1e18
        for ti, tt in enumerate([0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]):
            qx = (1 - tt) ** 2 * sx + 2 * (1 - tt) * tt * cx + tt * tt * ex
            qy = (1 - tt) ** 2 * sy + 2 * (1 - tt) * tt * cy + tt * tt * ey
            for oi, o in enumerate([0, 18, -18, 34, -34, 52, -52, 70, -70]):
                o *= ls
                bx = [qx + nx * o - w / 2, qy + ny * o - h / 2, w, h]
                bx[0] = max(vx + 4, min(vx + vw - w - 4, bx[0]))
                bx[1] = max(vy + 4, min(vy + vh - h - 4, bx[1]))
                cost = ti * 2 + oi * 3 + sum(_ov(bx, r, 6) * 10 for r in obst)
                if cost < bc:
                    bc, best = cost, bx
        obst.append(tuple(best))
        out.append(dict(l, cx=best[0] + w / 2, cy=best[1] + h / 2))
    return out


def svg(key, P, steps, name_scale=1.2, label_scale=1.25):
    """The stage for scene `key` with the flows, labels and ghosts of the chosen step indexes."""
    sc = ISO[key]
    vx, vy, vw, vh = map(float, sc["viewBox"].split())
    out = [f'<svg id="{P}svg" class="stage-svg" viewBox="{sc["viewBox"]}" xmlns="http://www.w3.org/2000/svg"><defs>']
    for k in KINDS:
        out.append(f'<marker id="{P}m-{k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="mk mk-{k}"/></marker>')
    for i in steps:
        for k, f in enumerate(sc["steps"][i]["flows"]):
            out.append(f'<mask id="{P}mk{i}-{k}" maskUnits="userSpaceOnUse" x="{vx - 200}" y="{vy - 200}" width="{vw + 400}" height="{vh + 400}">'
                       f'<path id="{P}mp{i}-{k}" d="{_ext(f["d"])}" pathLength="1" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="butt" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask>')
    out.append(f'<clipPath id="{P}clip"><rect x="{vx}" y="{vy}" width="{vw}" height="{vh}"/></clipPath></defs>')
    out.append(f'<g clip-path="url(#{P}clip)"><path id="{P}grid" class="grid" d="{sc["grid"]}"/></g>')
    for i in steps:
        out.append(f'<g id="{P}g{i}" class="ghosts" style="opacity:0;visibility:hidden">' + "".join(
            f'<path class="ghost k-{g["kind"]}" d="{g["d"]}"/>' for g in sc["steps"][i]["ghosts"]) + "</g>")
    for i in steps:
        for k, f in enumerate(sc["steps"][i]["flows"]):
            r = 5.5 if f["kind"] == "money" else 4.5
            out.append(f'<g id="{P}f{i}-{k}" class="fl" style="opacity:0;visibility:hidden">'
                       f'<path id="{P}fp{i}-{k}" class="flow k-{f["kind"]}" d="{f["d"]}" marker-end="url(#{P}m-{f["kind"]})" mask="url(#{P}mk{i}-{k})"/>'
                       + "".join(f'<circle id="{P}f{i}-{k}-p{j}" class="pk k-{f["kind"]}" r="{r}" cx="-9999" cy="-9999"/>' for j in range(3)) + "</g>")
    out.append('<g class="actors">')
    for a in sc["actors"]:
        out.append(f'<g id="{P}a-{a["id"]}" class="actor" data-ax="{a["ax"]}" data-ay="{a["ay"]}" style="opacity:0;visibility:hidden">{a["html"]}</g>')
    out.append('</g><g class="names">')
    for n in sc["names"]:
        cx, cy = _rect(n["html"])
        out.append(f'<g transform="translate({cx:.1f} {cy:.1f}) scale({name_scale}) translate({-cx:.1f} {-cy:.1f})"><g id="{P}n-{n["id"]}" class="aname" style="opacity:0;visibility:hidden">{n["html"]}</g></g>')
    out.append('</g><g class="labels">')
    for i in steps:
        for j, l in enumerate(place_labels(key, i, name_scale, label_scale)):
            cx, cy = l["cx"], l["cy"]
            l["x"], l["y"] = cx - l["w"] / 2, cy - l["h"] / 2
            out.append(f'<g transform="translate({cx:.1f} {cy:.1f}) scale({label_scale}) translate({-cx:.1f} {-cy:.1f})">'
                       f'<g id="{P}l{i}-{j}" class="fl-label k-{l["kind"]}" data-cx="{cx:.1f}" data-cy="{cy:.1f}" style="opacity:0;visibility:hidden">'
                       f'<rect x="{l["x"]}" y="{l["y"]}" width="{l["w"]}" height="{l["h"]}" rx="12"/>'
                       f'<text x="{cx:.1f}" y="{l["y"] + 16.2:.1f}" text-anchor="middle">{html.escape(l["text"])}</text></g></g>')
    out.append("</g></svg>")
    return "".join(out)


def _pre(key, first):
    sc = ISO[key]
    return sc["steps"][first - 1]["metrics"] if first > 0 else {m["id"]: "–" for m in sc["metrics"]}


def metrics(key, P, steps):
    sc, pre = ISO[key], _pre(key, steps[0])
    return "".join(f'<div class="metric" id="{P}m-{m["id"]}"><span class="ml">{html.escape(m["label"])}</span>'
                   f'<span class="mv" id="{P}mv-{m["id"]}">{html.escape(pre[m["id"]])}</span>'
                   + (f'<span class="mu">{html.escape(m["unit"])}</span>' if m["unit"] else "") + "</div>" for m in sc["metrics"])


def titles(key, P, steps, full=True):
    sc, n = ISO[key], len(ISO[key]["steps"])
    out = []
    for i in steps:
        s = sc["steps"][i]
        out.append(f'<div id="{P}t{i}" class="ptitle-block" style="opacity:0;visibility:hidden"><div class="ph"><span class="pstep">Bước {i + 1} / {n}</span>'
                   f'<span class="ptag {TAGS.get(s["tag"], "")}">{html.escape(s["tag"])}</span></div>'
                   f'<div class="pt disp">{html.escape(s["title"] if full else s["short"])}</div></div>')
    return "".join(out)


def timeline(key, P):
    return "".join(f'<div class="tl" id="{P}tl{n}"><span class="tn">{n + 1}</span><span class="ts">{html.escape(s["short"])}</span></div>'
                   for n, s in enumerate(ISO[key]["steps"]))


def data(key, steps):
    """What the timeline needs: per chosen step, who is on stage, actor classes, flow and label counts, metrics."""
    sc = ISO[key]
    return json.dumps({
        "pre": _pre(key, steps[0]),
        "n": len(sc["steps"]),
        "steps": [{
            "i": i,
            "on": [a["id"] for a in sc["steps"][i]["actors"] if "on" in a["cls"]],
            "cls": {a["id"]: [c for c in a["cls"] if c in ("focus", "active", "alert")] for a in sc["steps"][i]["actors"]},
            "flows": len(sc["steps"][i]["flows"]),
            "labels": len(sc["steps"][i]["labels"]),
            "metrics": sc["steps"][i]["metrics"],
        } for i in steps],
    }, ensure_ascii=False)


JS = r"""
function isoBuild(tl, P, D, T, END, opt) {
  opt = opt || {};
  var TRIP = 1.6, on = {}, packets = [], changes = [], cur = Object.assign({}, D.pre);
  var $ = function (id) { return document.getElementById(P + id); };
  D.steps.forEach(function (s, n) {
    var t = T[n], tNext = n + 1 < T.length ? T[n + 1] : END, last = n + 1 === T.length, k = 0;
    s.on.forEach(function (id) {
      if (on[id]) return;
      on[id] = 1;
      var g = $("a-" + id), ax = g.getAttribute("data-ax"), ay = g.getAttribute("data-ay"), at = t + 0.08 * k++;
      tl.fromTo(g, { autoAlpha: 0, y: -18, scale: 0.82, svgOrigin: ax + " " + ay }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.6)" }, at);
      tl.fromTo($("n-" + id), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "power2.out" }, at + 0.2);
    });
    Object.keys(s.cls).forEach(function (id) { tl.set($("a-" + id), { attr: { class: "actor " + s.cls[id].join(" ") } }, t); });
    if (n > 0) tl.set($("g" + D.steps[n - 1].i), { autoAlpha: 0 }, t);
    tl.set($("g" + s.i), { autoAlpha: 1 }, t);
    for (var f = 0; f < s.flows; f++) {
      var st = t + 0.15 + f * 0.3, g2 = $("f" + s.i + "-" + f), path = $("fp" + s.i + "-" + f), dur = tNext - st;
      tl.fromTo(g2, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12 }, st);
      tl.fromTo($("mp" + s.i + "-" + f), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: "power2.out" }, st);
      tl.fromTo(path, { strokeDashoffset: 0 }, { strokeDashoffset: -26 * dur / 1.2, duration: dur, ease: "none" }, st);
      if (!last) tl.to(g2, { autoAlpha: 0, duration: 0.25, ease: "power1.in" }, tNext - 0.05);
      packets.push({ path: path, len: path.getTotalLength(), c: [0, 1, 2].map(function (j) { return $("f" + s.i + "-" + f + "-p" + j); }), a: st + 0.45, b: last ? END + 1 : tNext + 0.2 });
    }
    for (var l = 0; l < s.labels; l++) {
      var lb = $("l" + s.i + "-" + l);
      tl.fromTo(lb, { autoAlpha: 0, scale: 0.7, svgOrigin: lb.getAttribute("data-cx") + " " + lb.getAttribute("data-cy") }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "back.out(1.8)" }, t + 0.45 + l * 0.3);
      if (!last) tl.to(lb, { autoAlpha: 0, duration: 0.2 }, tNext - 0.05);
    }
    var tb = $("t" + s.i);
    if (tb) {
      tl.fromTo(tb, { autoAlpha: 0, clipPath: "inset(0 100% 0 0)" }, { autoAlpha: 1, clipPath: "inset(0 0% 0 0)", duration: 0.4, ease: "power3.out" }, t);
      if (!last) tl.to(tb, { autoAlpha: 0, duration: 0.12 }, tNext - 0.02);
    }
    for (var q = 0; q < D.n; q++) {
      var el = $("tl" + q);
      if (el) tl.set(el, { attr: { class: "tl" + (q === s.i ? " on" : q < s.i ? " past" : "") } }, t);
    }
    Object.keys(s.metrics).forEach(function (id) {
      var v = s.metrics[id];
      if (v === cur[id]) return;
      changes.push({ id: id, t: t + 0.45, from: cur[id], to: v });
      tl.fromTo($("m-" + id), { backgroundColor: "#eef6f5", borderColor: "#008282" }, { backgroundColor: "#fafaf9", borderColor: "#d6d3d1", duration: 1.1, ease: "power1.in", immediateRender: false }, t + 0.45);
      cur[id] = v;
    });
  });
  var num = function (v) {
    var m = /^(\D*?)(\d[\d.]*)(?:,(\d+))?(\D*)$/.exec(v || "");
    return m ? { p: m[1], n: +(m[2].replace(/\./g, "") + "." + (m[3] || "0")), d: (m[3] || "").length, s: m[4] } : null;
  };
  var fmt = function (p, n, d, s) {
    var f = n.toFixed(d).split("."), i = f[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return p + i + (d ? "," + f[1] : "") + s;
  };
  var mids = Object.keys(D.pre);
  var draw = function (t) {
    mids.forEach(function (id) {
      var txt = D.pre[id];
      changes.forEach(function (c) {
        if (c.id !== id || t < c.t) return;
        var a = num(c.from), b = num(c.to), u = Math.min(1, (t - c.t) / 0.6);
        txt = a && b && a.p === b.p && (a.s === b.s || !a.n || !b.n) && u < 1 ? fmt(b.p, a.n + (b.n - a.n) * (1 - Math.pow(1 - u, 3)), Math.max(a.d, b.d), b.s || a.s) : c.to;
      });
      var el = $("mv-" + id);
      if (el && el.textContent !== txt) el.textContent = txt;
    });
    packets.forEach(function (pk) {
      pk.c.forEach(function (c, j) {
        var lt = t - pk.a - j * TRIP / 3;
        if (t < pk.a || t > pk.b || lt < 0) { c.setAttribute("opacity", 0); return; }
        var pt = pk.path.getPointAtLength(((lt % TRIP) / TRIP) * pk.len);
        c.setAttribute("cx", pt.x.toFixed(2)); c.setAttribute("cy", pt.y.toFixed(2)); c.setAttribute("opacity", 1);
      });
    });
  };
  var clock = { t: 0 };
  tl.fromTo(clock, { t: 0 }, { t: END, duration: END, ease: "none", onUpdate: function () { draw(clock.t); } }, 0);
  draw(0);
}
"""
