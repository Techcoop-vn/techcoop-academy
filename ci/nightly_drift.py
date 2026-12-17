#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Nightly drift report: what in the lessons has gone stale, grouped by owner_team.

    python3 ci/nightly_drift.py --dry-run --repos ..                       print the report
    python3 ci/nightly_drift.py --repos .. --json-out drift.json --md-out drift.md
    python3 ci/nightly_drift.py --repos .. --create-issues --issue-repo Techcoop-vn/techcoop-academy

Finds:
- broken citations and unknown `make` targets (runs `build.py --check --dry --repos DIR`; repos that are not
  cloned under DIR are listed as not checked, never as broken)
- review_due passed (explicit, or derived as min(verified + 90 days, valid_until))
- valid_until passed (a dated policy fact its fact_owner must confirm)

The report is grouped by owner_team from content/owners.json, one section (and with --create-issues one GitHub
issue) per team. --dry-run is the default; issues are created only when --create-issues is passed, through the
`gh` CLI. The findings name internal hosts, private-repo paths and policy facts, so --create-issues first asks
GitHub for the issue repo's visibility and refuses (exit 2) a public repo, or one whose visibility it cannot read,
unless --allow-public-repo is also given. A drift report is information, so the exit code is 0 even with findings
unless --strict is given.
Standard library only.
"""
import argparse
import datetime
import json
import pathlib
import re
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build as B  # noqa: E402

KINDS = {
    "broken_citation": "Citation trỏ tới file hoặc dòng không còn",
    "unknown_make_target": "Lệnh make không còn là target",
    "review_due_passed": "Quá hạn rà lại (review_due)",
    "valid_until_passed": "Dữ kiện chính sách đã hết hiệu lực (valid_until)",
    "build_error": "Lỗi khi build",
}


def run_check(repos):
    """Run build.py --check --dry; return (citation summary, make summary, [(kind, lesson_id, message)], returncode)."""
    r = subprocess.run([sys.executable, str(ROOT / "build.py"), "--check", "--dry", "--repos", str(repos)],
                       capture_output=True, text=True)
    cite_line = make_line = ""
    found = []
    for line in r.stdout.splitlines():
        if line.startswith("citations:"):
            cite_line = line
        elif line.startswith("make targets:"):
            make_line = line
        elif line.startswith("ERROR "):
            body = line[6:]
            m = re.match(r"^(citation|command): ([a-z0-9-]+): (.*)$", body)
            if m:
                found.append(("broken_citation" if m.group(1) == "citation" else "unknown_make_target", m.group(2), m.group(3)))
                continue
            m = re.match(r"^content/lessons/[^/]+/([a-z0-9-]+)\.md: (.*)$", body)
            found.append(("build_error", m.group(1) if m else None, m.group(2) if m else body))
    return cite_line, make_line, found, r.returncode


def lesson_index():
    """id -> {owner_team, review_due, review_due_source, valid_until, fact_owner, file, title} from front matter."""
    saved = (list(B.errors), list(B.warnings), list(B.citations))
    lessons = B.load_lessons()
    B.errors[:], B.warnings[:], B.citations[:] = saved
    return {lid: {"owner_team": l["owner_team"] or "unassigned", "review_due": l["review_due"],
                  "review_due_source": l["review_due_source"], "valid_until": l["valid_until"],
                  "fact_owner": l["fact_owner"], "file": l["_file"], "title": str(l["title"])}
            for lid, l in lessons.items()}


def collect(repos, today, run_citations=True):
    index = lesson_index()
    owners = {o["id"]: o for o in json.loads((ROOT / "content" / "owners.json").read_text(encoding="utf-8"))}
    findings = []
    cite_line, make_line = "citations: not checked (--no-citations)", "make targets: not checked (--no-citations)"
    check_rc = 0
    if run_citations:
        cite_line, make_line, found, check_rc = run_check(repos)
        for kind, lid, msg in found:
            findings.append({"kind": kind, "lesson": lid, "message": msg})
    for lid, l in sorted(index.items()):
        due = B.iso_date(l["review_due"])
        if due is not None and due < today:
            findings.append({"kind": "review_due_passed", "lesson": lid,
                             "message": "review_due %s (%s) passed %d day(s) ago" % (due, l["review_due_source"], (today - due).days)})
        until = B.iso_date(l["valid_until"])
        if until is not None and until < today:
            findings.append({"kind": "valid_until_passed", "lesson": lid,
                             "message": "valid_until %s passed %d day(s) ago; %s must confirm or replace the fact" % (
                                 until, (today - until).days, l["fact_owner"] or "the fact owner")})
    teams = {}
    for f in findings:
        info = index.get(f["lesson"] or "", {})
        team = info.get("owner_team") or "unassigned"
        f["owner_team"] = team
        f["file"] = info.get("file")
        f["title"] = info.get("title")
        t = teams.setdefault(team, {"owner_team": team, "name": (owners.get(team) or {}).get("name", team),
                                    "status": (owners.get(team) or {}).get("status", "unknown"),
                                    "reviewers": (owners.get(team) or {}).get("academy_reviewers") or [],
                                    "findings": []})
        t["findings"].append(f)
    for t in teams.values():
        t["findings"].sort(key=lambda f: (list(KINDS).index(f["kind"]), f["lesson"] or "", f["message"]))
        t["counts"] = {k: sum(1 for f in t["findings"] if f["kind"] == k) for k in KINDS if any(f["kind"] == k for f in t["findings"])}
    return {
        "generated_for": today.isoformat(),
        "repos": str(repos),
        "citations": cite_line,
        "make_targets": make_line,
        "check_returncode": check_rc,
        "total": len(findings),
        "counts": {k: sum(1 for f in findings if f["kind"] == k) for k in KINDS},
        "teams": [teams[k] for k in sorted(teams)],
    }


def team_markdown(t, report):
    lines = ["### %s (`%s`)" % (t["name"], t["owner_team"]), ""]
    if t["reviewers"]:
        lines.append("Reviewers: %s" % " ".join(t["reviewers"]))
    else:
        lines.append("Team status `%s`: no academy reviewer has opted in yet; the fallback owner in `.github/CODEOWNERS` triages." % t["status"])
    lines += ["", "| Loại | Bài | Chi tiết |", "|---|---|---|"]
    for f in t["findings"]:
        where = "`%s`" % f["lesson"] if f["lesson"] else "(chung)"
        lines.append("| %s | %s | %s |" % (KINDS[f["kind"]], where, f["message"].replace("|", "\\|")))
    lines.append("")
    return "\n".join(lines)


def markdown(report):
    lines = ["# Academy drift report %s" % report["generated_for"], "",
             "- %s" % report["citations"], "- %s" % report["make_targets"],
             "- %d finding(s): %s" % (report["total"], ", ".join("%s %d" % (k, v) for k, v in report["counts"].items() if v) or "none"),
             ""]
    if not report["teams"]:
        lines.append("Nothing drifted.")
    for t in report["teams"]:
        lines.append(team_markdown(t, report))
    return "\n".join(lines).rstrip() + "\n"


def repo_visibility(repo):
    """'PUBLIC', 'PRIVATE' or 'INTERNAL' from gh, or None when gh cannot tell (not installed, no access)."""
    try:
        r = subprocess.run(["gh", "repo", "view", repo, "--json", "visibility", "--jq", ".visibility"],
                           capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError):
        return None
    value = r.stdout.strip().upper()
    return value if r.returncode == 0 and value in ("PUBLIC", "PRIVATE", "INTERNAL") else None


def issue_repo_problem(repo, allow_public, visibility=repo_visibility):
    """Why issues must not be opened in repo, or None. Fails closed: an unknown visibility counts as public."""
    if allow_public:
        return None
    seen = visibility(repo)
    if seen in ("PRIVATE", "INTERNAL"):
        return None
    what = "is public" if seen == "PUBLIC" else "has a visibility gh could not read"
    return ("--issue-repo %s %s; drift issues would expose internal findings. Use a private repo, or pass "
            "--allow-public-repo if that is intended" % (repo, what))


def create_issues(report, repo):
    """One issue per team with findings, through gh. Returns the number of failures."""
    failed = 0
    for t in report["teams"]:
        title = "Academy drift %s: %s (%d)" % (report["generated_for"], t["owner_team"], len(t["findings"]))
        body = "Generated by `ci/nightly_drift.py`.\n\n" + team_markdown(t, report)
        with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False, encoding="utf-8") as fh:
            fh.write(body)
        r = subprocess.run(["gh", "issue", "create", "--repo", repo, "--title", title, "--body-file", fh.name],
                           capture_output=True, text=True)
        pathlib.Path(fh.name).unlink()
        if r.returncode == 0:
            print("issue created for %s: %s" % (t["owner_team"], r.stdout.strip()))
        else:
            failed += 1
            print("ERROR gh issue create for %s failed: %s" % (t["owner_team"], (r.stderr or r.stdout).strip()))
    return failed


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repos", default=str(ROOT.parent), help="folder holding tc-api/, techcoop-architecture/, datawarehouse/ ...")
    ap.add_argument("--json-out", default=None, help="write the structured report here")
    ap.add_argument("--md-out", default=None, help="write the Markdown report here")
    ap.add_argument("--dry-run", action="store_true", help="report only (the default); never creates issues")
    ap.add_argument("--create-issues", action="store_true", help="open one GitHub issue per team with findings via gh")
    ap.add_argument("--issue-repo", default="Techcoop-vn/techcoop-academy", help="repo for --create-issues")
    ap.add_argument("--allow-public-repo", action="store_true",
                    help="let --create-issues write to a public repo (refused by default)")
    ap.add_argument("--no-citations", action="store_true", help="skip build.py --check (dates only)")
    ap.add_argument("--strict", action="store_true", help="exit 1 when there is any finding")
    ap.add_argument("--today", default=None, help="YYYY-MM-DD to use as today (tests)")
    a = ap.parse_args(argv)
    if a.dry_run and a.create_issues:
        print("ERROR --dry-run and --create-issues exclude each other")
        return 2
    if a.create_issues:
        problem = issue_repo_problem(a.issue_repo, a.allow_public_repo)
        if problem:
            print("ERROR " + problem)
            return 2
    today = B.iso_date(a.today) if a.today else datetime.date.today()
    if today is None:
        print("ERROR --today must be YYYY-MM-DD")
        return 2
    report = collect(pathlib.Path(a.repos).resolve(), today, not a.no_citations)
    md = markdown(report)
    for path, text in ((a.json_out, json.dumps(report, ensure_ascii=False, indent=2) + "\n"), (a.md_out, md)):
        if path:
            pathlib.Path(path).parent.mkdir(parents=True, exist_ok=True)
            pathlib.Path(path).write_text(text, encoding="utf-8")
    print(md)
    if report["check_returncode"] not in (0, 1):
        print("ERROR build.py --check crashed (exit %d)" % report["check_returncode"])
        return 2
    if a.create_issues and create_issues(report, a.issue_repo):
        return 2
    if not a.create_issues:
        print("dry run: no issues created (pass --create-issues to open one per team)")
    return 1 if a.strict and report["total"] else 0


if __name__ == "__main__":
    sys.exit(main())
