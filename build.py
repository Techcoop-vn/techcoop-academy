#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build TechCoop Academy from content/ into dist/.

    python3 build.py                 build dist/ (site + standalone.html + buddy pack)
    python3 build.py --check         build, then verify every code citation against the repos
    python3 build.py --repos DIR     where the repo clones live (default: the folder above academy/)
    python3 build.py --codeowners    write .github/CODEOWNERS from content/owners.json (with --dry: only compare)
    python3 build.py --bundle        build, then write the versioned Content Bundle to dist/bundle/ (docs/frappe-contract.md)

Standard library only (Python 3.9+). See AUTHORING.md for the content format.
Lesson metadata lives in the lesson front matter only; content/plan.json holds parts, order and planning notes.
"""
import argparse
import datetime
import hashlib
import html
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parent
CONTENT = ROOT / "content"
SRC = ROOT / "src"
DIST = ROOT / "dist"

# prefix used in lessons -> (GitHub repo, default branch, local folder name)
REPOS = {
    "tc-api": ("Techcoop-vn/tc-api", "main", "tc-api"),
    "arch": ("Techcoop-vn/techcoop-architecture", "main", "techcoop-architecture"),
    "infra": ("Techcoop-vn/techcoop-infrastructure", "main", "techcoop-infrastructure"),
    "dwh": ("Techcoop-vn/datawarehouse", "main", "datawarehouse"),
    "frappe": ("Techcoop-vn/techcoop_frappe", "main", "techcoop_frappe"),
    "connect-app": ("Techcoop-vn/anchor-app-v2", "main", "anchor-app-v2"),
    "qc-app": ("Techcoop-vn/qc-app", "main", "qc-app"),
    "invoice": ("Techcoop-vn/invoice-service", "main", "invoice-service"),
    "ci-shared": ("Techcoop-vn/ci-shared", "main", "ci-shared"),
    "plugins": ("Techcoop-vn/techcoop-claude-plugins", "main", "techcoop-claude-plugins"),
    "n8n": ("Techcoop-vn/workflow-automation", "main", "workflow-automation"),
    "glossary": ("Techcoop-vn/glossary", "main", "glossary"),
}
CITE_RE = re.compile(
    r"^(?:(?P<repo>" + "|".join(re.escape(k) for k in REPOS) + r"):)?(?P<path>[^\s:]+)"
    r"(?::(?P<line>\d+(?:-\d+)?))?$"
)
LEVELS = ["start", "foundation", "theory", "practice", "advanced", "mastery"]
KINDS = ["story", "concept", "flow", "lab", "reference", "checkpoint"]
SECTION_KEYS = {
    "khoi dong": "warmup", "hieu": "learn", "lam": "do", "kiem tra": "quiz", "doc them": "more",
}
SECTION_ORDER = ["warmup", "learn", "do", "quiz", "more"]
INTRO_SECTION = "intro"  # content before the first H2 (a callout, a pass-mark table)
OWNER_STATUSES = ["maintainer", "codeowners-verified", "unassigned"]
REVIEW_DAYS = 90  # review_due = verified + 90 days, or valid_until if that comes first
# Lesson metadata that lives in front matter only; content/plan.json lessons[] must not repeat it.
PLAN_ONLY_KEYS = {"id", "part", "dossiers", "brief", "parallel_from", "lens", "role_prereq", "facts"}
CODEOWNERS = ROOT / ".github" / "CODEOWNERS"
CODEOWNERS_FALLBACK = "@anhthiencao"

errors = []
warnings = []
citations = []  # (lesson id, repo key, path, line)


def err(where, msg):
    errors.append("%s: %s" % (where, msg))


def warn(where, msg):
    warnings.append("%s: %s" % (where, msg))


def slug(text):
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = re.sub(r"[^A-Za-z0-9]+", "-", text).strip("-").lower()
    return text or "x"


def plain(text):
    """Lowercased, accent-free text for matching section names."""
    return slug(text).replace("-", " ")


# ----------------------------------------------------------------------------- front matter

def parse_scalar(v):
    v = v.strip()
    if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
        return v[1:-1]
    if v.startswith("[") and v.endswith("]"):
        inner = v[1:-1].strip()
        return [parse_scalar(x) for x in split_outside(inner, ",")] if inner else []
    if re.fullmatch(r"-?\d+", v):
        return int(v)
    if v in ("true", "false"):
        return v == "true"
    return v


def split_outside(text, sep):
    """Split on sep, ignoring separators inside quotes or backticks."""
    out, cur, quote = [], [], None
    for ch in text:
        if quote:
            cur.append(ch)
            if ch == quote:
                quote = None
        elif ch in "\"'`":
            quote = ch
            cur.append(ch)
        elif ch == sep:
            out.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
    out.append("".join(cur).strip())
    return out


def parse_front_matter(text, where):
    if not text.startswith("---\n"):
        err(where, "missing front matter")
        return {}, text
    end = text.find("\n---\n", 4)
    if end < 0:
        err(where, "front matter is not closed")
        return {}, text
    meta, key = {}, None
    for raw in text[4:end].split("\n"):
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        m = re.match(r"^\s+-\s+(.*)$", raw)
        if m and key:
            if not isinstance(meta.get(key), list):
                meta[key] = []
            meta[key].append(parse_scalar(m.group(1)))
            continue
        m = re.match(r"^([A-Za-z_][\w-]*):\s*(.*)$", raw)
        if not m:
            err(where, "cannot read front matter line: %r" % raw)
            continue
        key = m.group(1)
        meta[key] = parse_scalar(m.group(2)) if m.group(2).strip() else []
    return meta, text[end + 5:]


# ----------------------------------------------------------------------------- inline markdown

class Ctx(object):
    def __init__(self, lesson_id):
        self.id = lesson_id
        self.blocks = []
        self.toc = []
        self.links = []
        self.slugs = {}
        self.section = INTRO_SECTION
        self.block_sections = []  # section key of each block, same index as blocks
        self.cites = []  # (repo, path, line, url) in order of appearance

    def add_block(self, block):
        self.blocks.append(block)
        self.block_sections.append(self.section)
        return len(self.blocks) - 1


def cite_info(code):
    """{repo, path, line, url} for `repo:path[:line]` or an unprefixed tc-api path; None if it is not a citation.

    Pure: records nothing. cite_html() is the recording version used while rendering a lesson.
    """
    m = CITE_RE.match(code)
    if not m:
        return None
    repo, path, line = m.group("repo"), m.group("path"), m.group("line")
    if not repo:
        if not re.match(r"^(services|integration|scripts|deploy|docs|tools|\.github|\.husky)/", path):
            return None
        repo = "tc-api"
    if any(c in path for c in "<>*{}…") or path.endswith("."):
        return None  # a pattern, not a real path
    gh, branch, _ = REPOS[repo]
    is_dir = path.endswith("/") or "." not in path.rsplit("/", 1)[-1]
    url = "https://github.com/%s/%s/%s/%s" % (gh, "tree" if is_dir else "blob", branch, path.rstrip("/"))
    if line and not is_dir:
        a, _, b = line.partition("-")
        url += "#L" + a + ("-L" + b if b else "")
    return {"repo": repo, "path": path, "line": line, "url": url}


def cite_html(code, ctx):
    """Turn `repo:path[:line]` or `services/...` into a link to the source file."""
    c = cite_info(code)
    if c is None:
        return None
    repo, path, line = c["repo"], c["path"], c["line"]
    citations.append((ctx.id, repo, path, line))
    if hasattr(ctx, "cites"):
        ctx.cites.append(c)
    gh = REPOS[repo][0]
    tag = "" if repo == "tc-api" else '<span class="cite-repo">%s</span>' % html.escape(gh.split("/")[1])
    label = html.escape(path + (":" + line if line else ""))
    return '<a class="cite" href="%s" target="_blank" rel="noopener">%s<code>%s</code></a>' % (c["url"], tag, label)


def fmt_text(s, ctx):
    s = html.escape(s, quote=False)

    def link(m):
        text, url = m.group(1), m.group(2)
        if url.startswith("#"):
            if ctx is not None:
                ctx.links.append(url[1:])
            return '<a href="%s">%s</a>' % (html.escape(url), text)
        if url.startswith("https://"):
            return '<a href="%s" target="_blank" rel="noopener">%s</a>' % (html.escape(url), text)
        err(ctx.id if ctx else "?", "link must be #route or https://: %s" % url)
        return text

    s = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<![\w*])\*([^*\n]+)\*(?![\w*])", r"<em>\1</em>", s)
    return s


def inline(text, ctx):
    out, pos = [], 0
    for m in re.finditer(r"`([^`]+)`", text):
        out.append(fmt_text(text[pos:m.start()], ctx))
        code = m.group(1)
        cited = cite_html(code, ctx) if ctx is not None else None
        out.append(cited or "<code>%s</code>" % html.escape(code, quote=False))
        pos = m.end()
    out.append(fmt_text(text[pos:], ctx))
    return "".join(out)


def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s))


# ----------------------------------------------------------------------------- custom blocks

def kv_lines(body):
    """Lines of a block, skipping blanks and # comments."""
    return [l for l in body.split("\n") if l.strip() and not l.strip().startswith("# ")]


def parse_quiz(body, ctx):
    qs, cur = [], None
    for raw in body.split("\n"):
        line = raw.strip()
        if not line:
            continue
        if line.startswith("? "):
            cur = {"q": inline(line[2:], ctx), "opts": [], "why": ""}
            qs.append(cur)
        elif cur is not None and line[:2] in ("+ ", "- "):
            cur["opts"].append({"t": inline(line[2:], ctx), "ok": line[0] == "+"})
        elif cur is not None and line.startswith("! "):
            cur["why"] = inline(line[2:], ctx)
        else:
            err(ctx.id, "quiz: cannot read line %r" % line)
    for n, q in enumerate(qs, 1):
        good = [o for o in q["opts"] if o["ok"]]
        if len(q["opts"]) < 3 or len(good) != 1:
            err(ctx.id, "quiz question %d needs >=3 options and exactly one '+'" % n)
            continue
        if not q["why"]:
            err(ctx.id, "quiz question %d has no explanation ('! ...')" % n)
        lens = [len(strip_tags(o["t"])) for o in q["opts"]]
        others = [l for l, o in zip(lens, q["opts"]) if not o["ok"]]
        right = [l for l, o in zip(lens, q["opts"]) if o["ok"]][0]
        if right > 1.6 * max(others) or right < 0.5 * min(others):
            warn(ctx.id, "quiz question %d: the right answer stands out by length (%d vs %s)" % (n, right, others))
    return {"type": "quiz", "qs": qs}


def parse_actor_list(text):
    actors = []
    for part in split_outside(text, "|"):
        if not part:
            continue
        if "=" in part:
            key, name = part.split("=", 1)
            actors.append({"id": key.strip(), "name": name.strip()})
        else:
            actors.append({"id": part, "name": part})
    return actors


def split_step_tail(text, ctx):
    """'label @ cite :: detail' -> (label, cite html, detail html)"""
    detail = ""
    if " :: " in text:
        text, detail = text.split(" :: ", 1)
    cite = ""
    if " @ " in text:
        text, cite_raw = text.rsplit(" @ ", 1)
        cite = cite_html(cite_raw.strip().strip("`"), ctx) or "<code>%s</code>" % html.escape(cite_raw.strip())
    return text.strip(), cite, inline(detail.strip(), ctx)


def parse_seq(body, ctx):
    block = {"type": "seq", "title": "", "actors": [], "steps": []}
    ids = {}
    for raw in kv_lines(body):
        line = raw.strip()
        if line.startswith("title:"):
            block["title"] = line[6:].strip()
        elif line.startswith("actors:"):
            block["actors"] = parse_actor_list(line[7:])
            for a in block["actors"]:
                ids[a["id"]] = a["id"]
                ids[a["name"]] = a["id"]
        elif line.startswith("==") and line.endswith("=="):
            block["steps"].append({"sep": line.strip("= ").strip()})
        elif line.startswith("note "):
            who, _, text = line[5:].partition(":")
            over = [ids.get(w.strip()) for w in who.split(",")]
            if None in over:
                err(ctx.id, "seq: unknown actor in %r" % line)
                continue
            block["steps"].append({"note": inline(text.strip(), ctx), "over": over})
        else:
            m = re.match(r"^(.+?)\s*(-->|->>|->)\s*(.+?):\s*(.*)$", line)
            if not m:
                err(ctx.id, "seq: cannot read line %r" % line)
                continue
            a, arrow, b = ids.get(m.group(1).strip()), m.group(2), ids.get(m.group(3).strip())
            if a is None or b is None:
                err(ctx.id, "seq: unknown actor in %r" % line)
                continue
            label, cite, detail = split_step_tail(m.group(4), ctx)
            kind = {"->": "call", "-->": "return", "->>": "event"}[arrow]
            block["steps"].append({"from": a, "to": b, "kind": kind, "label": label, "cite": cite, "detail": detail})
    if len(block["actors"]) < 2:
        err(ctx.id, "seq: needs an 'actors:' line with at least two actors")
    return block


def parse_states(body, ctx):
    block = {"type": "states", "title": "", "flow": [], "labels": {}, "notes": {}, "side": []}
    for raw in kv_lines(body):
        key, _, val = raw.strip().partition(":")
        val = val.strip()
        if key == "title":
            block["title"] = val
        elif key == "flow":
            block["flow"] = [s.strip() for s in val.split(">") if s.strip()]
        elif key in ("labels", "notes"):
            for part in split_outside(val, "|"):
                if "=" in part:
                    k, v = part.split("=", 1)
                    block[key][k.strip()] = v.strip()
        elif key == "side":
            for part in split_outside(val, "|"):
                m = re.match(r"^(.+?)\s*>\s*(.+?)(?:\s*=\s*(.*))?$", part)
                if m:
                    block["side"].append({"from": m.group(1).strip(), "to": m.group(2).strip(), "label": (m.group(3) or "").strip()})
        else:
            err(ctx.id, "states: unknown key %r" % key)
    if len(block["flow"]) < 2:
        err(ctx.id, "states: needs 'flow: a > b > c'")
    return block


def parse_tree(body, ctx):
    block = {"type": "tree", "title": "", "root": None}
    stack = []
    for raw in body.split("\n"):
        if not raw.strip():
            continue
        if raw.startswith("title:"):
            block["title"] = raw[6:].strip()
            continue
        indent = len(raw) - len(raw.lstrip(" "))
        if indent % 2:
            err(ctx.id, "tree: indent with 2 spaces per level: %r" % raw)
        depth = indent // 2
        label, _, sub = raw.strip().partition(" | ")
        node = {"label": label.strip(), "sub": sub.strip(), "kids": []}
        if depth == 0:
            if block["root"] is not None:
                err(ctx.id, "tree: only one root allowed")
            block["root"] = node
            stack = [node]
        else:
            if depth > len(stack):
                err(ctx.id, "tree: indentation jumps a level at %r" % raw)
                continue
            stack = stack[:depth]
            stack[-1]["kids"].append(node)
            stack.append(node)
    if block["root"] is None:
        err(ctx.id, "tree: empty")
    return block


def parse_layers(body, ctx):
    block = {"type": "layers", "title": "", "rows": []}
    for raw in kv_lines(body):
        if raw.startswith("title:"):
            block["title"] = raw[6:].strip()
            continue
        name, sep, boxes = raw.partition("::")
        if not sep:
            err(ctx.id, "layers: expected 'Layer :: box | box' in %r" % raw)
            continue
        row = {"name": name.strip(), "boxes": []}
        for part in split_outside(boxes, "|"):
            label, _, sub = part.partition(" ~ ")
            row["boxes"].append({"label": label.strip(), "sub": sub.strip()})
        block["rows"].append(row)
    return block


def parse_lab(body, ctx):
    block = {"type": "lab", "title": "", "env": "", "steps": []}
    cur = None
    for raw in body.split("\n"):
        line = raw.strip()
        if not line:
            continue
        if line.startswith("title:"):
            block["title"] = line[6:].strip()
        elif line.startswith("env:"):
            block["env"] = inline(line[4:].strip(), ctx)
        elif re.match(r"^\d+\.\s+", line):
            cur = {"text": inline(re.sub(r"^\d+\.\s+", "", line), ctx), "cmd": [], "expect": "", "hint": ""}
            block["steps"].append(cur)
        elif cur is not None and line.startswith("$ "):
            cur["cmd"].append(line[2:])
        elif cur is not None and line.startswith("= "):
            cur["expect"] = inline(line[2:], ctx)
        elif cur is not None and line.startswith("? "):
            cur["hint"] = inline(line[2:], ctx)
        elif cur is not None:
            cur["text"] += " " + inline(line, ctx)
        else:
            err(ctx.id, "lab: text before the first step: %r" % line)
    if not block["steps"]:
        err(ctx.id, "lab: no steps")
    return block


def parse_check(body, ctx):
    block = {"type": "check", "title": "", "items": []}
    for raw in body.split("\n"):
        line = raw.strip()
        if not line:
            continue
        if line.startswith("title:"):
            block["title"] = line[6:].strip()
            continue
        m = re.match(r"^- \[ \]\s+(.*)$", line)
        if not m:
            err(ctx.id, "check: expected '- [ ] text :: hint' in %r" % line)
            continue
        text, _, hint = m.group(1).partition(" :: ")
        block["items"].append({"t": inline(text.strip(), ctx), "hint": inline(hint.strip(), ctx)})
    return block


def parse_tour(body, ctx):
    block = {"type": "tour", "title": "", "steps": []}
    for raw in kv_lines(body):
        line = raw.strip()
        if line.startswith("title:"):
            block["title"] = line[6:].strip()
            continue
        m = re.match(r"^\d+\.\s+([\w-]+)\s*>\s*([\w-]+)\s*:\s*(.*)$", line)
        if not m:
            err(ctx.id, "tour: expected 'N. from > to : caption @ cite :: detail' in %r" % line)
            continue
        label, cite, detail = split_step_tail(m.group(3), ctx)
        block["steps"].append({"from": m.group(1), "to": m.group(2), "label": inline(label, ctx), "cite": cite, "detail": detail})
    return block


def parse_map(body, ctx):
    block = {"type": "map", "focus": [], "caption": ""}
    for raw in kv_lines(body):
        key, _, val = raw.strip().partition(":")
        if key == "focus":
            block["focus"] = [x.strip() for x in val.split(",") if x.strip()]
        elif key == "caption":
            block["caption"] = inline(val.strip(), ctx)
        else:
            err(ctx.id, "map: unknown key %r" % key)
    return block


def parse_reveal(body, ctx):
    title = "Xem đáp án"
    lines = body.split("\n")
    if lines and lines[0].startswith("title:"):
        title = lines[0][6:].strip()
        lines = lines[1:]
    return {"type": "reveal", "title": title, "html": md("\n".join(lines), ctx)}


def parse_calendar(body, ctx):
    """Row :: 10-12 ~ note ; months 1..12, ranges may wrap (12-3); several ranges with ','. '!' prefix = highlight row."""
    block = {"type": "calendar", "title": "", "rows": []}
    for raw in kv_lines(body):
        line = raw.strip()
        if line.startswith("title:"):
            block["title"] = line[6:].strip()
            continue
        hot = line.startswith("!")
        if hot:
            line = line[1:].strip()
        name, sep, rest = line.partition("::")
        if not sep:
            err(ctx.id, "calendar: expected 'Row :: 10-12 ~ note' in %r" % raw)
            continue
        spec, _, note = rest.partition("~")
        months = []
        for part in spec.split(","):
            m = re.match(r"^\s*(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s*$", part)
            if not m:
                err(ctx.id, "calendar: bad month range %r" % part)
                continue
            a = int(m.group(1)); b = int(m.group(2) or a)
            if not (1 <= a <= 12 and 1 <= b <= 12):
                err(ctx.id, "calendar: month out of 1..12 in %r" % part)
                continue
            k = a
            while True:
                if k not in months:
                    months.append(k)
                if k == b:
                    break
                k = k % 12 + 1
        block["rows"].append({"name": name.strip(), "months": sorted(months), "note": note.strip(), "hot": hot})
    if not block["rows"]:
        err(ctx.id, "calendar: no rows")
    return block


def parse_facts(body, ctx):
    """value :: label ; '!' prefix = risk tone, '+' prefix = good tone."""
    block = {"type": "facts", "title": "", "items": []}
    for raw in kv_lines(body):
        line = raw.strip()
        if line.startswith("title:"):
            block["title"] = line[6:].strip()
            continue
        tone = ""
        if line[:1] in "!+":
            tone = "risk" if line[0] == "!" else "good"
            line = line[1:].strip()
        val, sep, label = line.partition("::")
        if not sep:
            err(ctx.id, "facts: expected 'value :: label' in %r" % raw)
            continue
        if len(val.strip()) > 14:
            warn(ctx.id, "facts: value longer than 14 chars %r" % val.strip())
        block["items"].append({"v": val.strip(), "t": inline(label.strip(), ctx), "tone": tone})
    if not block["items"]:
        err(ctx.id, "facts: no items")
    return block


BLOCKS = {
    "quiz": parse_quiz, "seq": parse_seq, "states": parse_states, "tree": parse_tree, "layers": parse_layers,
    "lab": parse_lab, "check": parse_check, "tour": parse_tour, "map": parse_map, "reveal": parse_reveal,
    "calendar": parse_calendar, "facts": parse_facts,
}


# ----------------------------------------------------------------------------- block markdown

def split_row(line):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|") and not line.endswith("\\|"):
        line = line[:-1]
    cells, cur, in_code, i = [], [], False, 0
    while i < len(line):
        ch = line[i]
        if ch == "\\" and i + 1 < len(line) and line[i + 1] == "|":
            cur.append("|")
            i += 2
            continue
        if ch == "`":
            in_code = not in_code
        if ch == "|" and not in_code:
            cells.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
        i += 1
    cells.append("".join(cur).strip())
    return cells


LIST_RE = re.compile(r"^(\s*)([-*]|\d+\.)\s+(.*)$")


def render_list(items, ctx):
    """items: [(indent, ordered, text)] -> nested html"""
    def build(pos, indent):
        ordered = items[pos][1]
        out = ["<ol>" if ordered else "<ul>"]
        while pos < len(items) and items[pos][0] >= indent:
            if items[pos][0] > indent:
                sub, pos = build(pos, items[pos][0])
                out[-1] = out[-1][:-5] + sub + "</li>"
                continue
            out.append("<li>%s</li>" % inline(items[pos][2], ctx))
            pos += 1
        out.append("</ol>" if ordered else "</ul>")
        return "".join(out), pos
    out, pos = [], 0
    while pos < len(items):
        chunk, pos = build(pos, items[pos][0])
        out.append(chunk)
    return "".join(out)


def md(text, ctx):
    lines = text.split("\n")
    out, para, i = [], [], 0

    def flush():
        if para:
            out.append("<p>%s</p>" % inline(" ".join(s.strip() for s in para), ctx))
            del para[:]

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        m = re.match(r"^```([\w-]*)\s*$", stripped)
        if m:
            flush()
            lang, body, i = m.group(1), [], i + 1
            while i < len(lines) and lines[i].strip() != "```":
                body.append(lines[i])
                i += 1
            if i >= len(lines):
                err(ctx.id, "code fence '%s' is not closed" % lang)
            i += 1
            body = "\n".join(body)
            if lang in BLOCKS:
                block = BLOCKS[lang](body, ctx)
                n = ctx.add_block(block)
                out.append('<div class="blk blk-%s" data-blk="%d"></div>' % (lang, n))
            else:
                out.append('<pre class="code" data-lang="%s"><code>%s</code></pre>' % (html.escape(lang), html.escape(body, quote=False)))
            continue

        if not stripped:
            flush()
            i += 1
            continue

        m = re.match(r"^(#{2,4})\s+(.*)$", stripped)
        if m:
            flush()
            level, title = len(m.group(1)), m.group(2).strip()
            base = slug(title)
            n = ctx.slugs.get(base, 0)
            ctx.slugs[base] = n + 1
            hid = base if n == 0 else "%s-%d" % (base, n + 1)
            attrs = ' id="h-%s"' % hid
            if level == 2:
                sec = SECTION_KEYS.get(plain(title))
                if sec:
                    attrs += ' data-sec="%s"' % sec
                ctx.section = sec
                ctx.toc.append({"id": "h-" + hid, "t": title, "sec": sec or ""})
            out.append("<h%d%s>%s</h%d>" % (level, attrs, inline(title, ctx), level))
            i += 1
            continue

        if re.match(r"^-{3,}$", stripped):
            flush()
            out.append("<hr>")
            i += 1
            continue

        if "|" in stripped and i + 1 < len(lines) and re.match(r"^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$", lines[i + 1].strip()):
            flush()
            head = split_row(stripped)
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip() and "|" in lines[i]:
                rows.append(split_row(lines[i]))
                i += 1
            t = ['<div class="tbl"><table><thead><tr>']
            t += ["<th>%s</th>" % inline(c, ctx) for c in head]
            t.append("</tr></thead><tbody>")
            for r in rows:
                r = (r + [""] * len(head))[:len(head)]
                t.append("<tr>%s</tr>" % "".join("<td>%s</td>" % inline(c, ctx) for c in r))
            t.append("</tbody></table></div>")
            out.append("".join(t))
            continue

        if stripped.startswith(">"):
            flush()
            quote = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                quote.append(re.sub(r"^\s*>\s?", "", lines[i]))
                i += 1
            m = re.match(r"^\[!(\w+)\]\s*(.*)$", quote[0]) if quote else None
            if m:
                kind, title = m.group(1).lower(), m.group(2).strip()
                if kind not in ("win", "trap", "note", "tip", "rule"):
                    err(ctx.id, "unknown callout [!%s]" % kind)
                inner = md("\n".join(quote[1:]), ctx)
                head = '<div class="co-title">%s</div>' % inline(title, ctx) if title else ""
                out.append('<aside class="co co-%s">%s%s</aside>' % (kind, head, inner))
            else:
                out.append("<blockquote>%s</blockquote>" % md("\n".join(quote), ctx))
            continue

        if LIST_RE.match(line):
            flush()
            items = []
            while i < len(lines):
                m = LIST_RE.match(lines[i])
                if m:
                    items.append([len(m.group(1)), m.group(2) not in "-*", m.group(3)])
                elif lines[i].strip() and lines[i].startswith("  ") and items:
                    items[-1][2] += " " + lines[i].strip()
                else:
                    break
                i += 1
            out.append(render_list(items, ctx))
            continue

        para.append(line)
        i += 1
    flush()
    return "\n".join(out)


# ----------------------------------------------------------------------------- loading content

def load_lessons():
    lessons = {}
    for path in sorted((CONTENT / "lessons").rglob("*.md")):
        where = str(path.relative_to(ROOT))
        meta, body = parse_front_matter(path.read_text(encoding="utf-8"), where)
        lid = meta.get("id") or path.stem
        if lid in lessons:
            err(where, "duplicate lesson id %s" % lid)
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", lid):
            err(where, "lesson id must be lowercase letters, digits and hyphens")
        ctx = Ctx(lid)
        body_html = md(body, ctx)
        goals = [inline(str(g), ctx) for g in (meta.get("goals") or [])]
        body_cites = list(ctx.cites)  # body, blocks and goals; sources are listed separately
        for key in ("title", "level", "kind", "minutes"):
            if key not in meta:
                err(where, "front matter is missing '%s'" % key)
        if meta.get("level") not in LEVELS:
            err(where, "level must be one of %s" % LEVELS)
        if meta.get("kind") not in KINDS:
            err(where, "kind must be one of %s" % KINDS)
        for src in meta.get("sources", []) or []:
            if cite_html(str(src), ctx) is None and not str(src).startswith("https://"):
                warn(where, "source is not a checkable citation: %s" % src)
        text = strip_tags(re.sub(r"<pre.*?</pre>", " ", body_html, flags=re.S))
        text = re.sub(r"\s+", " ", text).strip()
        verified = str(meta.get("verified", ""))
        review_due, review_due_source = review_date(meta, verified, where)
        lessons[lid] = {
            "id": lid,
            "title": meta.get("title", lid),
            "level": meta.get("level", "foundation"),
            "kind": meta.get("kind", "concept"),
            "minutes": meta.get("minutes", 10),
            "roles": meta.get("roles") or ["all"],
            "prereq": meta.get("prereq") or [],
            "goals": goals,
            "sources": [cite_html(str(s), ctx) or html.escape(str(s)) for s in (meta.get("sources") or [])],
            "summary": meta.get("summary", ""),
            "verified": verified,
            "owner_team": str(meta.get("owner_team") or ""),
            "fact_owner": str(meta["fact_owner"]) if meta.get("fact_owner") else None,
            "valid_from": str(meta["valid_from"]) if meta.get("valid_from") else None,
            "valid_until": str(meta["valid_until"]) if meta.get("valid_until") else None,
            "review_due": review_due,
            "review_due_source": review_due_source,
            "recommended": meta.get("recommended") or [],
            "optional": meta.get("optional") is True,
            "audience": str(meta["audience"]) if meta.get("audience") else None,
            "access": str(meta["access"]) if meta.get("access") else None,
            "scene": str(meta.get("scene", "")),
            "html": body_html,
            "blocks": ctx.blocks,
            "toc": ctx.toc,
            "text": text,
            "_links": ctx.links,
            "_file": where,
            "_sources_raw": [str(s) for s in (meta.get("sources") or [])],
            "_cites": body_cites,
            "_block_sections": ctx.block_sections,
        }
        assign_ids(lessons[lid])
    return lessons


def norm_text(fragment):
    """Plain, NFC, single-spaced, lowercased text of an html fragment: what two stems are compared by."""
    text = unicodedata.normalize("NFC", strip_tags(fragment))
    return re.sub(r"\s+", " ", text).strip().lower()


def stem_hash(stem_html):
    return "sha1:" + hashlib.sha1(norm_text(stem_html).encode("utf-8")).hexdigest()[:10]


def assign_ids(lesson):
    """Stable progress ids, counted per block type so a new diagram above a quiz does not renumber it.

    quiz  <lid>:quiz<k>:<i>   legacy <lid>#<block index>.<i>     (src/app.js qkey)
    lab   <lid>:lab<k>:<i>    legacy <lid>#lab<block index>.<i>
    check <lid>:check<k>:<i>  legacy <lid>#ck<block index>.<i>
    """
    lid, seen = lesson["id"], {"quiz": 0, "lab": 0, "check": 0}
    for n, b in enumerate(lesson["blocks"]):
        t = b["type"]
        if t not in seen:
            continue
        k = seen[t]
        seen[t] += 1
        if t == "quiz":
            for i, q in enumerate(b["qs"]):
                q["question_id"] = "%s:quiz%d:%d" % (lid, k, i)
                q["stem_hash"] = stem_hash(q["q"])
                q["legacy_key"] = "%s#%d.%d" % (lid, n, i)
        elif t == "lab":
            for i, st in enumerate(b["steps"]):
                st["step_id"] = "%s:lab%d:%d" % (lid, k, i)
                st["legacy_key"] = "%s#lab%d.%d" % (lid, n, i)
        else:
            for i, it in enumerate(b["items"]):
                it["item_id"] = "%s:check%d:%d" % (lid, k, i)
                it["legacy_key"] = "%s#ck%d.%d" % (lid, n, i)


def iso_date(raw):
    """datetime.date for a YYYY-MM-DD string, else None."""
    raw = str(raw or "")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        return None
    try:
        return datetime.date.fromisoformat(raw)
    except ValueError:
        return None


def review_date(meta, verified, where):
    """(review_due, source): explicit front matter wins; else min(verified + REVIEW_DAYS, valid_until)."""
    day = iso_date(verified)
    if day is None:
        err(where, "verified must be a real YYYY-MM-DD date, got %r" % verified)
    if meta.get("review_due"):
        raw = str(meta["review_due"])
        due = iso_date(raw)
        if due is None:
            err(where, "review_due must be a real YYYY-MM-DD date, got %r" % raw)
        elif day is not None and due < day:
            err(where, "review_due %s is before verified %s" % (raw, verified))
        return raw, "explicit"
    if meta.get("valid_from") and iso_date(meta["valid_from"]) is None:
        err(where, "valid_from must be a real YYYY-MM-DD date, got %r" % meta["valid_from"])
    if day is None:
        return None, None
    due = day + datetime.timedelta(days=REVIEW_DAYS)
    until = iso_date(meta.get("valid_until"))
    if until is not None and until < due:
        due = until
    return due.isoformat(), "derived"


def load_owners():
    """content/owners.json: the owner_team registry. reviewers only holds handles copied from a real CODEOWNERS file."""
    owners = load_json("owners.json", [])
    if not isinstance(owners, list):
        err("owners.json", "must be a JSON list of teams")
        return []
    seen = set()
    for o in owners:
        oid = o.get("id")
        where = "owners.json: %s" % oid
        if not oid or oid in seen:
            err("owners.json", "team without id or duplicated: %r" % oid)
        seen.add(oid)
        for key in ("name", "status", "code_paths", "codeowners_source", "reviewers", "slack_channel", "tracks"):
            if key not in o:
                err(where, "missing '%s'" % key)
        if o.get("status") not in OWNER_STATUSES:
            err(where, "status must be one of %s" % OWNER_STATUSES)
        handles = (o.get("reviewers") or []) + (o.get("academy_reviewers") or [])
        for h in handles:
            if not re.fullmatch(r"@[A-Za-z0-9][\w.-]*(/[\w.-]+)?", str(h)):
                err(where, "reviewer %r is not a GitHub @handle" % h)
        if o.get("status") == "codeowners-verified" and not (o.get("codeowners_source") and o.get("reviewers")):
            err(where, "codeowners-verified needs codeowners_source and reviewers copied from it")
        if o.get("status") != "codeowners-verified" and (o.get("codeowners_source") or o.get("reviewers")):
            err(where, "only codeowners-verified teams may list codeowners_source or reviewers")
    return owners


def check_owners(owners, lesson_list, part_of):
    """Every lesson names a known owner_team, and each team's tracks are exactly the parts that hold its lessons."""
    ids = {o.get("id") for o in owners}
    held = {}
    for l in lesson_list:
        team = l.get("owner_team")
        if not team:
            err(l["_file"], "front matter is missing 'owner_team' (an id in content/owners.json)")
        elif team not in ids:
            err(l["_file"], "owner_team '%s' is not in content/owners.json" % team)
        else:
            held.setdefault(team, set()).add(part_of.get(l["id"]))
    for o in owners:
        want = held.get(o.get("id"), set())
        if set(o.get("tracks") or []) != want:
            err("owners.json: %s" % o.get("id"), "tracks %s must be the parts that hold its lessons: %s" % (
                o.get("tracks"), sorted(p for p in want if p)))


def codeowners_text(owners, lesson_list):
    """The .github/CODEOWNERS this repo should have. Deterministic: same input, same bytes."""
    lines = [
        "# Generated by `python3 build.py --codeowners` from content/owners.json and lesson front matter.",
        "# Do not edit by hand: CI compares this file with the generated one.",
        "#",
        "# GitHub ignores a CODEOWNERS entry whose handle has no write access to this repository, so list",
        "# only people with write access. Until an admin turns on \"Require review from Code Owners\" for",
        "# main, these entries only auto-request reviews; they do not block merges.",
        "#",
        "# A team opts in by adding handles to \"academy_reviewers\" in content/owners.json, after each",
        "# person agrees to review onboarding lessons and has write access here. Being a code owner in",
        "# tc-api (\"reviewers\") is not consent. Teams that have not opted in fall back to the line below.",
        "",
        "*  %s" % CODEOWNERS_FALLBACK,
    ]
    opted = {o["id"]: o["academy_reviewers"] for o in owners if o.get("academy_reviewers")}
    rows = sorted((l["_file"], opted[l["owner_team"]]) for l in lesson_list if l.get("owner_team") in opted)
    if rows:
        lines += ["", "# Lessons of teams that opted in (owner_team in front matter)."]
        lines += ["/%s  %s" % (f, " ".join(h)) for f, h in rows]
    return "\n".join(lines) + "\n"


def codeowners_mode(args):
    """--codeowners: write .github/CODEOWNERS, or with --dry report whether the committed file is current."""
    lessons = load_lessons()
    owners = load_owners()
    plan = load_json("plan.json", {})
    check_owners(owners, list(lessons.values()), {i["id"]: i.get("part") for i in plan.get("lessons", [])})
    for e in errors:
        print("ERROR " + e)
    if errors:
        return 1
    want = codeowners_text(owners, list(lessons.values()))
    have = CODEOWNERS.read_text(encoding="utf-8") if CODEOWNERS.exists() else None
    if args.dry:
        print("%s is %s" % (CODEOWNERS.relative_to(ROOT), "up to date" if have == want else "out of date: run python3 build.py --codeowners"))
        return 0 if have == want else 1
    CODEOWNERS.parent.mkdir(parents=True, exist_ok=True)
    CODEOWNERS.write_text(want, encoding="utf-8")
    print("wrote %s (%d lines)" % (CODEOWNERS.relative_to(ROOT), want.count("\n")))
    return 0


def cite_html_nocollect(code):
    """cite_html for places without a lesson context (sources list)."""
    class _C(object):
        id = "sources"
    return cite_html(code, _C())


def load_glossary():
    path = CONTENT / "glossary.md"
    terms = []
    if not path.exists():
        return terms
    ctx = Ctx("glossary")
    cur = None
    for raw in path.read_text(encoding="utf-8").split("\n"):
        if raw.startswith("## "):
            cur = {"term": raw[3:].strip(), "aka": [], "area": "", "see": [], "def": []}
            terms.append(cur)
        elif cur is None or not raw.strip():
            continue
        elif raw.startswith("aka:"):
            cur["aka"] = [x.strip() for x in raw[4:].split(",") if x.strip()]
        elif raw.startswith("area:"):
            cur["area"] = raw[5:].strip()
        elif raw.startswith("see:"):
            cur["see"] = [x.strip() for x in raw[4:].split(",") if x.strip()]
        else:
            cur["def"].append(raw.strip())
    for t in terms:
        t["def"] = inline(" ".join(t["def"]), ctx)
        t["id"] = slug(t["term"])
    names = {t["term"] for t in terms}
    for t in terms:
        for s in t["see"]:
            if s not in names:
                warn("glossary", "'%s' points to unknown term '%s'" % (t["term"], s))
    return terms


def load_json(name, default):
    path = CONTENT / name
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except ValueError as e:
        err(name, "invalid JSON: %s" % e)
        return default


SCENE_TAGS = {"problem", "concept", "how", "case", "risk", "recap"}
FLOW_KINDS = {"money", "goods", "doc", "data", "request", "event", "risk"}
ICONS = {"farmer", "coop", "warehouse", "truck", "ship", "factory", "shop", "buyer", "globe", "company", "bank", "money",
         "contract", "customs", "phone", "laptop", "server", "database", "queue", "cloud", "shield", "chart", "person",
         "team", "scale", "qr"}


# Same geometry as src/scene.js: keep the two in step.
TW, TH, SLAB_W, SLAB_H, SLAB_D, ICON_UP = 204, 118, 96, 56, 16, 40


def _overlap(a, b, m=0):
    w = min(a[0] + a[2] + m, b[0] + b[2] + m) - max(a[0] - m, b[0] - m)
    h = min(a[1] + a[3] + m, b[1] + b[3] + m) - max(a[1] - m, b[1] - m)
    return w * h if w > 0 and h > 0 else 0


def scene_layout(sc):
    pos = {a["id"]: ((a["x"] - a["y"]) * TW / 2.0, (a["x"] + a["y"]) * TH / 2.0) for a in sc["actors"]}
    abox = {k: (x - SLAB_W / 2.0 - 2, y - SLAB_H / 2.0 - ICON_UP, SLAB_W + 4, SLAB_H + SLAB_D + ICON_UP + 2) for k, (x, y) in pos.items()}
    nbox, placed = {}, []
    for a in sc["actors"]:
        x, y = pos[a["id"]]
        w = max(72, min(230, max(len(a["label"]) * 7.4, len(a.get("sub", "")) * 6.2) + 24))
        h = 38 if a.get("sub") else 24
        cands = [(x - w / 2, y + SLAB_H / 2 + SLAB_D + 8), (x + SLAB_W / 2 + 10, y - h / 2 + 6), (x - SLAB_W / 2 - 10 - w, y - h / 2 + 6),
                 (x - w / 2, y - SLAB_H / 2 - ICON_UP - 8 - h), (x + SLAB_W / 2 + 6, y + SLAB_H / 2 + SLAB_D - 4), (x - SLAB_W / 2 - 6 - w, y + SLAB_H / 2 + SLAB_D - 4)]
        best, best_cost = None, 1e18
        for i, (cx, cy) in enumerate(cands):
            box = (cx, cy, w, h)
            cost = i * 0.5 + sum(_overlap(box, abox[o["id"]], 6) * 10 for o in sc["actors"] if o["id"] != a["id"])
            cost += sum(_overlap(box, q, 6) * 10 for q in placed)
            if cost < best_cost:
                best, best_cost = box, cost
        nbox[a["id"]] = best
        placed.append(best)
    return pos, abox, nbox


def audit_scene(sc, where):
    """Warn when actors, names or flow labels on the stage would overlap (mirrors the browser layout)."""
    actors = sc.get("actors", [])
    if not actors or any(not isinstance(a.get("x"), (int, float)) for a in actors):
        return
    for i, a in enumerate(actors):
        for b in actors[i + 1:]:
            dx, dy = a["x"] - b["x"], a["y"] - b["y"]
            if abs(dx - dy) < 2 and abs(dx + dy) < 3:
                err(where, "actors '%s' and '%s' are too close on the grid: need |dx-dy| >= 2 or |dx+dy| >= 3 between their cells" % (a["id"], b["id"]))
    pos, abox, nbox = scene_layout(sc)
    ids = [a["id"] for a in actors]
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if _overlap(nbox[a], nbox[b]) > 20 or _overlap(nbox[a], abox[b]) > 20 or _overlap(nbox[b], abox[a]) > 20:
                warn(where, "names of '%s' and '%s' would overlap on stage; move one of them" % (a, b))
    shown = set()
    for n, st in enumerate(sc.get("steps", []), 1):
        shown |= set(st.get("show", []) or [])
        shown -= set(st.get("hide", []) or [])
        obst = [abox[k] for k in shown if k in abox] + [nbox[k] for k in shown if k in nbox]
        for k, f in enumerate(st.get("flows", []) or []):
            if f.get("from") not in pos or f.get("to") not in pos or not f.get("label"):
                continue
            (ax, ay), (bx, by) = pos[f["from"]], pos[f["to"]]
            ay, by = ay - 6, by - 6
            dx, dy = bx - ax, by - ay
            ln = (dx * dx + dy * dy) ** 0.5 or 1
            off = min(46, SLAB_W * 0.5)
            sx, sy, ex, ey = ax + dx / ln * off, ay + dy / ln * off * 0.6, bx - dx / ln * off, by - dy / ln * off * 0.6
            bend = (-1 if k % 2 else 1) * min(60, ln * 0.16)
            nx, ny = -dy / ln, dx / ln
            cx, cy = (sx + ex) / 2 + nx * bend, (sy + ey) / 2 + ny * bend
            w = max(56, len(f["label"]) * 6.7 + 24)
            best, best_cost = None, 1e18
            for ti, t in enumerate((0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82)):
                qx = (1 - t) ** 2 * sx + 2 * (1 - t) * t * cx + t * t * ex
                qy = (1 - t) ** 2 * sy + 2 * (1 - t) * t * cy + t * t * ey
                for oi, o in enumerate((0, 18, -18, 34, -34, 52, -52)):
                    box = (qx + nx * o - w / 2, qy + ny * o - 12, w, 24)
                    cost = ti * 2 + oi * 3 + sum(_overlap(box, r, 4) * 10 for r in obst)
                    if cost < best_cost:
                        best, best_cost = box, cost
            if any(_overlap(best, r) > 20 for r in obst):
                warn("%s step %d" % (where, n), "flow label '%s' cannot find a free spot; shorten it or move actors apart" % f["label"])
            obst.append(best)
            for other in shown:
                if other in (f["from"], f["to"]) or other not in pos:
                    continue
                ox, oy = pos[other]
                for t in [i / 20.0 for i in range(2, 19)]:
                    qx = (1 - t) ** 2 * sx + 2 * (1 - t) * t * cx + t * t * ex
                    qy = (1 - t) ** 2 * sy + 2 * (1 - t) * t * cy + t * t * ey
                    if abs(qx - ox) / (SLAB_W / 2.0) + abs(qy - oy) / (SLAB_H / 2.0) < 1:
                        warn("%s step %d" % (where, n), "flow %s -> %s passes behind actor '%s'; move that actor off the line" % (f["from"], f["to"], other))
                        break


def load_scenes():
    scenes = {}
    folder = CONTENT / "scenes"
    if not folder.exists():
        return scenes
    for path in sorted(folder.glob("*.json")):
        where = str(path.relative_to(ROOT))
        try:
            sc = json.loads(path.read_text(encoding="utf-8"))
        except ValueError as e:
            err(where, "invalid JSON: %s" % e)
            continue
        sid = sc.get("id") or path.stem
        if sid != path.stem:
            err(where, "scene id '%s' must match the file name" % sid)
        ctx = Ctx(sid)
        for key in ("title", "actors", "steps"):
            if not sc.get(key):
                err(where, "missing '%s'" % key)
        actors, cells = {}, {}
        for a in sc.get("actors", []):
            aid = a.get("id")
            if not aid or aid in actors:
                err(where, "actor without id or duplicated: %r" % aid)
                continue
            actors[aid] = a
            if a.get("icon") not in ICONS:
                err(where, "actor '%s': unknown icon '%s'" % (aid, a.get("icon")))
            if not isinstance(a.get("x"), (int, float)) or not isinstance(a.get("y"), (int, float)):
                err(where, "actor '%s': x and y must be numbers" % aid)
                continue
            cell = (a["x"], a["y"])
            if cell in cells:
                err(where, "actors '%s' and '%s' share the cell %s" % (aid, cells[cell], cell))
            cells[cell] = aid
            a.setdefault("sub", "")
            a["label"] = str(a.get("label", aid))
        metric_ids = {m.get("id") for m in sc.get("metrics", [])}
        learn = sc.get("learn", [])
        sc["learn"] = [inline(str(t), ctx) for t in learn]
        steps = sc.get("steps", [])
        if not 4 <= len(steps) <= 16:
            warn(where, "%d steps; aim for 6 to 14" % len(steps))
        shown = set()
        for n, st in enumerate(steps, 1):
            w = "%s step %d" % (where, n)
            if st.get("tag") not in SCENE_TAGS:
                err(w, "tag must be one of %s" % sorted(SCENE_TAGS))
            if len(st.get("short", "")) > 16:
                warn(w, "short label longer than 16 characters")
            for k in ("show", "hide", "focus", "alert"):
                for aid in st.get(k, []) or []:
                    if aid not in actors:
                        err(w, "%s names unknown actor '%s'" % (k, aid))
            shown |= set(st.get("show", []) or [])
            shown -= set(st.get("hide", []) or [])
            for f in st.get("flows", []) or []:
                if f.get("kind") not in FLOW_KINDS:
                    err(w, "flow kind must be one of %s" % sorted(FLOW_KINDS))
                for end in (f.get("from"), f.get("to")):
                    if end not in actors:
                        err(w, "flow uses unknown actor '%s'" % end)
                    elif end not in shown:
                        warn(w, "flow uses actor '%s' that is not on stage yet" % end)
                if len(f.get("label", "")) > 30:
                    warn(w, "flow label longer than 30 characters")
                f["label"] = str(f.get("label", ""))
            for mk in (st.get("metrics") or {}):
                if mk not in metric_ids:
                    err(w, "unknown metric '%s'" % mk)
            for li in st.get("learned", []) or []:
                if not isinstance(li, int) or li >= len(learn):
                    err(w, "learned index %r out of range" % li)
            st["title"] = str(st.get("title", ""))
            st["body"] = md(str(st.get("body", "")), ctx)
            st["key"] = inline(str(st["key"]), ctx) if st.get("key") else ""
            # two layers: what the user sees (plain text) and the code behind it (inline markdown, cites collected)
            if "user_sees" in st:
                st["user_sees"] = str(st["user_sees"] or "")
            if "code" in st:
                st["code"] = inline(str(st["code"]), ctx) if st["code"] else ""
            if st.get("predict"):
                st["predict"] = normalize_predict(st["predict"], sid, n - 1, w)
            elif "predict" in st:
                st["predict"] = None
            st["changes"] = [inline(str(c), ctx) for c in (st.get("changes") or [])]
            st["cite"] = [cite_html(str(c).strip("`"), ctx) or "<code>%s</code>" % html.escape(str(c)) for c in (st.get("cite") or [])]
            if st.get("card"):
                card = st["card"]
                card["rows"] = [[inline(str(r[0]), ctx), inline(str(r[1]), ctx)] for r in card.get("rows", [])]
                card["foot"] = inline(str(card.get("foot", "")), ctx) if card.get("foot") else ""
        if steps and steps[0].get("tag") != "problem":
            warn(where, "the first step should be a 'problem'")
        if steps and steps[-1].get("tag") != "recap":
            warn(where, "the last step should be a 'recap'")
        audit_scene(sc, where)
        sc["subtitle"] = inline(str(sc.get("subtitle", "")), ctx)
        sc["id"] = sid
        scenes[sid] = sc
    return scenes


def normalize_predict(p, sid, idx, where):
    """A scene's "guess before you look" question. Ungraded, so the answer stays inline.

    choice: options[] and a 0-based integer answer. number: no options, the expected value as a string.
    """
    out = {"predict_id": "scene:%s:s%d" % (sid, idx), "kind": "choice", "question": str(p.get("question") or "").strip(),
           "options": [str(o) for o in (p.get("options") or [])], "answer": p.get("answer"),
           "explain": str(p.get("explain") or "").strip()}
    if not out["question"]:
        err(where, "predict needs a non-empty 'question'")
    if not out["explain"]:
        err(where, "predict needs a non-empty 'explain'")
    if out["options"]:
        a = out["answer"]
        if isinstance(a, bool) or not isinstance(a, int) or not 0 <= a < len(out["options"]):
            err(where, "predict answer must be a 0-based index into its %d options, got %r" % (len(out["options"]), a))
        if len(out["options"]) < 2:
            err(where, "predict with options needs at least two")
    else:
        out["kind"] = "number"
        out["answer"] = str(out["answer"] if out["answer"] is not None else "").strip()
        if not out["answer"]:
            err(where, "predict without options needs the expected value in 'answer'")
    return out


def load_curriculum(lessons):
    """plan.json holds roles, levels, parts and the planned lesson list; lesson front matter wins on metadata."""
    plan = load_json("plan.json", {"roles": [], "levels": [], "parts": [], "lessons": []})
    parts = {p["id"]: dict(p, lessons=[]) for p in plan.get("parts", [])}
    for item in plan.get("lessons", []):
        extra = sorted(set(item) - PLAN_ONLY_KEYS)
        if extra:
            err("plan.json", "lesson '%s' repeats %s; lesson metadata lives in front matter only" % (item["id"], ", ".join(extra)))
        for fact in item["facts"] if isinstance(item.get("facts"), list) else [item.get("facts")]:
            moved = sorted(set(fact or {}) & {"valid_until", "valid_from", "owner"})
            if moved:
                err("plan.json", "lesson '%s' facts.%s belongs in front matter (valid_until, valid_from, fact_owner)" % (item["id"], ", facts.".join(moved)))
        if item["id"] not in lessons:
            warn("plan.json", "planned lesson '%s' has no file yet" % item["id"])
            continue
        if item.get("part") in parts:
            parts[item["part"]]["lessons"].append(item["id"])
        else:
            err("plan.json", "lesson '%s' names unknown part '%s'" % (item["id"], item.get("part")))
    planned = {i["id"] for i in plan.get("lessons", [])}
    for lid, l in lessons.items():
        if lid not in planned:
            err(l["_file"], "lesson is not in content/plan.json")
    guide = CONTENT / "guide.md"
    guide_html = md(guide.read_text(encoding="utf-8"), Ctx("guide")) if guide.exists() else ""
    return {
        "roles": plan.get("roles", []),
        "levels": plan.get("levels", []),
        "parts": [parts[p["id"]] for p in plan.get("parts", [])],
        "guide": {"html": guide_html},
        "meta": plan.get("meta", {}),
    }


# ----------------------------------------------------------------------------- validation

def validate(data):
    lessons = {l["id"]: l for l in data["lessons"]}
    cur = data["curriculum"]
    seen = []
    for part in cur.get("parts", []):
        for lid in part.get("lessons", []):
            if lid not in lessons:
                err("plan.json", "part '%s' lists unknown lesson '%s'" % (part.get("id"), lid))
            seen.append(lid)
    for lid in lessons:
        if lid not in seen:
            pass
    dup = {x for x in seen if seen.count(x) > 1}
    if dup:
        err("plan.json", "lessons listed twice: %s" % sorted(dup))
    role_ids = {r["id"] for r in cur.get("roles", [])} | {"all"}
    order = {lid: n for n, lid in enumerate(seen)}
    nodes = {n["id"] for n in data["system"].get("nodes", [])}
    routes = {"home", "path", "map", "flows", "services", "glossary", "review", "mentor", "search", "guide"}
    routes |= {"l-" + lid for lid in lessons}
    routes |= {"l-" + i["id"] for i in load_json("plan.json", {}).get("lessons", [])}
    routes |= {"svc-" + n["id"] for n in data["system"].get("nodes", []) if n.get("service")}
    routes |= {"g-" + t["id"] for t in data["glossary"]}
    for l in data["lessons"]:
        where = l["_file"]
        if l.get("scene") and l["scene"] not in data.get("scenes", {}):
            err(where, "scene '%s' not found in content/scenes/" % l["scene"])
        for r in l["roles"]:
            if r not in role_ids:
                err(where, "unknown role '%s'" % r)
        planned_ids = {i["id"] for i in load_json("plan.json", {}).get("lessons", [])}
        for p in l["prereq"]:
            if p not in lessons:
                if p in planned_ids:
                    warn(where, "prerequisite '%s' is planned but not written yet" % p)
                else:
                    err(where, "unknown prerequisite '%s'" % p)
            elif order.get(p, 0) > order.get(l["id"], 0):
                warn(where, "prerequisite '%s' comes later in the curriculum" % p)
        for r in l["recommended"]:
            if r not in lessons:
                err(where, "unknown recommended lesson '%s'" % r)
        for link in l["_links"]:
            if link not in routes:
                err(where, "link to unknown route #%s" % link)
        for b in l["blocks"]:
            if b["type"] == "tour":
                for s in b["steps"]:
                    for end in (s["from"], s["to"]):
                        if end not in nodes:
                            err(where, "tour step uses unknown map node '%s'" % end)
            if b["type"] == "map":
                for f in b["focus"]:
                    if f not in nodes:
                        err(where, "map block focuses unknown node '%s'" % f)
        if l["kind"] in ("concept", "flow", "story") and not any(b["type"] == "quiz" for b in l["blocks"]):
            warn(where, "no quiz in a %s lesson" % l["kind"])
        if l["kind"] == "lab" and not any(b["type"] in ("lab", "check") for b in l["blocks"]):
            warn(where, "lab lesson has no lab/check block")
        if not l["goals"]:
            warn(where, "no goals")
    for e in data["system"].get("edges", []):
        for end in (e.get("from"), e.get("to")):
            if end not in nodes:
                err("system.json", "edge uses unknown node '%s'" % end)
    check_core_prereqs(cur, lessons)
    check_fact_dates(data["lessons"], datetime.date.today())
    part_of = {lid: p["id"] for p in cur.get("parts", []) for lid in p.get("lessons", [])}
    check_owners(data["owners"], data["lessons"], part_of)
    if not CODEOWNERS.exists() or CODEOWNERS.read_text(encoding="utf-8") != codeowners_text(data["owners"], data["lessons"]):
        err(str(CODEOWNERS.relative_to(ROOT)), "differs from the generated file; run python3 build.py --codeowners")


SHARED_PARTS = {"p0", "m1", "m2", "m3", "m4", "k1", "k2"}


def check_core_prereqs(cur, lessons):
    """A role's core lesson may only require lessons in that role's core, or shared lessons (roles [all] in p0, m1-m4, k1-k2)."""
    part_of = {lid: p["id"] for p in cur.get("parts", []) for lid in p.get("lessons", [])}
    shared = {lid for lid, l in lessons.items() if "all" in l["roles"] and part_of.get(lid) in SHARED_PARTS}
    for role in cur.get("roles", []):
        core = (role.get("branch") or {}).get("core") or []
        for lid in core:
            if lid not in lessons:
                continue
            for p in lessons[lid]["prereq"]:
                if p in lessons and p not in core and p not in shared:
                    err(lessons[lid]["_file"], "prerequisite '%s' is neither in role '%s' core nor a shared lesson" % (p, role.get("id")))


def check_fact_dates(lesson_list, today):
    """valid_until in lesson front matter must be a real ISO date and not passed.

    A passed date is a warning, not an error: confirming the fact is the fact_owner's call, and one fact was
    already past its date when this check was added. A passed review_due is not reported here: it belongs in
    a drift report, not in every build.
    """
    for l in lesson_list:
        raw = l.get("valid_until")
        if not raw:
            continue
        until = iso_date(raw)
        if until is None:
            err(l["_file"], "lesson '%s': valid_until must be a real YYYY-MM-DD date, got %r" % (l["id"], raw))
        elif until < today:
            warn(l["_file"], "lesson '%s': valid_until %s has passed; %s must confirm the fact" % (
                l["id"], raw, l.get("fact_owner") or "its owner"))


def check_citations(repo_root):
    """Verify cited paths (and line numbers) exist in the local clones."""
    missing, checked, skipped = [], 0, set()
    for lesson_id, repo, path, line in citations:
        base = repo_root / REPOS[repo][2]
        if not base.exists():
            skipped.add(REPOS[repo][2])
            continue
        target = base / path.rstrip("/")
        checked += 1
        if not target.exists():
            missing.append("%s: %s:%s does not exist" % (lesson_id, repo, path))
            continue
        if line and target.is_file():
            last = int(line.split("-")[-1])
            try:
                count = sum(1 for _ in target.open(encoding="utf-8", errors="replace"))
            except OSError:
                count = 0
            if last > count:
                missing.append("%s: %s:%s has only %d lines (cited :%s)" % (lesson_id, repo, path, count, line))
    return checked, missing, sorted(skipped)


MAKE_CMD_RE = re.compile(r"(?:^|\s)make\s+(?:-\w+\s+)*([a-z][\w-]*)")


def check_make_targets(data, repo_root):
    """Every `make <target>` in a lab step or bash block must exist in some Makefile of tc-api or datawarehouse."""
    targets = set()
    for repo in ("tc-api", "datawarehouse", "techcoop_frappe", "anchor-app-v2", "qc-app", "invoice-service"):
        base = repo_root / repo
        if not base.exists():
            continue
        for mk in list(base.glob("Makefile")) + list(base.glob("*.mk")) + list(base.glob("*/Makefile")) + \
                list(base.glob("services/*/Makefile")) + list(base.glob("services/*/*.mk")) + \
                list(base.glob("services/*/*/Makefile")) + list(base.glob("services/*/make/*.mk")) + \
                list(base.glob("make/*.mk")) + list(base.glob("services/*/frontend/Makefile")) + \
                list(base.glob("integration/e2e/*/*.mk")) + list(base.glob("integration/e2e/*/Makefile")):
            try:
                for l in mk.open(encoding="utf-8", errors="replace"):
                    m = re.match(r"^([A-Za-z0-9][\w.-]*(?:\s+[A-Za-z0-9][\w.-]*)*)\s*:(?!=)", l)
                    if m:
                        targets.update(m.group(1).split())
            except OSError:
                pass
    if not targets:
        return 0, []
    bad, n = [], 0
    for l in data["lessons"]:
        cmds = []
        for b in l["blocks"]:
            if b["type"] == "lab":
                for s in b["steps"]:
                    cmds += s["cmd"]
        cmds += re.findall(r'<pre class="code" data-lang="(?:bash|sh|shell)"><code>(.*?)</code></pre>', l["html"], flags=re.S)
        cmds += re.findall(r"<code>(make [^<]+)</code>", l["html"])
        for c in cmds:
            for t in MAKE_CMD_RE.findall(html.unescape(c)):
                n += 1
                if t not in targets:
                    bad.append("%s: `make %s` is not a target in any Makefile found" % (l["id"], t))
    return n, sorted(set(bad))


# ----------------------------------------------------------------------------- output

def json_for_script(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


# ----------------------------------------------------------------------------- content bundle (docs/frappe-contract.md)

# 1.1 adds the optional top-level milestones and roles[].milestones (content/plan.json); 1.0 bundles stay valid.
SCHEMA_VERSION = "1.1"
OPTION_IDS = "abcdefghijklmnop"
STATIC_ROUTES = ["home", "path", "map", "flows", "services", "glossary", "review", "mentor", "search", "guide"]
# Not hashed: provenance changes on every commit even when the content does not (bundle_version embeds the short sha).
HASH_EXCLUDED = ("built_at", "git_commit", "bundle_version", "content_hash")
SPIKE_LESSONS = ["flow-tc-outbox", "flow-am-day-story"]


def canonical_json(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def sha256_of(obj):
    return "sha256:" + hashlib.sha256(canonical_json(obj).encode("utf-8")).hexdigest()


def bundle_hash(bundle):
    """content_hash of a bundle: sha256 of its canonical JSON without the provenance keys."""
    return sha256_of({k: v for k, v in bundle.items() if k not in HASH_EXCLUDED})


def lesson_hash(lesson):
    return sha256_of({k: v for k, v in lesson.items() if k != "content_hash"})


def git_commit():
    """40-hex HEAD of this repo; GIT_COMMIT in CI without .git; zeros when neither is available."""
    env = os.environ.get("GIT_COMMIT", "")
    if re.fullmatch(r"[0-9a-f]{40}", env):
        return env
    try:
        out = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True, timeout=10)
        sha = out.stdout.strip()
        if out.returncode == 0 and re.fullmatch(r"[0-9a-f]{40}", sha):
            return sha
    except (OSError, subprocess.SubprocessError):
        pass
    return "0" * 40


def split_sections(body_html):
    """[{key, title, html}] split at top-level H2; content before the first H2 is the 'intro' section."""
    out = []
    for chunk in re.split(r"(?m)^(?=<h2[ >])", body_html):
        if not chunk.strip():
            continue
        m = re.match(r"<h2([^>]*)>(.*?)</h2>\n?", chunk, flags=re.S)
        if not m:
            out.append({"key": INTRO_SECTION, "title": "", "html": chunk.strip()})
            continue
        sec = re.search(r'data-sec="([a-z]+)"', m.group(1))
        out.append({"key": sec.group(1) if sec else None, "title": strip_tags(m.group(2)).strip(), "html": chunk[m.end():].strip()})
    return out


def bundle_block(b, n, section, lid, answer_keys):
    """One lesson block in bundle form: block_id, type, section, then the payload build.py emits.

    Quiz blocks lose their answer: options get letters in authored order and the key goes to answer_keys.
    """
    out = {"block_id": "%s:b%d" % (lid, n), "type": b["type"], "section": section}
    if b["type"] == "quiz":
        qs = []
        for q in b["qs"]:
            opts = [{"option_id": OPTION_IDS[j], "html": o["t"]} for j, o in enumerate(q["opts"])]
            right = [OPTION_IDS[j] for j, o in enumerate(q["opts"]) if o["ok"]]
            qs.append({"question_id": q["question_id"], "stem_hash": q["stem_hash"], "legacy_key": q["legacy_key"],
                       "stem_html": q["q"], "options": opts})
            answer_keys[q["question_id"]] = {"correct": right[0] if right else "", "explanation_html": q["why"]}
        out["questions"] = qs
    else:
        out.update({k: v for k, v in b.items() if k != "type"})
    return out


def bundle_source(raw):
    c = cite_info(raw)
    if c is not None:
        return dict(c, raw=raw)
    return {"raw": raw, "url": raw if raw.startswith("https://") else None}


def bundle_lesson(l, plan_item, order, answer_keys):
    sections = split_sections(l["html"])
    blocks = [bundle_block(b, n, l["_block_sections"][n], l["id"], answer_keys) for n, b in enumerate(l["blocks"])]
    cites, seen = [], set()
    for c in l["_cites"]:
        key = (c["repo"], c["path"], c["line"])
        if key not in seen:
            seen.add(key)
            cites.append({"repo": c["repo"], "path": c["path"], "line": c["line"], "url": c["url"]})
    out = {
        "id": l["id"], "part": plan_item.get("part"), "order": order,
        "title": str(l["title"]), "summary": str(l["summary"] or ""), "level": l["level"], "kind": l["kind"],
        "minutes": l["minutes"], "roles": l["roles"], "prereq": l["prereq"], "recommended": l["recommended"],
        "optional": l["optional"], "audience": l["audience"], "access": l["access"],
        "parallel_from": plan_item.get("parallel_from"), "lens": plan_item.get("lens"), "role_prereq": plan_item.get("role_prereq"),
        "goals_html": l["goals"],
        "owner_team": l["owner_team"], "fact_owner": l["fact_owner"],
        "verified": l["verified"], "review_due": l["review_due"], "review_due_source": l["review_due_source"],
        "valid_until": l["valid_until"], "valid_from": l["valid_from"],
        "sources": [bundle_source(s) for s in l["_sources_raw"]],
        "citations": cites,
        "scene_id": l["scene"] or None,
        "sections": sections,
        "blocks": blocks,
        "text": l["text"],
    }
    out["content_hash"] = lesson_hash(out)
    return out


def bundle_counts(bundle):
    lessons = bundle["lessons"]
    return {
        "lessons": len(lessons),
        "scenes": len(bundle["scenes"]),
        "questions": sum(len(b["questions"]) for l in lessons for b in l["blocks"] if b["type"] == "quiz"),
        "lab_steps": sum(len(b["steps"]) for l in lessons for b in l["blocks"] if b["type"] == "lab"),
        "glossary": len(bundle["glossary"]),
    }


def seal(bundle, commit, built_at):
    """Fill counts, provenance and content_hash, and return the bundle with a stable key order."""
    bundle["counts"] = bundle_counts(bundle)
    head = {
        "schema_version": SCHEMA_VERSION,
        "bundle_version": "%s-%s" % (built_at[:10].replace("-", "."), commit[:7]),
        "git_commit": commit,
        "built_at": built_at,
        "content_hash": "",
        "partial": bundle.pop("partial"),
        "counts": bundle.pop("counts"),
    }
    head.update(bundle)
    head["content_hash"] = bundle_hash(head)
    return head


def bundle_role(role):
    """A plan.json role with its 30/60/90-day lesson lists lifted from branch.milestones (schema 1.1)."""
    branch = role.get("branch")
    milestones = branch.get("milestones") if isinstance(branch, dict) else None
    out = {k: v for k, v in role.items() if k != "branch"}
    if milestones:
        out["milestones"] = {k: list(v) for k, v in milestones.items()}
    if "branch" in role:
        out["branch"] = branch
    return out


def make_bundle(data, commit=None, built_at=None):
    """The full Content Bundle v1 from the data build() assembled (before private keys are dropped)."""
    plan_items = {i["id"]: i for i in load_json("plan.json", {}).get("lessons", [])}
    answer_keys = {}
    lessons = [bundle_lesson(l, plan_items.get(l["id"], {}), n, answer_keys) for n, l in enumerate(data["lessons"], 1)]
    cur = data["curriculum"]
    milestones = (cur.get("meta") or {}).get("milestones")
    bundle = {
        "partial": False,
        "routes": {"lesson": "#l-{id}", "glossary": "#g-{id}", "service": "#svc-{id}", "static": ["#" + r for r in STATIC_ROUTES]},
        "owners": data["owners"],
        "roles": [bundle_role(r) for r in cur.get("roles", [])],
        "levels": cur.get("levels", []),
        "parts": [{k: p.get(k) for k in ("id", "code", "title", "short", "layer", "desc")} for p in cur.get("parts", [])],
        "milestones": dict(milestones or {}),
        "glossary": [{"id": t["id"], "term": t["term"], "aka": t["aka"], "area": t["area"], "see": t["see"], "def_html": t["def"]}
                     for t in data["glossary"]],
        "system": data["system"],
        "scenes": [data["scenes"][k] for k in sorted(data["scenes"])],
        "lessons": lessons,
        "answer_keys": answer_keys,
    }
    for p, src in zip(bundle["parts"], cur.get("parts", [])):
        p["lessons"] = list(src.get("lessons", []))
    if not milestones:
        del bundle["milestones"]  # optional since 1.1
    commit = commit or git_commit()
    built_at = built_at or datetime.datetime.now().astimezone().replace(microsecond=0).isoformat()
    return seal(bundle, commit, built_at)


def spike_sample(full, lesson_ids=SPIKE_LESSONS):
    """A partial bundle with real lessons and only what they reference (docs/frappe-contract.md §8)."""
    lessons = [l for l in full["lessons"] if l["id"] in lesson_ids]
    missing = sorted(set(lesson_ids) - {l["id"] for l in lessons})
    if missing:
        err("spike-sample", "lessons not found: %s" % ", ".join(missing))
    scene_ids = {l["scene_id"] for l in lessons if l["scene_id"]}
    scenes = [s for s in full["scenes"] if s["id"] in scene_ids]
    blob = canonical_json([lessons, scenes])
    terms = set(re.findall(r'href="#g-([\w-]+)"', blob))
    nodes = set(re.findall(r'href="#svc-([\w-]+)"', blob))
    for l in lessons:
        for b in l["blocks"]:
            if b["type"] == "map":
                nodes |= set(b["focus"])
            if b["type"] == "tour":
                nodes |= {e for st in b["steps"] for e in (st["from"], st["to"])}
    roles = {r for l in lessons for r in l["roles"]}
    system = dict(full["system"])
    system["nodes"] = [n for n in full["system"].get("nodes", []) if n["id"] in nodes]
    system["edges"] = [e for e in full["system"].get("edges", []) if e.get("from") in nodes and e.get("to") in nodes]
    qids = {q["question_id"] for l in lessons for b in l["blocks"] if b["type"] == "quiz" for q in b["questions"]}
    parts = []
    for p in full["parts"]:
        if any(l["part"] == p["id"] for l in lessons):
            parts.append(dict(p, lessons=[x for x in p["lessons"] if x in lesson_ids]))
    sample = {
        "partial": True,
        "routes": full["routes"],
        "owners": [o for o in full["owners"] if o["id"] in {l["owner_team"] for l in lessons}],
        "roles": [r for r in full["roles"] if "all" in roles or r["id"] in roles],
        "levels": [v for v in full["levels"] if v["id"] in {l["level"] for l in lessons}],
        "parts": parts,
        "milestones": full.get("milestones"),  # partial: refs to lessons outside the sample are expected
        "glossary": [t for t in full["glossary"] if t["id"] in terms],
        "system": system,
        "scenes": scenes,
        "lessons": lessons,
        "answer_keys": {k: v for k, v in full["answer_keys"].items() if k in qids},
    }
    if sample["milestones"] is None:
        del sample["milestones"]
    return seal(sample, full["git_commit"], full["built_at"])


def manifest(bundle):
    head = {k: bundle[k] for k in ("schema_version", "bundle_version", "git_commit", "built_at", "content_hash", "partial", "counts")}
    head["lessons"] = [{k: l[k] for k in ("id", "part", "owner_team", "verified", "review_due", "content_hash")} for l in bundle["lessons"]]
    return head


def write_bundle(full, folder):
    folder.mkdir(parents=True, exist_ok=True)
    sample = spike_sample(full)
    (folder / "bundle.v1.json").write_text(json.dumps(full, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (folder / "manifest.v1.json").write_text(json.dumps(manifest(full), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (folder / "spike-sample.v1.json").write_text(json.dumps(sample, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    size = (folder / "bundle.v1.json").stat().st_size / 1024.0
    print("bundle %s %s: %d lessons, %d questions, %d lab steps; bundle.v1.json %.0f KB, spike-sample %d lessons" % (
        full["bundle_version"], full["content_hash"][:19], full["counts"]["lessons"], full["counts"]["questions"],
        full["counts"]["lab_steps"], size, sample["counts"]["lessons"]))


def build(args):
    lessons = load_lessons()
    data = {
        "meta": {
            "builtAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
            "repos": {k: v[0] for k, v in REPOS.items()},
        },
        "curriculum": load_curriculum(lessons),
        "owners": load_owners(),
        "system": load_json("system.json", {"nodes": [], "edges": [], "groups": []}),
        "glossary": load_glossary(),
        "scenes": load_scenes(),
        "lessons": [],
    }
    order = [lid for p in data["curriculum"].get("parts", []) for lid in p.get("lessons", [])]
    data["lessons"] = [lessons[lid] for lid in order if lid in lessons] + [l for lid, l in lessons.items() if lid not in order]
    data["meta"].update(data["curriculum"].get("meta", {}))
    validate(data)

    if args.check:
        repo_root = pathlib.Path(args.repos).resolve()
        checked, missing, skipped = check_citations(repo_root)
        print("citations: %d checked, %d broken%s" % (checked, len(missing), ", repos not found: %s" % ", ".join(skipped) if skipped else ""))
        for m in missing:
            err("citation", m)
        n, bad = check_make_targets(data, repo_root)
        print("make targets: %d checked, %d unknown" % (n, len(bad)))
        for b in bad:
            err("command", b)

    only = [x.strip() for x in args.only.split(",") if x.strip()]
    def mine(msg):
        return not only or any(re.search(r"(^|[/:\s])" + re.escape(x) + r"(\.md|\.json)?(:| step \d+:)", msg) for x in only)
    for w in warnings:
        if mine(w):
            print("warn  " + w)
    for e in errors:
        if mine(e):
            print("ERROR " + e)
    if only:
        own_errors = [e for e in errors if mine(e)]
        print("%d error(s) in the selected lessons" % len(own_errors))
        if args.dry:
            return 1 if own_errors else 0

    full = make_bundle(data)
    data["meta"]["contentHash"] = full["content_hash"]
    data["meta"]["bundleVersion"] = full["bundle_version"]
    # the static app reads the plan's per-role lens too (Product starts with the scene's "Xem code" layer closed)
    lens_of = {bl["id"]: bl.get("lens") for bl in full["lessons"]}
    for l in data["lessons"]:
        l["lens"] = lens_of.get(l["id"])
    for l in data["lessons"]:
        for k in [k for k in l if k.startswith("_")]:
            del l[k]

    if args.dry:
        print("dry run: nothing written")
        return 1 if errors else 0
    if DIST.exists():
        shutil.rmtree(DIST)
    (DIST / "data").mkdir(parents=True)
    content_json = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (DIST / "data" / "content.json").write_text(content_json, encoding="utf-8")
    css = (SRC / "app.css").read_text(encoding="utf-8")
    scripts = [(SRC / name).read_text(encoding="utf-8") for name in ("diagrams.js", "scene.js", "app.js")]
    shell = (SRC / "index.html").read_text(encoding="utf-8")
    stats = "%d bài · %d thuật ngữ · %d hệ thống" % (len(data["lessons"]), len(data["glossary"]), len([n for n in data["system"].get("nodes", []) if n.get("service")]))
    shell = shell.replace("{{STATS}}", stats).replace("{{BUILT}}", data["meta"]["builtAt"])
    for name in ("app.css", "diagrams.js", "scene.js", "app.js"):
        shutil.copy(SRC / name, DIST / name)
    page = shell.replace("{{STYLE}}", '<link rel="stylesheet" href="app.css">')
    page = page.replace("{{SCRIPTS}}", '<script src="diagrams.js"></script>\n<script src="scene.js"></script>\n<script src="app.js"></script>').replace("{{DATA}}", "")
    (DIST / "index.html").write_text(page, encoding="utf-8")
    single = shell.replace("{{STYLE}}", "<style>\n%s\n</style>" % css)
    single = single.replace("{{DATA}}", '<script type="application/json" id="academy-data">%s</script>' % json_for_script(data))
    single = single.replace("{{SCRIPTS}}", "\n".join("<script>\n%s\n</script>" % s.replace("</script", "<\\/script") for s in scripts))
    if args.bundle:
        write_bundle(full, DIST / "bundle")
    (DIST / "standalone.html").write_text("<!doctype html>\n<html lang=\"vi\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n</head>\n<body>\n" + single + "\n</body>\n</html>\n", encoding="utf-8")

    minutes = sum(int(l["minutes"]) for l in data["lessons"])
    quiz = sum(len(b["qs"]) for l in data["lessons"] for b in l["blocks"] if b["type"] == "quiz")
    labs = sum(len(b["steps"]) for l in data["lessons"] for b in l["blocks"] if b["type"] == "lab")
    diagrams = sum(1 for l in data["lessons"] for b in l["blocks"] if b["type"] in ("seq", "states", "tree", "layers", "tour", "map"))
    print("built %d lessons (%d h %02d min), %d quiz questions, %d lab steps, %d diagrams, %d glossary terms; content.json %.0f KB" % (
        len(data["lessons"]), minutes // 60, minutes % 60, quiz, labs, diagrams, len(data["glossary"]), len(content_json.encode("utf-8")) / 1024.0))
    print("%d warning(s), %d error(s)" % (len(warnings), len(errors)))
    return 1 if errors else 0


def words_report(only):
    """Prose words outside fenced blocks, per lesson, against the AUTHORING budget (120; reference lessons exempt)."""
    rows = []
    for f in sorted((ROOT / "content" / "lessons").glob("*/*.md")):
        t = f.read_text(encoding="utf-8")
        kind = re.search(r"^kind:\s*(\w+)", t, re.M)
        body = re.sub(r"^---\n.*?\n---\n", "", t, flags=re.S)
        prose = re.sub(r"^```.*?^```", "", body, flags=re.M | re.S)
        prose = re.sub(r"^#+ .*$", "", prose, flags=re.M)
        prose = re.sub(r"^\s*[|].*$", "", prose, flags=re.M)
        prose = re.sub(r"\]\([^)]*\)", "]", prose)
        allw = len(re.findall(r"\w+", body))
        w = len(re.findall(r"\w+", prose))
        if only and f.stem not in only:
            continue
        rows.append((w, allw, f.stem, kind.group(1) if kind else ""))
    over = [r for r in rows if r[0] > 120 and r[3] != "reference"]
    for w, allw, i, k in sorted(rows, reverse=True):
        print("%5d prose %5d all  %-10s %s%s" % (w, allw, k, i, "  OVER" if (w > 120 and k != "reference") else ""))
    print("%d lessons, %d over the 120-word prose budget" % (len(rows), len(over)))
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="verify code citations and make targets against the repo clones")
    ap.add_argument("--dry", action="store_true", help="validate only, do not write dist/ (safe to run in parallel)")
    ap.add_argument("--only", default="", help="comma-separated lesson ids: print warnings and errors for these lessons only")
    ap.add_argument("--repos", default=str(ROOT.parent), help="folder that holds tc-api/, techcoop-architecture/ ...")
    ap.add_argument("--words", action="store_true", help="report prose length per lesson against the budget in AUTHORING.md")
    ap.add_argument("--codeowners", action="store_true", help="write .github/CODEOWNERS from content/owners.json; with --dry, only compare")
    ap.add_argument("--bundle", action="store_true", help="also write dist/bundle/: bundle.v1.json, manifest.v1.json, spike-sample.v1.json")
    ap.add_argument("--dist", default=str(DIST), help="output folder (default: dist/)")
    a = ap.parse_args()
    DIST = pathlib.Path(a.dist).resolve()
    if a.words:
        sys.exit(words_report(set(x for x in a.only.split(",") if x)))
    if a.codeowners:
        sys.exit(codeowners_mode(a))
    sys.exit(build(a))
