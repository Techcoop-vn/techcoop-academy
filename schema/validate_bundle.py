#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Validate a TechCoop Academy Content Bundle v1 with the Python standard library only.

    python3 schema/validate_bundle.py dist/bundle/bundle.v1.json
    python3 schema/validate_bundle.py dist/bundle/spike-sample.v1.json
    python3 schema/validate_bundle.py --schema-only        # check the schema and its enums, no bundle

Three layers, all must pass:
1. JSON Schema: schema/bundle.v1.schema.json, with exactly the keyword subset implemented below
   (type, required, properties, additionalProperties, items, enum, const, pattern, minItems, minLength, $ref, $defs).
   A schema that uses any other keyword is rejected, so this validator never silently ignores a rule.
2. Hashes: the top-level content_hash and every lesson's content_hash are recomputed.
3. Invariants JSON Schema cannot express: schema_version is 1.x with a minor this validator knows, unique ids,
   owner_team in owners, answer_keys 1:1 with quiz questions, scene_id resolves, block placeholders match blocks[],
   milestones only from 1.1 on and roles[].milestones equal to roles[].branch.milestones, and (unless
   "partial": true) every prereq, recommended lesson, part.lessons entry and milestone lesson resolves.

When build.py sits next to schema/ (this repository), the schema enums are also compared with build.py's constants.
Frappe can validate the same bundle with the `jsonschema` package; this file exists so CI needs no dependency.
"""
import argparse
import hashlib
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
SCHEMA_PATH = HERE / "bundle.v1.schema.json"
# The newest schema_version this validator and the schema next to it describe (build.py SCHEMA_VERSION).
# A consumer rejects a newer minor: its copy of the schema would refuse the new optional fields anyway.
SCHEMA_VERSION = "1.1"

SUPPORTED = {"type", "required", "properties", "additionalProperties", "items", "enum", "const", "pattern",
             "minItems", "minLength", "$ref", "$defs"}
ANNOTATIONS = {"$schema", "$id", "title", "description", "$comment"}  # carry no validation rule
# Keys left out of the top-level content_hash: provenance that changes on every commit (build.py HASH_EXCLUDED).
HASH_EXCLUDED = ("built_at", "git_commit", "bundle_version", "content_hash")
# Payload keys each block type must carry in the bundle (build.py BLOCKS + bundle_block).
BLOCK_KEYS = {
    "quiz": {"questions"}, "seq": {"title", "actors", "steps"}, "states": {"title", "flow", "labels", "notes", "side"},
    "tree": {"title", "root"}, "layers": {"title", "rows"}, "lab": {"title", "env", "steps"}, "check": {"title", "items"},
    "tour": {"title", "steps"}, "map": {"focus", "caption"}, "reveal": {"title", "html"}, "calendar": {"title", "rows"},
    "facts": {"title", "items"},
}
# schema $defs name -> build.py constant it must equal
ENUM_SYNC = {"kind": "KINDS", "level": "LEVELS", "sceneTag": "SCENE_TAGS", "flowKind": "FLOW_KINDS", "icon": "ICONS",
             "blockType": "BLOCKS", "ownerStatus": "OWNER_STATUSES"}
PLACEHOLDER_RE = re.compile(r'<div class="blk blk-([a-z]+)" data-blk="(\d+)"></div>')
MAX_REPORTED = 60


# ----------------------------------------------------------------------------- the schema itself

def schema_keyword_problems(schema, path="#"):
    """Every keyword the schema uses must be one this validator implements (or a pure annotation)."""
    problems = []
    if isinstance(schema, bool):
        return problems
    if not isinstance(schema, dict):
        return ["%s: a schema must be an object or a boolean" % path]
    for key, val in schema.items():
        if key in ANNOTATIONS:
            continue
        if key not in SUPPORTED:
            problems.append("%s: unsupported keyword '%s'" % (path, key))
        elif key in ("properties", "$defs"):
            if not isinstance(val, dict):
                problems.append("%s/%s: must be an object" % (path, key))
                continue
            for name, sub in val.items():
                problems += schema_keyword_problems(sub, "%s/%s/%s" % (path, key, name))
        elif key in ("additionalProperties", "items"):
            problems += schema_keyword_problems(val, "%s/%s" % (path, key))
        elif key == "$ref" and not (isinstance(val, str) and val.startswith("#/$defs/")):
            problems.append("%s: only local '#/$defs/<name>' references are supported, got %r" % (path, val))
        elif key == "pattern":
            try:
                re.compile(val)
            except (re.error, TypeError) as e:
                problems.append("%s: bad pattern %r: %s" % (path, val, e))
    return problems


def ref_problems(schema, root, path="#"):
    """Every $ref resolves."""
    problems = []
    if isinstance(schema, dict):
        if "$ref" in schema and isinstance(schema["$ref"], str) and schema["$ref"].startswith("#/$defs/"):
            if schema["$ref"][len("#/$defs/"):] not in root.get("$defs", {}):
                problems.append("%s: $ref %s does not resolve" % (path, schema["$ref"]))
        for key in ("properties", "$defs"):
            for name, sub in (schema.get(key) or {}).items():
                problems += ref_problems(sub, root, "%s/%s/%s" % (path, key, name))
        for key in ("additionalProperties", "items"):
            if key in schema:
                problems += ref_problems(schema[key], root, "%s/%s" % (path, key))
    return problems


def load_build_constants():
    """build.py's enum constants, when this file runs inside the academy repository; else None."""
    build_py = HERE.parent / "build.py"
    if not build_py.exists():
        return None
    sys.path.insert(0, str(HERE.parent))
    try:
        import build  # noqa: E402  (stdlib-only module; importing it has no side effects)
    finally:
        sys.path.pop(0)
    return {name: getattr(build, name) for name in ENUM_SYNC.values()}


def enum_sync_problems(schema, constants=None):
    """Schema enums equal build.py constants (order-insensitive)."""
    constants = constants if constants is not None else load_build_constants()
    if constants is None:
        return []
    problems = []
    defs = schema.get("$defs", {})
    for def_name, const_name in ENUM_SYNC.items():
        want = set(constants[const_name])
        have = set((defs.get(def_name) or {}).get("enum") or [])
        if have != want:
            problems.append("schema $defs/%s enum differs from build.py %s: only in schema %s, only in build.py %s" % (
                def_name, const_name, sorted(have - want), sorted(want - have)))
    return problems


# ----------------------------------------------------------------------------- instance validation

def _is_type(value, name):
    if name == "object":
        return isinstance(value, dict)
    if name == "array":
        return isinstance(value, list)
    if name == "string":
        return isinstance(value, str)
    if name == "integer":
        return isinstance(value, int) and not isinstance(value, bool)
    if name == "number":
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if name == "boolean":
        return isinstance(value, bool)
    if name == "null":
        return value is None
    raise ValueError("unknown type %r" % name)


def _json_equal(a, b):
    """JSON equality: true is not 1, 1 is 1.0."""
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    return a == b


def validate_instance(value, schema, root, path, out):
    """Append "path: message" for every violation of the supported keyword subset."""
    if schema is True:
        return
    if schema is False:
        out.append("%s: not allowed here" % path)
        return
    if "$ref" in schema:
        validate_instance(value, root["$defs"][schema["$ref"][len("#/$defs/"):]], root, path, out)
    if "type" in schema:
        types = schema["type"] if isinstance(schema["type"], list) else [schema["type"]]
        if not any(_is_type(value, t) for t in types):
            out.append("%s: expected %s, got %s" % (path, " or ".join(types), type(value).__name__))
            return
    if "enum" in schema and not any(_json_equal(value, e) for e in schema["enum"]):
        out.append("%s: %r is not one of %s" % (path, value, schema["enum"]))
    if "const" in schema and not _json_equal(value, schema["const"]):
        out.append("%s: must be %r, got %r" % (path, schema["const"], value))
    if isinstance(value, str):
        if "minLength" in schema and len(value) < schema["minLength"]:
            out.append("%s: shorter than %d characters" % (path, schema["minLength"]))
        if "pattern" in schema and not re.search(schema["pattern"], value):
            out.append("%s: %r does not match %s" % (path, value[:80], schema["pattern"]))
    elif isinstance(value, list):
        if "minItems" in schema and len(value) < schema["minItems"]:
            out.append("%s: needs at least %d items, has %d" % (path, schema["minItems"], len(value)))
        if "items" in schema:
            for i, item in enumerate(value):
                validate_instance(item, schema["items"], root, "%s[%d]" % (path, i), out)
    elif isinstance(value, dict):
        for key in schema.get("required", []):
            if key not in value:
                out.append("%s: missing required key '%s'" % (path, key))
        props = schema.get("properties", {})
        extra = schema.get("additionalProperties", True)
        for key, sub in value.items():
            where = "%s.%s" % (path, key)
            if key in props:
                validate_instance(sub, props[key], root, where, out)
            elif extra is False:
                out.append("%s: unexpected key" % where)
            elif isinstance(extra, dict):
                validate_instance(sub, extra, root, where, out)


# ----------------------------------------------------------------------------- hashes and invariants

def canonical_json(obj):
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def sha256_of(obj):
    return "sha256:" + hashlib.sha256(canonical_json(obj).encode("utf-8")).hexdigest()


def hash_problems(bundle):
    problems = []
    want = sha256_of({k: v for k, v in bundle.items() if k not in HASH_EXCLUDED})
    if bundle.get("content_hash") != want:
        problems.append("content_hash %s does not match the content (%s)" % (bundle.get("content_hash"), want))
    for l in bundle.get("lessons", []):
        if not isinstance(l, dict):
            continue
        lw = sha256_of({k: v for k, v in l.items() if k != "content_hash"})
        if l.get("content_hash") != lw:
            problems.append("lesson %s: content_hash %s does not match the lesson (%s)" % (l.get("id"), l.get("content_hash"), lw))
    return problems


def invariant_problems(bundle):
    p = []
    partial = bundle.get("partial") is True
    version = str(bundle.get("schema_version", ""))
    major, _, minor = version.partition(".")
    known_minor = int(SCHEMA_VERSION.split(".")[1])
    if major != "1":
        p.append("schema_version %r: this validator reads major version 1 only" % bundle.get("schema_version"))
    elif minor.isdigit() and int(minor) > known_minor:
        p.append("schema_version %s is newer than this validator (%s): update the schema copy first" % (version, SCHEMA_VERSION))
    elif minor.isdigit() and int(minor) < 1 and ("milestones" in bundle or any(
            isinstance(r, dict) and "milestones" in r for r in bundle.get("roles") or [])):
        p.append("schema_version %s: milestones need schema_version 1.1 or later" % version)
    lessons = [l for l in bundle.get("lessons", []) if isinstance(l, dict)]
    ids = [l.get("id") for l in lessons]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    if dup:
        p.append("duplicate lesson ids: %s" % ", ".join(map(str, dup)))
    lesson_ids = set(ids)
    owners = {o.get("id") for o in bundle.get("owners", []) if isinstance(o, dict)}
    scenes = [s.get("id") for s in bundle.get("scenes", []) if isinstance(s, dict)]
    if len(scenes) != len(set(scenes)):
        p.append("duplicate scene ids")
    parts = {pt.get("id"): pt for pt in bundle.get("parts", []) if isinstance(pt, dict)}
    answer_keys = bundle.get("answer_keys", {}) if isinstance(bundle.get("answer_keys"), dict) else {}
    seen_q, seen_b, seen_steps = {}, set(), set()
    n_questions = n_lab = 0
    for l in lessons:
        lid = l.get("id")
        w = "lesson %s" % lid
        if l.get("owner_team") not in owners:
            p.append("%s: owner_team %r is not in owners[]" % (w, l.get("owner_team")))
        if l.get("scene_id") is not None and l.get("scene_id") not in scenes:
            p.append("%s: scene_id %r is not in scenes[]" % (w, l.get("scene_id")))
        if l.get("part") not in parts:
            p.append("%s: part %r is not in parts[]" % (w, l.get("part")))
        # an explicit review_due may not precede verified; a derived one may (valid_until already passed)
        if l.get("review_due_source") == "explicit" and l.get("verified") and (l.get("review_due") or "") < l["verified"]:
            p.append("%s: explicit review_due %s is before verified %s" % (w, l.get("review_due"), l["verified"]))
        if not partial:
            for key in ("prereq", "recommended"):
                for ref in l.get(key) or []:
                    if ref not in lesson_ids:
                        p.append("%s: %s %r is not a lesson in this bundle" % (w, key, ref))
        blocks = l.get("blocks") or []
        counters = {"quiz": 0, "lab": 0, "check": 0}
        for n, b in enumerate(blocks):
            if not isinstance(b, dict):
                continue
            t = b.get("type")
            if b.get("block_id") != "%s:b%d" % (lid, n):
                p.append("%s: block %d has block_id %r, expected %s:b%d" % (w, n, b.get("block_id"), lid, n))
            if b.get("block_id") in seen_b:
                p.append("%s: duplicate block_id %s" % (w, b.get("block_id")))
            seen_b.add(b.get("block_id"))
            missing = sorted(BLOCK_KEYS.get(t, set()) - set(b))
            if missing:
                p.append("%s: %s block %d lacks %s" % (w, t, n, ", ".join(missing)))
            if t == "quiz":
                k = counters["quiz"]
                for i, q in enumerate(b.get("questions") or []):
                    qid = q.get("question_id")
                    n_questions += 1
                    if qid != "%s:quiz%d:%d" % (lid, k, i):
                        p.append("%s: question %r should be %s:quiz%d:%d" % (w, qid, lid, k, i))
                    if q.get("legacy_key") != "%s#%d.%d" % (lid, n, i):
                        p.append("%s: question %s legacy_key %r should be %s#%d.%d" % (w, qid, q.get("legacy_key"), lid, n, i))
                    if qid in seen_q:
                        p.append("duplicate question_id %s" % qid)
                    seen_q[qid] = q
                    opt_ids = [o.get("option_id") for o in q.get("options") or []]
                    if opt_ids != [chr(ord("a") + j) for j in range(len(opt_ids))]:
                        p.append("%s: question %s option ids must be a, b, c... in order, got %s" % (w, qid, opt_ids))
                    key = answer_keys.get(qid)
                    if key is None:
                        p.append("%s: question %s has no answer_keys entry" % (w, qid))
                    elif key.get("correct") not in opt_ids:
                        p.append("%s: answer_keys[%s].correct %r is not one of its options %s" % (w, qid, key.get("correct"), opt_ids))
            elif t in ("lab", "check"):
                k = counters[t]
                rows = b.get("steps") if t == "lab" else b.get("items")
                id_key, legacy = ("step_id", "lab") if t == "lab" else ("item_id", "ck")
                for i, row in enumerate(rows or []):
                    if t == "lab":
                        n_lab += 1
                    if row.get(id_key) != "%s:%s%d:%d" % (lid, t, k, i):
                        p.append("%s: %s %d row %d has %s %r, expected %s:%s%d:%d" % (w, t, n, i, id_key, row.get(id_key), lid, t, k, i))
                    if row.get("legacy_key") != "%s#%s%d.%d" % (lid, legacy, n, i):
                        p.append("%s: %s %d row %d legacy_key %r, expected %s#%s%d.%d" % (w, t, n, i, row.get("legacy_key"), lid, legacy, n, i))
                    if row.get(id_key) in seen_steps:
                        p.append("duplicate %s %s" % (id_key, row.get(id_key)))
                    seen_steps.add(row.get(id_key))
            if t in counters:
                counters[t] += 1
        # placeholder protocol: each block mounts exactly once, with the right type, in the section it claims
        mounted = {}
        for sec in l.get("sections") or []:
            for m in PLACEHOLDER_RE.finditer(sec.get("html") or ""):
                t, n = m.group(1), int(m.group(2))
                if n >= len(blocks):
                    p.append("%s: placeholder data-blk=%d has no block" % (w, n))
                    continue
                if blocks[n].get("type") != t:
                    p.append("%s: placeholder data-blk=%d says %s, block is %s" % (w, n, t, blocks[n].get("type")))
                if blocks[n].get("section") != sec.get("key"):
                    p.append("%s: block %d says section %r but sits in %r" % (w, n, blocks[n].get("section"), sec.get("key")))
                mounted[n] = mounted.get(n, 0) + 1
        for n in range(len(blocks)):
            if mounted.get(n, 0) != 1:
                p.append("%s: block %d is placed %d times in sections (expected once)" % (w, n, mounted.get(n, 0)))
    extra = sorted(set(answer_keys) - set(seen_q))
    if extra:
        p.append("answer_keys without a quiz question: %s" % ", ".join(extra[:10]))
    if not partial:
        listed = []
        for pid, pt in parts.items():
            for ref in pt.get("lessons") or []:
                listed.append(ref)
                if ref not in lesson_ids:
                    p.append("part %s lists %r, which is not a lesson in this bundle" % (pid, ref))
                elif next(l for l in lessons if l.get("id") == ref).get("part") != pid:
                    p.append("part %s lists %r, whose part is not %s" % (pid, ref, pid))
        dup = sorted({x for x in listed if listed.count(x) > 1})
        if dup:
            p.append("lessons listed in more than one part: %s" % ", ".join(dup))
    for s in bundle.get("scenes", []):
        if not isinstance(s, dict):
            continue
        for i, st in enumerate(s.get("steps") or []):
            pr = st.get("predict") if isinstance(st, dict) else None
            if not pr:
                continue
            where = "scene %s step %d predict" % (s.get("id"), i)
            if pr.get("predict_id") != "scene:%s:s%d" % (s.get("id"), i):
                p.append("%s: predict_id %r should be scene:%s:s%d" % (where, pr.get("predict_id"), s.get("id"), i))
            opts, ans = pr.get("options") or [], pr.get("answer")
            if pr.get("kind") == "choice":
                if len(opts) < 2 or isinstance(ans, bool) or not isinstance(ans, int) or not 0 <= ans < len(opts):
                    p.append("%s: a choice needs >= 2 options and a 0-based answer index, got %r of %d" % (where, ans, len(opts)))
            elif opts or not isinstance(ans, str) or not ans:
                p.append("%s: a number predict has no options and a non-empty string answer" % where)
    for ref_key, ref in sorted((bundle.get("milestones") or {}).items()):
        if not partial and "<role>" not in str(ref) and ref not in lesson_ids:
            p.append("milestones.%s %r is not a lesson in this bundle" % (ref_key, ref))
    for r in bundle.get("roles") or []:
        if not isinstance(r, dict) or "milestones" not in r:
            continue
        branch = r.get("branch")
        if isinstance(branch, dict) and "milestones" in branch and branch["milestones"] != r["milestones"]:
            p.append("role %s: milestones differ from branch.milestones" % r.get("id"))
        if not partial:
            for day, refs in sorted(r["milestones"].items()):
                for ref in refs or []:
                    if ref not in lesson_ids:
                        p.append("role %s: milestones.%s %r is not a lesson in this bundle" % (r.get("id"), day, ref))
    counts = bundle.get("counts") or {}
    actual = {"lessons": len(lessons), "scenes": len(scenes), "questions": n_questions, "lab_steps": n_lab,
              "glossary": len(bundle.get("glossary") or [])}
    for k, v in actual.items():
        if counts.get(k) != v:
            p.append("counts.%s is %r, the bundle has %d" % (k, counts.get(k), v))
    return p


# ----------------------------------------------------------------------------- entry points

def load_schema(path=SCHEMA_PATH):
    return json.loads(pathlib.Path(path).read_text(encoding="utf-8"))


def schema_problems(schema, check_enums=True):
    p = schema_keyword_problems(schema) + ref_problems(schema, schema)
    if check_enums:
        p += enum_sync_problems(schema)
    return p


def validate_bundle(bundle, schema=None, check_enums=True):
    """All problems with a parsed bundle; an empty list means valid."""
    schema = schema if schema is not None else load_schema()
    problems = schema_problems(schema, check_enums)
    if problems:
        return ["schema: " + x for x in problems]
    out = []
    validate_instance(bundle, schema, schema, "$", out)
    if not isinstance(bundle, dict):
        return out
    return out + hash_problems(bundle) + invariant_problems(bundle)


def validate_file(path, schema_path=SCHEMA_PATH, check_enums=True):
    try:
        bundle = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        return None, ["cannot read %s: %s" % (path, e)]
    return bundle, validate_bundle(bundle, load_schema(schema_path), check_enums)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("bundle", nargs="*", help="bundle JSON files to validate")
    ap.add_argument("--schema", default=str(SCHEMA_PATH), help="schema file (default: schema/bundle.v1.schema.json)")
    ap.add_argument("--schema-only", action="store_true", help="only check the schema itself and its enums")
    ap.add_argument("--no-enum-sync", action="store_true", help="skip comparing schema enums with build.py")
    a = ap.parse_args(argv)
    schema = load_schema(a.schema)
    sp = schema_problems(schema, not a.no_enum_sync)
    if a.schema_only or not a.bundle:
        for x in sp:
            print("ERROR schema: " + x)
        print("schema %s: %s" % (a.schema, "OK" if not sp else "%d problem(s)" % len(sp)))
        return 1 if sp or (not a.schema_only and not a.bundle) else 0
    status = 0
    for path in a.bundle:
        bundle, problems = validate_file(path, a.schema, not a.no_enum_sync)
        for x in problems[:MAX_REPORTED]:
            print("ERROR %s: %s" % (path, x))
        if len(problems) > MAX_REPORTED:
            print("ERROR %s: ... and %d more" % (path, len(problems) - MAX_REPORTED))
        if problems:
            status = 1
            print("%s: INVALID, %d problem(s)" % (path, len(problems)))
        else:
            c = bundle["counts"]
            print("%s: OK, schema %s, %s%s, %d lessons, %d scenes, %d questions, %d lab steps, %d glossary terms" % (
                path, bundle["schema_version"], bundle["content_hash"][:19], " (partial)" if bundle["partial"] else "",
                c["lessons"], c["scenes"], c["questions"], c["lab_steps"], c["glossary"]))
    return status


if __name__ == "__main__":
    sys.exit(main())
