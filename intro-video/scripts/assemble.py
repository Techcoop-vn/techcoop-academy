"""Assemble compositions/*.html from scripts/scenes/*.html, inlining the real UI captured by capture.mjs."""
import html, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import iso
ROOT = pathlib.Path(__file__).resolve().parent.parent
cap = json.loads((ROOT / "assets/ui/capture.json").read_text())
# First 150 lines of techcoop-architecture/system-map.md, snapshotted for the opening text wall.
wall = (ROOT / "assets/ui/system-map-head.md").read_text().splitlines()[:150]
BASE = """
@font-face { font-family: "BVP"; src: url("assets/fonts/BeVietnamPro-SemiBold.ttf"); font-weight: 600; }
@font-face { font-family: "BVP"; src: url("assets/fonts/BeVietnamPro-Bold.ttf"); font-weight: 700; }
@font-face { font-family: "BVP"; src: url("assets/fonts/BeVietnamPro-ExtraBold.ttf"); font-weight: 800; }
@font-face { font-family: "InterV"; src: url("assets/fonts/Inter-Var.ttf"); font-weight: 100 900; }
@font-face { font-family: "JBM"; src: url("assets/fonts/JetBrainsMono-Var.ttf"); font-weight: 100 800; }
#root { position: absolute; inset: 0; overflow: hidden; background: #f5f5f4; color: #1c1917; font-family: "InterV", sans-serif;
  --bg:#f5f5f4; --surface:#ffffff; --surface-2:#fafaf9; --sunk:#efeeec; --fg:#1c1917; --body:#3d3935; --muted:#6f6a65;
  --rule:#e7e5e4; --rule-strong:#d6d3d1; --brand:#008282; --brand-ink:#006b6b; --brand-tint:#dbeae9; --brand-soft:#eef6f5;
  --on-brand:#ffffff; --ok:#1d7a35; --ok-bg:#e6f4e8; --bad:#c0262d;
  --k-grpc:#008282; --k-http:#2f6fd0; --k-event:#7a55c7; --k-db:#b8650a; --k-rpc:#8a6f3a; --k-ext:#78716c; --k-use:#a8a29e; }
#root .cursor { position: absolute; left: 0; top: 0; width: 56px; height: 56px; z-index: 50; }
#root .disp { font-family: "BVP", sans-serif; font-weight: 700; letter-spacing: -0.02em; line-height: 1.08; }
#root .eyebrow { font-family: "InterV"; font-weight: 700; font-size: 22px; letter-spacing: .14em; text-transform: uppercase; color: var(--brand-ink); }
"""
CURSOR = '<svg id="{id}" class="cursor" viewBox="0 0 24 24"><path d="M4 2 L4 20 L9 15.5 L12.5 22.5 L15.5 21 L12 14 L19 14 Z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>'
def map_css(scope):
    return f"""
{scope} .band rect {{ fill: var(--surface-2); stroke: none; }}
{scope} .band text {{ font-size: 11px; font-weight: 700; letter-spacing: .12em; fill: var(--muted); text-transform: uppercase; font-family: "InterV"; }}
{scope} .edge path {{ fill: none; stroke-width: 1.4; opacity: .38; }}
{scope} .edge .lbl {{ display: none; }}
{scope} .edge.hl path {{ opacity: 1; stroke-width: 2.6; }}
{scope} .edge.hl .lbl {{ display: block; }}
{scope} .edge.dim path {{ opacity: .08; }}
{scope} .edge .lbl rect {{ fill: var(--surface); stroke: currentColor; stroke-width: 1; }}
{scope} .edge .lbl text {{ font-size: 12px; font-weight: 600; fill: currentColor; font-family: "InterV"; }}
{scope} .k-grpc {{ color: var(--k-grpc); stroke: var(--k-grpc); }}
{scope} .k-http {{ color: var(--k-http); stroke: var(--k-http); }}
{scope} .k-event {{ color: var(--k-event); stroke: var(--k-event); }}
{scope} .k-db {{ color: var(--k-db); stroke: var(--k-db); }}
{scope} .k-rpc {{ color: var(--k-rpc); stroke: var(--k-rpc); }}
{scope} .k-ext {{ color: var(--k-ext); stroke: var(--k-ext); }}
{scope} .k-use {{ color: var(--k-use); stroke: var(--k-use); }}
{scope} .edge.k-use path {{ stroke-dasharray: 2 3; }}
{scope} .edge.k-event path, {scope} .edge.k-db path {{ stroke-dasharray: 6 4; }}
{scope} .node rect {{ fill: var(--surface); stroke: var(--rule-strong); stroke-width: 1.2; }}
{scope} .node.t-user rect {{ fill: var(--sunk); stroke-dasharray: 3 3; }}
{scope} .node.t-core rect {{ fill: var(--brand-soft); stroke: var(--brand); stroke-width: 1.6; }}
{scope} .node.t-ext rect {{ fill: var(--surface-2); }}
{scope} .node text {{ font-family: "InterV"; fill: var(--fg); }}
{scope} .node text.l {{ font-size: 12px; font-weight: 600; }}
{scope} .node text.s {{ font-size: 10px; fill: var(--muted); }}
{scope} .node.hl rect {{ stroke: var(--brand); stroke-width: 2.4; fill: var(--brand-tint); }}
{scope} .node.sel rect {{ fill: var(--brand); stroke: var(--brand); }}
{scope} .node.sel text {{ fill: var(--on-brand); }}
{scope} .node.dim {{ opacity: .3; }}
"""
def map_svg(prefix):
    s = cap["mapSvg"]
    s = s.replace('id="m-', f'id="{prefix}m-').replace("url(#m-", f"url(#{prefix}m-")
    s = re.sub(r' style="[^"]*"', "", s, count=1)
    s = s.replace('<svg class="diagram "', f'<svg id="{prefix}svg" class="diagram"', 1)
    s = re.sub(r"<title>.*?</title>", "", s)
    s = re.sub(r' tabindex="0"| role="button"| aria-label="[^"]*"', "", s)
    return s
def house_svg():
    s = cap["house"]
    s = re.sub(r"<title>.*?</title>", "", s)
    s = re.sub(r' tabindex="0"| role="button"| aria-label="[^"]*"', "", s)
    return s.replace('<svg class="house"', '<svg id="s7-house" class="house"', 1)
WALL = "\n".join(html.escape(l) for l in wall)
for src in sorted((ROOT / "scripts/scenes").glob("*.html")):
    t = src.read_text()
    t = t.replace("{{BASE}}", BASE).replace("{{WALL}}", WALL).replace("{{HOUSE}}", house_svg())
    t = re.sub(r"\{\{MAPCSS:([^}]+)\}\}", lambda m: map_css(m.group(1)), t)
    t = re.sub(r"\{\{MAP:([^}]+)\}\}", lambda m: map_svg(m.group(1)), t)
    t = re.sub(r"\{\{CURSOR:([^}]+)\}\}", lambda m: CURSOR.format(id=m.group(1)), t)
    st = lambda s: [int(x) for x in s.split(",")]
    t = re.sub(r"\{\{ISOCSS:([^}]+)\}\}", lambda m: iso.css(m.group(1)), t)
    t = re.sub(r"\{\{ISOSVG:(\w+):([\w-]+):([\d,]+):([\d.]+):([\d.]+)\}\}", lambda m: iso.svg(m.group(1), m.group(2), st(m.group(3)), float(m.group(4)), float(m.group(5))), t)
    t = re.sub(r"\{\{ISOMETRICS:(\w+):([\w-]+):([\d,]+)\}\}", lambda m: iso.metrics(m.group(1), m.group(2), st(m.group(3))), t)
    t = re.sub(r"\{\{ISOTITLES:(\w+):([\w-]+):([\d,]+):(full|short)\}\}", lambda m: iso.titles(m.group(1), m.group(2), st(m.group(3)), m.group(4) == "full"), t)
    t = re.sub(r"\{\{ISOTL:(\w+):([\w-]+)\}\}", lambda m: iso.timeline(m.group(1), m.group(2)), t)
    t = re.sub(r"\{\{ISODATA:(\w+):([\d,]+)\}\}", lambda m: iso.data(m.group(1), st(m.group(2))), t)
    t = t.replace("{{ISOJS}}", iso.JS)
    (ROOT / "compositions" / src.name).write_text(t)
    print("wrote", src.name, len(t))
