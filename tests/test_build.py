# -*- coding: utf-8 -*-
"""Tests for build.py --bundle, schema/validate_bundle.py and the ci/ scripts.

    python3 -m unittest discover -s tests

Builds once into a temporary folder (never touches dist/), and runs every negative case on a temporary copy of
content/. Standard library only.
"""
import copy
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "schema"))
import build as B  # noqa: E402
import validate_bundle as V  # noqa: E402

PY = sys.executable


def run(*args, cwd=ROOT):
    return subprocess.run([PY] + [str(a) for a in args], cwd=str(cwd), capture_output=True, text=True)


class BundleBuild(unittest.TestCase):
    """One real build with --bundle into a temporary dist/."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = pathlib.Path(tempfile.mkdtemp(prefix="academy-test-"))
        cls.dist = cls.tmp / "dist"
        cls.build = run("build.py", "--bundle", "--dist", cls.dist)
        folder = cls.dist / "bundle"
        cls.bundle_path = folder / "bundle.v1.json"
        cls.spike_path = folder / "spike-sample.v1.json"
        cls.manifest_path = folder / "manifest.v1.json"
        cls.bundle = json.loads(cls.bundle_path.read_text(encoding="utf-8")) if cls.bundle_path.exists() else None
        cls.spike = json.loads(cls.spike_path.read_text(encoding="utf-8")) if cls.spike_path.exists() else None
        cls.manifest = json.loads(cls.manifest_path.read_text(encoding="utf-8")) if cls.manifest_path.exists() else None
        cls.schema = V.load_schema()

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(str(cls.tmp), ignore_errors=True)

    def lesson(self, lid, bundle=None):
        return next(l for l in (bundle or self.bundle)["lessons"] if l["id"] == lid)

    # ------------------------------------------------------------------ build output

    def test_build_succeeds_and_writes_three_files(self):
        self.assertEqual(self.build.returncode, 0, self.build.stdout + self.build.stderr)
        for p in (self.bundle_path, self.spike_path, self.manifest_path, self.dist / "data" / "content.json"):
            self.assertTrue(p.exists(), p)

    def test_top_level_shape(self):
        b = self.bundle
        self.assertEqual(b["schema_version"], "1.1")
        self.assertEqual(B.SCHEMA_VERSION, V.SCHEMA_VERSION, "build.py and the validator describe the same schema")
        for doc in (self.spike, self.manifest):
            self.assertEqual(doc["schema_version"], "1.1")
        self.assertRegex(b["bundle_version"], r"^\d{4}\.\d{2}\.\d{2}-[0-9a-f]{7}$")
        self.assertRegex(b["git_commit"], r"^[0-9a-f]{40}$")
        self.assertTrue(b["bundle_version"].endswith(b["git_commit"][:7]))
        self.assertFalse(b["partial"])
        self.assertEqual(set(b["counts"]), {"lessons", "scenes", "questions", "lab_steps", "glossary"})
        self.assertEqual(b["counts"]["lessons"], len(b["lessons"]))
        self.assertEqual(len(b["answer_keys"]), b["counts"]["questions"])

    def test_content_hash_ignores_provenance_only(self):
        b = copy.deepcopy(self.bundle)
        self.assertEqual(B.bundle_hash(b), b["content_hash"])
        b["built_at"], b["git_commit"], b["bundle_version"] = "2000-01-01T00:00:00+00:00", "f" * 40, "2000.01.01-fffffff"
        self.assertEqual(B.bundle_hash(b), self.bundle["content_hash"])
        b["lessons"][0]["title"] += "!"
        self.assertNotEqual(B.bundle_hash(b), self.bundle["content_hash"])

    def test_content_json_carries_the_hash(self):
        data = json.loads((self.dist / "data" / "content.json").read_text(encoding="utf-8"))
        self.assertEqual(data["meta"]["contentHash"], self.bundle["content_hash"])
        self.assertEqual(data["meta"]["bundleVersion"], self.bundle["bundle_version"])
        self.assertFalse([k for l in data["lessons"] for k in l if k.startswith("_")], "private keys leaked into content.json")

    def test_content_json_feeds_the_static_app(self):
        """The app reads lens, governance fields, question ids and normalized predicts from content.json."""
        data = json.loads((self.dist / "data" / "content.json").read_text(encoding="utf-8"))
        lessons = {l["id"]: l for l in data["lessons"]}
        self.assertIsInstance(lessons["flow-am-day-story"]["lens"], dict)
        self.assertIn("pm", lessons["flow-am-day-story"]["lens"])
        self.assertIsNone(lessons["flow-tc-outbox"]["lens"])
        for l in data["lessons"]:
            for k in ("owner_team", "verified", "review_due", "fact_owner", "valid_until"):
                self.assertIn(k, l, "%s lacks %s" % (l["id"], k))
            for b in l["blocks"]:
                if b["type"] == "quiz":
                    self.assertTrue(all(q.get("question_id") for q in b["qs"]), l["id"])
        predicts = [s["predict"] for sc in data["scenes"].values() for s in sc["steps"] if s.get("predict")]
        self.assertTrue(predicts)
        for p in predicts:
            self.assertIn(p["kind"], ("choice", "number"))
            if p["kind"] == "choice":
                self.assertTrue(0 <= p["answer"] < len(p["options"]))
            else:
                self.assertTrue(p["answer"])
        self.assertTrue(any(p["kind"] == "number" for p in predicts))

    def test_manifest_matches_bundle(self):
        m = self.manifest
        for k in ("schema_version", "bundle_version", "git_commit", "built_at", "content_hash", "counts"):
            self.assertEqual(m[k], self.bundle[k], k)
        self.assertEqual([(x["id"], x["content_hash"]) for x in m["lessons"]],
                         [(l["id"], l["content_hash"]) for l in self.bundle["lessons"]])

    def test_lesson_fields_and_order(self):
        l = self.lesson("flow-tc-outbox")
        expected = {"id", "part", "order", "title", "summary", "level", "kind", "minutes", "roles", "prereq", "recommended",
                    "optional", "audience", "access", "parallel_from", "lens", "role_prereq", "goals_html", "owner_team",
                    "fact_owner", "verified", "review_due", "review_due_source", "valid_until", "valid_from", "sources",
                    "citations", "scene_id", "sections", "blocks", "text", "content_hash"}
        self.assertEqual(set(l), expected)
        self.assertEqual(l["part"], "r1")
        self.assertEqual([s["key"] for s in l["sections"]], ["warmup", "learn", "do", "quiz", "more"])
        self.assertEqual(l["content_hash"], B.lesson_hash(l))
        self.assertEqual([x["order"] for x in self.bundle["lessons"]], list(range(1, len(self.bundle["lessons"]) + 1)))
        cites = [(c["repo"], c["path"], c["line"]) for c in l["citations"]]
        self.assertEqual(len(cites), len(set(cites)), "citations are deduplicated")
        self.assertTrue(all(s.get("url") for s in l["sources"]))
        lens = self.lesson("flow-am-day-story")
        self.assertEqual(lens["scene_id"], "am-day-system")
        self.assertIsInstance(lens["lens"], dict)

    def test_quiz_ids_and_no_answer_in_lesson(self):
        l = self.lesson("flow-tc-outbox")
        quiz_blocks = [(n, b) for n, b in enumerate(l["blocks"]) if b["type"] == "quiz"]
        self.assertTrue(quiz_blocks)
        for k, (n, b) in enumerate(quiz_blocks):
            for i, q in enumerate(b["questions"]):
                self.assertEqual(q["question_id"], "flow-tc-outbox:quiz%d:%d" % (k, i))
                self.assertEqual(q["legacy_key"], "flow-tc-outbox#%d.%d" % (n, i))
                self.assertRegex(q["stem_hash"], r"^sha1:[0-9a-f]{10}$")
                self.assertEqual([o["option_id"] for o in q["options"]], list("abcd"[:len(q["options"])]))
                self.assertTrue(all(set(o) == {"option_id", "html"} for o in q["options"]))
                key = self.bundle["answer_keys"][q["question_id"]]
                self.assertIn(key["correct"], [o["option_id"] for o in q["options"]])
                self.assertTrue(key["explanation_html"])
        blob = json.dumps(self.bundle["lessons"], ensure_ascii=False)
        self.assertNotIn('"ok":', blob)
        self.assertNotIn('"why":', blob)

    def test_lab_and_check_ids(self):
        l = self.lesson("flow-tc-outbox")
        for t, id_key, legacy in (("lab", "step_id", "lab"), ("check", "item_id", "ck")):
            blocks = [(n, b) for n, b in enumerate(l["blocks"]) if b["type"] == t]
            self.assertTrue(blocks, t)
            for k, (n, b) in enumerate(blocks):
                for i, row in enumerate(b["steps"] if t == "lab" else b["items"]):
                    self.assertEqual(row[id_key], "flow-tc-outbox:%s%d:%d" % (t, k, i))
                    self.assertEqual(row["legacy_key"], "flow-tc-outbox#%s%d.%d" % (legacy, n, i))

    def test_placeholders_point_at_blocks(self):
        l = self.lesson("flow-tc-outbox")
        html = "".join(s["html"] for s in l["sections"])
        found = [(t, int(n)) for t, n in re.findall(r'<div class="blk blk-([a-z]+)" data-blk="(\d+)"></div>', html)]
        self.assertEqual(found, [(b["type"], n) for n, b in enumerate(l["blocks"])])

    def test_scene_two_layers_and_predict(self):
        scenes = {s["id"]: s for s in self.bundle["scenes"]}
        am = scenes["am-day-system"]
        self.assertIn("<code>", am["steps"][1]["code"])
        self.assertIsInstance(am["steps"][1]["user_sees"], str)
        p = am["steps"][9]["predict"]
        self.assertEqual(p["predict_id"], "scene:am-day-system:s9")
        self.assertEqual(p["kind"], "choice")
        self.assertTrue(0 <= p["answer"] < len(p["options"]))
        self.assertTrue(p["question"] and p["explain"])
        number = [st["predict"] for st in scenes["working-capital"]["steps"] if st.get("predict")]
        self.assertEqual(number[0]["kind"], "number")
        self.assertEqual(number[0]["answer"], "57")

    def test_milestones_from_plan(self):
        """Schema 1.1: plan.json meta.milestones at the top, roles[].branch.milestones lifted onto each role."""
        plan = json.loads((ROOT / "content" / "plan.json").read_text(encoding="utf-8"))
        self.assertEqual(self.bundle["milestones"], plan["meta"]["milestones"])
        self.assertEqual(self.bundle["milestones"]["day90"], "capstone-<role>")
        roles = {r["id"]: r for r in self.bundle["roles"]}
        self.assertEqual(set(roles), {r["id"] for r in plan["roles"]})
        lesson_ids = {l["id"] for l in self.bundle["lessons"]}
        for r in plan["roles"]:
            self.assertEqual(roles[r["id"]]["milestones"], r["branch"]["milestones"], r["id"])
            self.assertEqual(roles[r["id"]]["branch"], r["branch"], "branch stays as plan.json has it")
            self.assertEqual(set(roles[r["id"]]["milestones"]), {"day30", "day60", "day90"})
            self.assertTrue(set(sum(roles[r["id"]]["milestones"].values(), [])) <= lesson_ids, r["id"])
        self.assertEqual(self.spike["milestones"], self.bundle["milestones"])
        for r in self.spike["roles"]:
            self.assertEqual(r, roles[r["id"]], "spike roles are the full bundle's roles")
            self.assertIn("milestones", r)
        data = json.loads((self.dist / "data" / "content.json").read_text(encoding="utf-8"))
        self.assertFalse([r for r in data["curriculum"]["roles"] if "milestones" in r],
                         "the bundle's role copy never leaks into the web app's plan")

    def test_spike_sample(self):
        s = self.spike
        self.assertTrue(s["partial"])
        self.assertEqual(sorted(l["id"] for l in s["lessons"]), sorted(B.SPIKE_LESSONS))
        self.assertEqual([x["id"] for x in s["scenes"]], ["am-day-system"])
        self.assertEqual({o["id"] for o in s["owners"]}, {l["owner_team"] for l in s["lessons"]})
        self.assertEqual({p["id"] for p in s["parts"]}, {l["part"] for l in s["lessons"]})
        qids = {q["question_id"] for l in s["lessons"] for b in l["blocks"] if b["type"] == "quiz" for q in b["questions"]}
        self.assertEqual(set(s["answer_keys"]), qids)
        for l in s["lessons"]:
            self.assertEqual(l, self.lesson(l["id"]), "spike lessons are the real lessons, unchanged")
        self.assertEqual(s["answer_keys"], {k: v for k, v in self.bundle["answer_keys"].items() if k in qids})

    # ------------------------------------------------------------------ validator

    def test_validator_accepts_bundle_and_spike(self):
        for path in (self.bundle_path, self.spike_path):
            r = run("schema/validate_bundle.py", path)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertIn(": OK", r.stdout)

    def test_validator_rejects_tampered_hash(self):
        b = copy.deepcopy(self.bundle)
        b["content_hash"] = "sha256:" + "0" * 64
        self.assertTrue(any("content_hash" in p for p in V.validate_bundle(b, self.schema)))
        b = copy.deepcopy(self.bundle)
        b["lessons"][3]["summary"] += " (edited)"
        problems = V.validate_bundle(b, self.schema)
        self.assertTrue(any(p.startswith("lesson %s: content_hash" % b["lessons"][3]["id"]) for p in problems), problems)

    def test_validator_rejects_missing_required_key(self):
        b = copy.deepcopy(self.bundle)
        del b["lessons"][0]["owner_team"]
        self.assertIn("$.lessons[0]: missing required key 'owner_team'", V.validate_bundle(b, self.schema))
        b = copy.deepcopy(self.bundle)
        del b["answer_keys"]
        self.assertIn("$: missing required key 'answer_keys'", V.validate_bundle(b, self.schema))

    def test_validator_rejects_unknown_owner_team(self):
        b = copy.deepcopy(self.bundle)
        b["lessons"][0]["owner_team"] = "no-such-team"
        b["lessons"][0]["content_hash"] = B.lesson_hash(b["lessons"][0])
        b["content_hash"] = B.bundle_hash(b)
        problems = V.validate_bundle(b, self.schema)
        self.assertEqual(problems, ["lesson %s: owner_team 'no-such-team' is not in owners[]" % b["lessons"][0]["id"]])

    def test_validator_rejects_answer_in_lesson_and_dangling_refs(self):
        b = copy.deepcopy(self.bundle)
        l = self.lesson("flow-tc-outbox", b)
        next(x for x in l["blocks"] if x["type"] == "quiz")["questions"][0]["options"][0]["ok"] = True
        self.assertTrue(any(p.endswith(".ok: unexpected key") for p in V.validate_bundle(b, self.schema)))
        b = copy.deepcopy(self.spike)
        b["partial"] = False
        b["content_hash"] = B.bundle_hash(b)
        self.assertTrue(any("prereq" in p for p in V.validate_bundle(b, self.schema)))

    def resealed(self, b):
        b["content_hash"] = B.bundle_hash(b)
        return b

    def test_validator_reads_schema_versions(self):
        """1.0 without milestones still validates; milestones need 1.1; a newer minor or another major is refused."""
        b = copy.deepcopy(self.bundle)
        b["schema_version"] = "1.0"
        del b["milestones"]
        for r in b["roles"]:
            r.pop("milestones", None)
        self.assertEqual(V.validate_bundle(self.resealed(b), self.schema), [])
        b = copy.deepcopy(self.bundle)
        b["schema_version"] = "1.0"
        self.assertIn("schema_version 1.0: milestones need schema_version 1.1 or later",
                      V.validate_bundle(self.resealed(b), self.schema))
        b["schema_version"] = "1.2"
        problems = V.validate_bundle(self.resealed(b), self.schema)
        self.assertTrue(any("1.2 is newer than this validator (1.1)" in p for p in problems), problems)
        b["schema_version"] = "2.0"
        self.assertTrue(any("$.schema_version" in p for p in V.validate_bundle(self.resealed(b), self.schema)))

    def test_validator_checks_milestones(self):
        b = copy.deepcopy(self.bundle)
        b["milestones"]["day120"] = "cp-day60"
        self.assertIn("$.milestones.day120: unexpected key", V.validate_bundle(self.resealed(b), self.schema))
        b = copy.deepcopy(self.bundle)
        b["milestones"]["day30"] = "Cp Day30"
        self.assertTrue(any(p.startswith("$.milestones.day30:") for p in V.validate_bundle(self.resealed(b), self.schema)))
        b = copy.deepcopy(self.bundle)
        b["milestones"]["day30"] = "no-such-lesson"
        self.assertEqual(V.validate_bundle(self.resealed(b), self.schema),
                         ["milestones.day30 'no-such-lesson' is not a lesson in this bundle"])
        b = copy.deepcopy(self.bundle)
        role = b["roles"][0]
        role["milestones"]["day30"] = role["milestones"]["day30"] + ["no-such-lesson"]
        role["branch"]["milestones"]["day30"] = list(role["milestones"]["day30"])
        self.assertEqual(V.validate_bundle(self.resealed(b), self.schema),
                         ["role %s: milestones.day30 'no-such-lesson' is not a lesson in this bundle" % role["id"]])
        b = copy.deepcopy(self.bundle)
        b["roles"][0]["milestones"]["day60"] = []
        self.assertEqual(V.validate_bundle(self.resealed(b), self.schema),
                         ["role %s: milestones differ from branch.milestones" % b["roles"][0]["id"]])
        s = copy.deepcopy(self.spike)
        self.assertFalse(set(sum(s["roles"][0]["milestones"].values(), [])) <= {l["id"] for l in s["lessons"]},
                         "the spike sample really holds milestone refs to absent lessons")
        self.assertEqual(V.validate_bundle(s, self.schema), [], "partial: dangling milestone refs are tolerated")

    def test_validator_rejects_unsupported_schema_keyword(self):
        schema = copy.deepcopy(self.schema)
        schema["$defs"]["lesson"]["properties"]["title"]["maxLength"] = 200
        problems = V.validate_bundle(self.bundle, schema)
        self.assertTrue(problems and all(p.startswith("schema: ") for p in problems))
        self.assertIn("unsupported keyword 'maxLength'", problems[0])
        path = self.tmp / "bad.schema.json"
        path.write_text(json.dumps(schema), encoding="utf-8")
        r = run("schema/validate_bundle.py", "--schema", path, self.spike_path)
        self.assertEqual(r.returncode, 1)

    def test_schema_uses_only_supported_keywords_and_matches_build(self):
        self.assertEqual(V.schema_keyword_problems(self.schema), [])
        self.assertEqual(V.ref_problems(self.schema, self.schema), [])
        self.assertEqual(V.enum_sync_problems(self.schema), [])
        defs = self.schema["$defs"]
        self.assertEqual(defs["kind"]["enum"], B.KINDS)
        self.assertEqual(defs["level"]["enum"], B.LEVELS)
        self.assertEqual(set(defs["sceneTag"]["enum"]), B.SCENE_TAGS)
        self.assertEqual(set(defs["flowKind"]["enum"]), B.FLOW_KINDS)
        self.assertEqual(set(defs["icon"]["enum"]), B.ICONS)
        self.assertEqual(defs["blockType"]["enum"], list(B.BLOCKS))
        drift = V.enum_sync_problems(self.schema, dict(V.load_build_constants(), KINDS=B.KINDS + ["podcast"]))
        self.assertEqual(len(drift), 1)

    # ------------------------------------------------------------------ push_bundle

    def test_push_bundle_dry_run(self):
        r = run("ci/push_bundle.py", "--dry-run", "--bundle", self.bundle_path)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("X-Academy-Content-Hash %s" % self.bundle["content_hash"], r.stdout)
        self.assertIn("to https://people.techcoop.dev/api/method/techcoop_frappe.techcoop_academy.api.import_release", r.stdout)
        r = run("ci/push_bundle.py", "--dry-run", "--bundle", self.bundle_path, "--site", "https://example.test",
                "--endpoint", "techcoop_frappe.academy.api.import_release")
        self.assertIn("https://example.test/api/method/techcoop_frappe.academy.api.import_release", r.stdout)

    def test_push_bundle_refuses_tampered_or_partial_bundle(self):
        b = copy.deepcopy(self.bundle)
        b["lessons"][0]["title"] = "tampered"
        path = self.tmp / "tampered.json"
        path.write_text(json.dumps(b, ensure_ascii=False), encoding="utf-8")
        r = run("ci/push_bundle.py", "--dry-run", "--bundle", path)
        self.assertEqual(r.returncode, 1, r.stdout)
        self.assertIn("not pushed", r.stdout)
        r = run("ci/push_bundle.py", "--dry-run", "--bundle", self.spike_path)
        self.assertEqual(r.returncode, 1, r.stdout)
        r = run("ci/push_bundle.py", "--dry-run", "--bundle", self.bundle_path, "--site", "http://people.example")
        self.assertEqual(r.returncode, 2, r.stdout)

    def test_push_bundle_reads_frappe_errors(self):
        sys.path.insert(0, str(ROOT / "ci"))
        try:
            import push_bundle as P
        finally:
            sys.path.pop(0)
        self.assertIsNone(P.frappe_error({"message": {"status": "Imported"}}))
        self.assertIn("exc_type", P.frappe_error({"exc_type": "ValidationError", "exception": "bad"}))
        self.assertIn("rejected", P.frappe_error({"message": {"status": "Rejected", "errors": ["x"]}}))

    # ------------------------------------------------------------------ Gate 5 on the live corpus

    def test_content_test_passes_on_corpus(self):
        r = run("ci/content_test.py", "--bundle", self.bundle_path)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn(" 0 error(s)", r.stdout)
        self.assertIn("first-real-ticket: all 3 correct answers are option B", r.stdout)
        self.assertIn("credit-layers-story.md: valid_until 2026-09-15 has passed", r.stdout)


class ContentTestCatchesBugs(unittest.TestCase):
    """Each injected bug in a copy of content/ is reported with its rule number."""

    LESSON = "r1/flow-tc-outbox.md"
    LID = "flow-tc-outbox"

    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp(prefix="academy-gate5-"))
        self.content = self.tmp / "content"
        shutil.copytree(str(ROOT / "content"), str(self.content))
        self.path = self.content / "lessons" / self.LESSON
        self.text = self.path.read_text(encoding="utf-8")

    def tearDown(self):
        shutil.rmtree(str(self.tmp), ignore_errors=True)

    def gate5(self, text):
        self.path.write_text(text, encoding="utf-8")
        return run("ci/content_test.py", "--content", self.content, "--only", self.LID, "--no-contract")

    def assertCaught(self, text, rule):
        self.assertNotEqual(text, self.text, "the mutation did not change the lesson")
        r = self.gate5(text)
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        lines = [x for x in r.stdout.splitlines() if x.startswith("ERROR ") and "[R%d]" % rule in x]
        self.assertTrue(lines, "rule %d did not fire:\n%s" % (rule, r.stdout))
        self.assertTrue(all(self.LESSON in x for x in lines), lines)
        return r.stdout

    def test_clean_copy_passes(self):
        r = self.gate5(self.text)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_non_canonical_h2(self):
        self.assertCaught(self.text.replace("\n## Hiểu\n", "\n## Kiến thức nền\n", 1), 1)

    def test_swapped_sections(self):
        swapped = self.text.replace("\n## Khởi động\n", "\n## @@\n", 1).replace("\n## Hiểu\n", "\n## Khởi động\n", 1)
        self.assertCaught(swapped.replace("\n## @@\n", "\n## Hiểu\n", 1), 2)

    def test_duplicate_quiz_option(self):
        start = self.text.index("```quiz\n")
        m = re.compile(r"^- .+$", re.M).search(self.text, start)
        bad = self.text[:m.end()] + "\n" + m.group(0) + self.text[m.end():]
        self.assertCaught(bad, 8)

    def test_unterminated_quote_in_lab_command(self):
        start = self.text.index("```lab\n")
        m = re.compile(r"^\$ .+$", re.M).search(self.text, start)
        bad = self.text[:m.end()] + '\n$ echo "unterminated' + self.text[m.end():]
        self.assertCaught(bad, 12)

    def test_todo_marker(self):
        self.assertCaught(self.text.replace("\n## Đọc thêm\n", "\nTODO: viết nốt phần này.\n\n## Đọc thêm\n", 1), 13)

    def test_github_token(self):
        token = "gh" + "p_" + "aB3dE5fG7h" * 4  # built at runtime so no token-shaped literal sits in the repo
        self.assertCaught(self.text.replace("\n## Đọc thêm\n", "\nexport GH_TOKEN=%s\n\n## Đọc thêm\n" % token, 1), 14)

    def test_missing_sources(self):
        bad = re.sub(r"^sources:\n(  - .*\n)+", "", self.text, count=1, flags=re.M)
        self.assertCaught(bad, 6)

    def test_one_word_explanation(self):
        start = self.text.index("```quiz\n")
        m = re.compile(r"^! .+$", re.M).search(self.text, start)
        self.assertCaught(self.text[:m.start()] + "! Đúng." + self.text[m.end():], 9)

    def test_unprefixed_path_in_more(self):
        bad = self.text.replace("\n## Đọc thêm\n", "\n## Đọc thêm\n\n- `anchor-mobile/README.md`: thiếu tiền tố repo.\n", 1)
        self.assertCaught(bad, 16)


class DriftAndOwners(unittest.TestCase):

    def test_nightly_drift_groups_by_owner(self):
        tmp = pathlib.Path(tempfile.mkdtemp(prefix="academy-drift-"))
        try:
            out_json, out_md = tmp / "drift.json", tmp / "drift.md"
            r = run("ci/nightly_drift.py", "--dry-run", "--repos", tmp, "--today", "2026-12-17",
                    "--json-out", out_json, "--md-out", out_md)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            report = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertEqual(report["generated_for"], "2026-12-17")
            self.assertEqual(report["check_returncode"], 0)
            teams = {t["owner_team"]: t for t in report["teams"]}
            owner = B.parse_front_matter((ROOT / "content/lessons/m4/credit-layers-story.md").read_text(encoding="utf-8"), "x")[0]["owner_team"]
            found = [f for f in teams[owner]["findings"] if f["lesson"] == "credit-layers-story"]
            self.assertIn("valid_until_passed", [f["kind"] for f in found])
            for t in report["teams"]:
                self.assertTrue(all(f["owner_team"] == t["owner_team"] for f in t["findings"]))
            self.assertIn("credit-layers-story", out_md.read_text(encoding="utf-8"))
            self.assertIn("dry run: no issues created", r.stdout)
            r = run("ci/nightly_drift.py", "--dry-run", "--create-issues", "--repos", tmp)
            self.assertEqual(r.returncode, 2)
        finally:
            shutil.rmtree(str(tmp), ignore_errors=True)

    def test_create_issues_refuses_public_repo(self):
        sys.path.insert(0, str(ROOT / "ci"))
        try:
            import nightly_drift as D
        finally:
            sys.path.pop(0)
        seen = []

        def visibility(value):
            def ask(repo):
                seen.append(repo)
                return value
            return ask

        problem = D.issue_repo_problem("org/public", False, visibility("PUBLIC"))
        self.assertIn("org/public is public", problem)
        self.assertIn("--allow-public-repo", problem)
        self.assertIn("could not read", D.issue_repo_problem("org/unknown", False, visibility(None)), "fails closed")
        self.assertIsNone(D.issue_repo_problem("org/private", False, visibility("PRIVATE")))
        self.assertIsNone(D.issue_repo_problem("org/internal", False, visibility("INTERNAL")))
        self.assertEqual(seen, ["org/public", "org/unknown", "org/private", "org/internal"])
        self.assertIsNone(D.issue_repo_problem("org/public", True, visibility("PUBLIC")))
        self.assertEqual(len(seen), 4, "--allow-public-repo skips the lookup")

    def test_codeowners_in_sync(self):
        r = run("build.py", "--codeowners", "--dry")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("up to date", r.stdout)


if __name__ == "__main__":
    unittest.main()
