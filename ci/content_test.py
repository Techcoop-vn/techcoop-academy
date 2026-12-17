#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gate 5: content tests over every lesson's Markdown source. Standard library only.

    python3 ci/content_test.py                      all lessons, plus the contract checks (rule 17)
    python3 ci/content_test.py --only lab-mobile    report one lesson (corpus-wide rules still see every lesson)
    python3 ci/content_test.py --content DIR --no-contract   run on a copy of content/ (tests use this)
    python3 ci/content_test.py --bundle dist/bundle/bundle.v1.json   also validate that bundle

ERROR rules (exit 1). Numbers match the Gate 5 specification:
 1  every H2 is Khởi động / Hiểu / Làm / Kiểm tra / Đọc thêm
 2  canonical sections at most once, in that order; no H1; content before the first H2 is allowed
 3  Kiểm tra and Đọc thêm always; Làm unless kind reference; Hiểu unless the lesson has scene: or kind checkpoint
 4  every quiz under Kiểm tra, every lab under Làm; at least one quiz block and three questions
 5  file name == id; goals non-empty; verified is YYYY-MM-DD and not in the future
 6  sources non-empty, unless kind checkpoint with a non-empty prereq
 7  owner_team is in owners.json; review_due, if present, is YYYY-MM-DD and not before verified
 8  quiz stems unique in a lesson; options unique in a question; no empty option
 9  every quiz explanation has at least 8 characters of plain text
10  question_id <lesson>:quiz<k>:<i> unique across the corpus
11  every lab block has a title and an env; every step has text
12  every `$` line in a lab passes `bash -n` (placeholders <...> replaced; slash commands, await, window., >>> skipped)
13  no TODO / TBD / FIXME outside code fences
14  no high-signal secret (private key, AWS key, GitHub / Slack token, JWT, password in a URI, RFC 1918 address)
15  Đọc thêm has a #route or https:// link, or a checkable citation
16  a path-like `code` in Đọc thêm must be a checkable citation (not missing its repo prefix)
17  contract: CODEOWNERS is current, schema enums equal build.py, the bundle (if built) validates

WARN (printed, never blocks): all answers of a lesson in one position, corpus answer-length and position
stats, the same stem in two non-checkpoint lessons, a passed valid_until.
"""
import argparse
import collections
import datetime
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "schema"))
import build as B  # noqa: E402
import validate_bundle as V  # noqa: E402

FENCE_RE = re.compile(r"^```([\w-]*)\s*$")
H2_RE = re.compile(r"^##\s+(.*?)\s*$")
H1_RE = re.compile(r"^#\s+\S")
MARKER_RE = re.compile(r"\b(TODO|TBD|FIXME)\b")
LINK_RE = re.compile(r"\[[^\]]+\]\((#[^)\s]+|https://[^)\s]+)\)")
CODE_RE = re.compile(r"`([^`]+)`")
PATHLIKE_RE = re.compile(r"^[^\s:]*/[^\s]*\.[A-Za-z0-9]+(?::\d+(?:-\d+)?)?$")
SKIP_CMD_RE = re.compile(r"^(/[a-z][\w-]*(\s|$)|await\s|window\.|>>>\s)")
PLACEHOLDER_RE = re.compile(r"<[^<>\n]+>")
SECRETS = [
    ("private key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("GitHub token", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{30,}")),
    ("GitHub fine-grained token", re.compile(r"\bgithub_pat_[A-Za-z0-9_]{20,}")),
    ("Slack token", re.compile(r"\bxox[abpr]-[A-Za-z0-9-]{10,}")),
    ("JWT", re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}")),
    ("password in a URI", re.compile(r"\b[a-z][a-z0-9+.-]*://[^\s/:@<>$]+:(?![<$])[^\s@/]+@")),
    ("private IPv4 address", re.compile(r"(?<![\d.])(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|"
                                         r"172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?![\d.])")),
]
ALLOWED_IPS = {"10.0.2.2"}  # the Android emulator's alias for the host machine, used in lab-mobile
CANONICAL_TITLE = {"warmup": "Khởi động", "learn": "Hiểu", "do": "Làm", "quiz": "Kiểm tra", "more": "Đọc thêm"}


class Report(object):
    def __init__(self, only):
        self.only = set(only)
        self.errors = []
        self.warnings = []

    def mine(self, lid):
        return not self.only or lid in self.only

    def error(self, lid, where, rule, msg):
        if self.mine(lid):
            self.errors.append("%s: [R%d] %s" % (where, rule, msg))

    def warn(self, where, msg):
        self.warnings.append("%s: %s" % (where, msg))


def rel(path):
    try:
        return str(pathlib.Path(path).resolve().relative_to(ROOT))
    except ValueError:
        return str(path)


def norm(s):
    return re.sub(r"\s+", " ", s).strip().lower()


def plain_text(md_inline):
    return B.strip_tags(B.inline(md_inline, None)).strip()


def parse_lesson(path):
    """Front matter, then the body walked line by line: H2s, fences (with the section they sit in), prose lines."""
    text = path.read_text(encoding="utf-8")
    saved = len(B.errors)
    meta, body = B.parse_front_matter(text, str(path))
    fm_errors = B.errors[saved:]
    del B.errors[saved:]
    head_lines = text[:len(text) - len(body)].count("\n")
    lesson = {"path": path, "text": text, "meta": meta, "fm_errors": fm_errors, "h1": [], "h2": [], "fences": [],
              "prose": [], "more": []}
    section, fence = B.INTRO_SECTION, None
    for n, line in enumerate(body.split("\n"), head_lines + 1):
        stripped = line.strip()
        if fence is not None:
            if stripped == "```":
                lesson["fences"].append(fence)
                fence = None
            else:
                fence["lines"].append((n, line))
            continue
        m = FENCE_RE.match(stripped)
        if m:
            fence = {"lang": m.group(1), "line": n, "section": section, "lines": []}
            continue
        if H1_RE.match(line):
            lesson["h1"].append(n)
        m = H2_RE.match(line)
        if m:
            key = B.SECTION_KEYS.get(B.plain(m.group(1)))
            lesson["h2"].append((n, m.group(1), key))
            section = key
            continue
        lesson["prose"].append((n, line, section))
        if section == "more":
            lesson["more"].append((n, line))
    if fence is not None:
        lesson["fences"].append(dict(fence, unclosed=True))
    return lesson


def parse_quiz_body(lines):
    qs, cur = [], None
    for n, raw in lines:
        line = raw.strip()
        if line.startswith("? "):
            cur = {"line": n, "stem": line[2:].strip(), "opts": [], "why": None}
            qs.append(cur)
        elif cur is not None and (line[:2] in ("+ ", "- ") or line in ("+", "-")):
            cur["opts"].append({"t": line[2:].strip(), "ok": line[0] == "+", "line": n})
        elif cur is not None and (line.startswith("! ") or line == "!"):
            cur["why"] = line[2:].strip()
    return qs


def bash_ok(cmd, cache):
    if cmd not in cache:
        try:
            r = subprocess.run(["bash", "-n"], input=cmd + "\n", capture_output=True, text=True, timeout=10)
            cache[cmd] = (r.returncode == 0, (r.stderr or "").strip().splitlines()[-1:] or [""])
        except (OSError, subprocess.SubprocessError) as e:
            cache[cmd] = (False, [str(e)])
    return cache[cmd]


def check_lesson(L, rep, owners, today, qids, bash_cache, stats):
    meta, path = L["meta"], L["path"]
    lid = str(meta.get("id") or path.stem)
    where = rel(path)
    kind = meta.get("kind")
    for e in L["fm_errors"]:
        rep.error(lid, where, 5, e.split(": ", 1)[-1])

    # 1, 2: headings
    order = []
    for n, title, key in L["h2"]:
        if key is None:
            rep.error(lid, "%s:%d" % (where, n), 1, "H2 '%s' is not one of %s" % (title, ", ".join(CANONICAL_TITLE.values())))
            continue
        if key in order:
            rep.error(lid, "%s:%d" % (where, n), 2, "section '%s' appears twice" % CANONICAL_TITLE[key])
        elif order and B.SECTION_ORDER.index(key) < B.SECTION_ORDER.index(order[-1]):
            rep.error(lid, "%s:%d" % (where, n), 2, "section '%s' comes after '%s'; order is %s" % (
                CANONICAL_TITLE[key], CANONICAL_TITLE[order[-1]], " < ".join(CANONICAL_TITLE.values())))
        order.append(key)
    for n in L["h1"]:
        rep.error(lid, "%s:%d" % (where, n), 2, "H1 heading; lessons start at H2 (the title is front matter)")

    # 3: required sections
    have = set(order)
    need = {"quiz", "more"}
    if kind != "reference":
        need.add("do")
    if not meta.get("scene") and kind != "checkpoint":
        need.add("learn")
    for key in B.SECTION_ORDER:
        if key in need and key not in have:
            rep.error(lid, where, 3, "missing section '%s' (kind %s%s)" % (CANONICAL_TITLE[key], kind, ", scene" if meta.get("scene") else ""))

    # 4, 8, 9, 10, 11, 12: blocks
    quiz_k, n_questions, stems = 0, 0, {}
    for f in L["fences"]:
        at = "%s:%d" % (where, f["line"])
        if f.get("unclosed"):
            rep.error(lid, at, 4, "code fence '%s' is not closed" % f["lang"])
        if f["lang"] == "quiz":
            if f["section"] != "quiz":
                rep.error(lid, at, 4, "quiz block outside 'Kiểm tra'")
            qs = parse_quiz_body(f["lines"])
            for i, q in enumerate(qs):
                qat = "%s:%d" % (where, q["line"])
                n_questions += 1
                qid = "%s:quiz%d:%d" % (lid, quiz_k, i)
                if qid in qids:
                    rep.error(lid, qat, 10, "question_id %s is not unique (also %s)" % (qid, qids[qid]))
                qids[qid] = qat
                s = norm(q["stem"])
                if s in stems:
                    rep.error(lid, qat, 8, "the same stem as line %d" % stems[s])
                stems.setdefault(s, q["line"])
                stats["stems"].setdefault(s, set()).add((lid, kind))
                seen = {}
                for o in q["opts"]:
                    if not o["t"]:
                        rep.error(lid, "%s:%d" % (where, o["line"]), 8, "empty option")
                        continue
                    k = norm(o["t"])
                    if k in seen:
                        rep.error(lid, "%s:%d" % (where, o["line"]), 8, "option repeats line %d in the same question" % seen[k])
                    seen.setdefault(k, o["line"])
                if len(plain_text(q["why"] or "")) < 8:
                    rep.error(lid, qat, 9, "explanation '! ...' needs at least 8 characters of plain text, has %r" % (q["why"] or ""))
                right = [j for j, o in enumerate(q["opts"]) if o["ok"]]
                if len(right) == 1:
                    stats["positions"].append((lid, len(q["opts"]), right[0]))
                    lens = [len(plain_text(o["t"])) for o in q["opts"]]
                    stats["longest"].append(lens[right[0]] > max(l for j, l in enumerate(lens) if j != right[0]))
            quiz_k += 1
        elif f["lang"] == "lab":
            if f["section"] != "do":
                rep.error(lid, at, 4, "lab block outside 'Làm'")
            title = env = ""
            steps = 0
            for n, raw in f["lines"]:
                line = raw.strip()
                if line.startswith("title:"):
                    title = line[6:].strip()
                elif line.startswith("env:"):
                    env = line[4:].strip()
                elif re.match(r"^\d+\.(\s|$)", line):
                    steps += 1
                    if not re.sub(r"^\d+\.", "", line).strip():
                        rep.error(lid, "%s:%d" % (where, n), 11, "lab step without text")
                elif line.startswith("$ "):
                    cmd = line[2:].strip()
                    if SKIP_CMD_RE.match(cmd) or not rep.mine(lid):
                        continue
                    ok, msg = bash_ok(PLACEHOLDER_RE.sub("PLACEHOLDER", cmd), bash_cache)
                    if not ok:
                        rep.error(lid, "%s:%d" % (where, n), 12, "`$ %s` does not parse as bash: %s" % (cmd, msg[0]))
            if not title:
                rep.error(lid, at, 11, "lab block without 'title:'")
            if not env:
                rep.error(lid, at, 11, "lab block without 'env:'")
            if not steps:
                rep.error(lid, at, 11, "lab block without steps")
    if quiz_k == 0:
        rep.error(lid, where, 4, "no quiz block")
    elif n_questions < 3:
        rep.error(lid, where, 4, "%d quiz question(s); a lesson needs at least 3" % n_questions)

    # 5, 6, 7: front matter
    if meta.get("id") != path.stem:
        rep.error(lid, where, 5, "id %r must equal the file name '%s'" % (meta.get("id"), path.stem))
    if not meta.get("goals"):
        rep.error(lid, where, 5, "goals is empty")
    verified = B.iso_date(meta.get("verified"))
    if verified is None:
        rep.error(lid, where, 5, "verified %r is not a real YYYY-MM-DD date" % meta.get("verified"))
    elif verified > today:
        rep.error(lid, where, 5, "verified %s is in the future" % verified)
    if not meta.get("sources"):
        if kind != "checkpoint":
            rep.error(lid, where, 6, "sources is empty (only a checkpoint with prereq may have none)")
        elif not meta.get("prereq"):
            rep.error(lid, where, 6, "a checkpoint without sources needs a non-empty prereq")
    if meta.get("owner_team") not in owners:
        rep.error(lid, where, 7, "owner_team %r is not an id in owners.json" % meta.get("owner_team"))
    if meta.get("review_due"):
        due = B.iso_date(meta["review_due"])
        if due is None:
            rep.error(lid, where, 7, "review_due %r is not a real YYYY-MM-DD date" % meta["review_due"])
        elif verified is not None and due < verified:
            rep.error(lid, where, 7, "review_due %s is before verified %s" % (due, verified))
    until = B.iso_date(meta.get("valid_until"))
    if until is not None and until < today:
        rep.warn(where, "valid_until %s has passed; %s must confirm the fact" % (until, meta.get("fact_owner") or "its owner"))

    # 13, 14: whole file
    code_lines = {n for f in L["fences"] if f["lang"] not in B.BLOCKS for n, _ in f["lines"]}
    for n, line in enumerate(L["text"].split("\n"), 1):
        if n not in code_lines and MARKER_RE.search(line):
            rep.error(lid, "%s:%d" % (where, n), 13, "unfinished-work marker %s" % MARKER_RE.search(line).group(1))
        for name, rx in SECRETS:
            for m in rx.finditer(line):
                if name == "private IPv4 address" and m.group(1) in ALLOWED_IPS:
                    continue
                rep.error(lid, "%s:%d" % (where, n), 14, "looks like a %s: %s" % (name, m.group(0)[:24] + ("…" if len(m.group(0)) > 24 else "")))

    # 15, 16: Đọc thêm
    if "more" in have:
        found = False
        for n, line in L["more"]:
            if LINK_RE.search(line):
                found = True
            for code in CODE_RE.findall(line):
                if B.cite_info(code) is not None:
                    found = True
                elif PATHLIKE_RE.match(code) and not code.startswith(("http://", "https://")):
                    rep.error(lid, "%s:%d" % (where, n), 16, "`%s` looks like a file path but is not a checkable citation; "
                              "add its repo prefix (%s)" % (code, ", ".join(sorted(B.REPOS))))
        if not found:
            rep.error(lid, where, 15, "'Đọc thêm' has no #route / https:// link and no checkable citation")
    stats["answers"][lid] = [p for (l, _, p) in stats["positions"] if l == lid]
    stats["kinds"][lid] = kind
    return lid


def check_contract(rep, bundle_path):
    """Rule 17."""
    r = subprocess.run([sys.executable, str(ROOT / "build.py"), "--codeowners", "--dry"], capture_output=True, text=True)
    if r.returncode != 0:
        rep.error("", ".github/CODEOWNERS", 17, (r.stdout + r.stderr).strip().splitlines()[-1] if (r.stdout + r.stderr).strip() else "differs")
    schema = V.load_schema()
    for p in V.schema_problems(schema):
        rep.error("", "schema/bundle.v1.schema.json", 17, p)
    if bundle_path is not None:
        if not bundle_path.exists():
            rep.error("", rel(bundle_path), 17, "bundle not found; run python3 build.py --bundle")
        else:
            _, problems = V.validate_file(bundle_path)
            for p in problems[:30]:
                rep.error("", rel(bundle_path), 17, p)


def corpus_warnings(rep, stats):
    for lid, pos in sorted(stats["answers"].items()):
        if len(pos) >= 3 and len(set(pos)) == 1:
            rep.warn(lid, "all %d correct answers are option %s; reorder some options" % (len(pos), "ABCD"[pos[0]]))
    for stem, where in sorted(stats["stems"].items()):
        lessons = sorted({l for l, _ in where})
        if len(lessons) > 1 and not any(k == "checkpoint" for _, k in where):
            rep.warn(", ".join(lessons), "the same quiz stem in two lessons: %r" % stem[:80])
    total = len(stats["longest"])
    if total:
        three = [p for (_, n, p) in stats["positions"] if n == 3]
        spread = collections.Counter(three)
        print("quiz stats: %d questions; correct answer uniquely longest in %d (%.0f%%; ~33%% if random); "
              "3-option positions A %.0f%% / B %.0f%% / C %.0f%%" % (
                  total, sum(stats["longest"]), 100.0 * sum(stats["longest"]) / total,
                  *(100.0 * spread[i] / max(1, len(three)) for i in range(3))))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--content", default=str(ROOT / "content"), help="content folder (default: content/)")
    ap.add_argument("--only", default="", help="comma-separated lesson ids to report")
    ap.add_argument("--no-contract", action="store_true", help="skip rule 17 (CODEOWNERS, schema, bundle)")
    ap.add_argument("--bundle", default=None, help="bundle to validate in rule 17 (default: dist/bundle/bundle.v1.json if it exists)")
    ap.add_argument("--today", default=None, help="YYYY-MM-DD to use as today (tests)")
    a = ap.parse_args(argv)
    content = pathlib.Path(a.content).resolve()
    today = B.iso_date(a.today) if a.today else datetime.date.today()
    rep = Report([x.strip() for x in a.only.split(",") if x.strip()])
    owners = {o.get("id") for o in json.loads((content / "owners.json").read_text(encoding="utf-8"))}
    files = sorted((content / "lessons").rglob("*.md"))
    qids, bash_cache = {}, {}
    stats = {"stems": {}, "positions": [], "longest": [], "answers": {}, "kinds": {}}
    for path in files:
        check_lesson(parse_lesson(path), rep, owners, today, qids, bash_cache, stats)
    if not a.no_contract:
        default = ROOT / "dist" / "bundle" / "bundle.v1.json"
        bundle = pathlib.Path(a.bundle) if a.bundle else (default if default.exists() else None)
        check_contract(rep, bundle)
    corpus_warnings(rep, stats)
    for w in rep.warnings:
        print("WARN  " + w)
    for e in rep.errors:
        print("ERROR " + e)
    print("content test: %d lessons, %d $-lines parsed with bash -n, %d error(s), %d warning(s)%s" % (
        len(files), len(bash_cache), len(rep.errors), len(rep.warnings), "" if not a.no_contract else " (contract skipped)"))
    return 1 if rep.errors else 0


if __name__ == "__main__":
    sys.exit(main())
