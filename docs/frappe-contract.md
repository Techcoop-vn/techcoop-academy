# TechCoop Academy trên HR Portal: integration contract

Status: **draft v1.1, for the `people-dev` Spike.** This file is the contract between this repository and the Frappe side
(`techcoop_frappe` / HR portal). It fixes what each side may rely on, and lists the questions that are still open.
v1.1 (2026-12-17) aligns it with `techcoop_frappe` `main` at `426593f02`: module path, people-dev host, bundle schema 1.1
(milestones), a sixth Doctype, bundle storage, learner identity without `LMS Student`, and the Frappe-side test tools.

| Where it comes from | How sure |
|---|---|
| Bundle shape, IDs, placeholder protocol, `owners.json` | Measured on this repo (`build.py`, `content/`) at the commit that adds this file |
| Frappe runtime: Frappe v16 with HRMS, LMS and Wiki, HR portal at `frappe:hr_portal` (`/portal`), dev sites people-dev and people-dev1 | `arch:services/frappe.md` |
| Module path, people-dev host, repo rules (lifecycle, fixtures, no patch), request limit, sanitizer, LMS behaviour, hr_portal test tools | Read in `techcoop_frappe` at `426593f02`, Frappe `v16.52.0` and LMS `47ddeca8` (runtime pin) on 2026-12-17. Items marked *open* still need the Spike or a bench |
| Doctype names, API names, roles | Proposal deck "TechCoop Academy trên HR Portal" (16/12/2026). The deck is not in any repo, so these names are **not verified here**. Confirm them against the deck before building |
| Doctype fields, request and response shapes | Proposal in this file. The Spike may change them; bump the contract version when it does |

## 1. Architecture

```
techcoop-academy (Git)            techcoop_frappe.techcoop_academy              hr_portal
content/lessons/*.md   build.py   ┌──────────────────────────────┐   REST    ┌──────────────────┐
content/scenes/*.json  ───────►   │ import_release / activate    │ ◄──────── │ /portal/academy  │
content/owners.json    bundle     │ Academy Content Release      │ ────────► │ lesson renderer  │
content/plan.json      v1 JSON    │ Learner, Progress, Attempts  │           └──────────────────┘
                                  │ links: Employee, LMS Course  │
                                  └──────────────────────────────┘
```

- **Content lives in Git** (`Techcoop-vn/techcoop-academy`). Lessons are reviewed as pull requests; `build.py` is the only
  thing that reads Markdown.
- **Learner data lives in Frappe**: progress, quiz attempts, track assignment, issue reports. They live in a module
  inside `techcoop_frappe` (Spike Q0, decided below), in custom Doctypes that **link** to LMS. LMS never stores or
  renders lesson content: the portal opens LMS pages only as external links, and LMS lessons have no equivalent of the
  12 block types or the scenes.
- **UI lives in `hr_portal`** under `/portal/academy`. It renders the bundle; it never parses Markdown.
- **The only interface is the versioned Content Bundle**, validated by `schema/bundle.v1.schema.json`. Frappe never reads
  this repo directly.

### Module path and sites

`techcoop_frappe` names a module `TechCoop <X>` in `modules.txt` with the package `techcoop_frappe/techcoop_<x>/`
(the Apartment module is the template). Academy is therefore the module **`TechCoop Academy`** in
**`techcoop_frappe/techcoop_academy/`**, and every endpoint is
**`/api/method/techcoop_frappe.techcoop_academy.api.<name>`**. A ninth app would need its own Frappe Cloud app, CI image
and release path, which that repo does not have.

| Site | Host | Deployed by |
|---|---|---|
| people-dev | `https://people.techcoop.dev` (same host as `people-dev1.techcoop.dev`) | Jenkins `deploy-dev` job |
| production | `https://people.techcoop.vn` | Frappe Cloud |

`ci/push_bundle.py` and `ci/Jenkinsfile` default to people-dev and `techcoop_frappe.techcoop_academy.api.import_release`;
`--site` and `--endpoint` (or `FRAPPE_ACADEMY_URL` / `FRAPPE_ACADEMY_ENDPOINT`) still override both. A result measured on
people-dev, such as a request-size limit, is not a Frappe Cloud result.

### Files and tools

| What | Where |
|---|---|
| Build the bundle | `python3 build.py --bundle` (or `make bundle`) writes `dist/bundle/` |
| Full bundle | `dist/bundle/bundle.v1.json` (about 4 MB, one line) |
| Manifest | `dist/bundle/manifest.v1.json`: provenance, `counts`, and `{id, part, owner_team, verified, review_due, content_hash}` per lesson, so a client can tell which lessons changed without downloading the bundle |
| Spike sample | `dist/bundle/spike-sample.v1.json` (§8) |
| Schema | `schema/bundle.v1.schema.json`, JSON Schema draft 2020-12 restricted to `type`, `required`, `properties`, `additionalProperties`, `items`, `enum`, `const`, `pattern`, `minItems`, `minLength`, `$ref`, `$defs`. Frappe can use the `jsonschema` package on it unchanged |
| Validator | `python3 schema/validate_bundle.py <bundle>`: the schema, both levels of `content_hash`, and the invariants a schema cannot express (`schema_version` 1.x no newer than the validator, unique ids, `owner_team` in `owners`, `answer_keys` 1:1 with quiz questions, `scene_id` resolves, placeholders match `blocks[]`, milestones only from 1.1 and `roles[].milestones` equal to `roles[].branch.milestones`, and when `partial` is false every `prereq`, `recommended`, `parts[].lessons` and milestone lesson resolves). Standard library only, so Frappe can copy it unchanged |
| Push | `python3 ci/push_bundle.py`: validates first, then `POST {site}/api/method/{endpoint}` (default `https://people.techcoop.dev`, `techcoop_frappe.techcoop_academy.api.import_release`) with body `{"bundle": …}`, header `X-Academy-Content-Hash`, Frappe token auth; fails on HTTP ≥ 400 or an `exc_type`/`exception` body. `--dry-run` sends nothing. It refuses a `partial` bundle |
| Web app | `dist/data/content.json` carries the same hash as `meta.contentHash` (and `meta.bundleVersion`), so a progress export can say which content it was made against |

## 2. Content Bundle v1 (summary)

`schema/bundle.v1.schema.json` is authoritative; this is the summary a Frappe developer needs first.

| Top-level key | Meaning |
|---|---|
| `schema_version` | `"1.1"`. Frappe rejects a major version other than 1, and a minor newer than the schema copy it keeps (§2.4). Minor bumps only add optional fields, so a 1.0 bundle still validates against the 1.1 schema |
| `bundle_version` | `YYYY.MM.DD-<short sha>`, display only |
| `git_commit`, `built_at` | Provenance. **Not** part of `content_hash` |
| `content_hash` | `sha256:` of canonical JSON (`sort_keys`, `ensure_ascii=False`, separators `,` `:`) of everything except `built_at`, `git_commit`, `bundle_version` and `content_hash`. `bundle_version` is left out too because it embeds the short commit SHA. Same content, same hash: a CI-only commit does not force a re-import |
| `partial` | `true` only in `spike-sample.v1.json`, where references to absent lessons are expected |
| `counts` | lessons, scenes, questions, lab_steps, glossary |
| `owners` | `content/owners.json` verbatim (§2.3) |
| `roles`, `levels`, `parts` | From `content/plan.json`; `parts[].lessons` is the display order. Since 1.1 each role also carries `milestones: {day30, day60, day90}`, lesson id lists copied from its `branch.milestones` |
| `milestones` | Since 1.1, optional. `content/plan.json` `meta.milestones`: `{m1, m2, m3, day7, day21, day30, day60, day90}` → checkpoint lesson id (`m1-check`, …, `cp-mong`, `cp-khung`, `cp-day30`, `cp-day60`). `day90` is the template `capstone-<role>`: resolve it from the track's own `roles[].milestones.day90`, not by string substitution (the devops track's capstone is `capstone-platform`) |
| `glossary`, `system`, `scenes` | As `build.py` emits them today |
| `lessons` | One object per lesson (§2.1) |
| `answer_keys` | `{ "<question_id>": { "correct": "b", "explanation_html": "…" } }`, outside the lesson objects (§3.3) |

Size: the full bundle is about 4 MB raw and 0.7 MB gzipped (lesson JSON alone is about 2.5 MB with `html` and `text`).
Frappe v16.52 caps a request body at `max_file_size` or 25 MB (`frappe/app.py`), so one POST is the default. Frappe
Cloud's own proxy limit and the gunicorn timeout for a synchronous import are still open (Spike Q2); a split form
(manifest plus one file per lesson) remains the fallback.

### 2.1 Lesson object

Lesson metadata comes **only** from lesson front matter. `content/plan.json` contributes `part`, order, `parallel_from`,
`lens` and `role_prereq`.

| Field | Notes |
|---|---|
| `id`, `part`, `order` | `id` is the stable key for progress. It never changes for a lesson that keeps its meaning |
| `title`, `summary`, `level`, `kind`, `minutes`, `roles`, `prereq`, `recommended`, `optional`, `audience`, `access` | Front matter |
| `owner_team` | An id in `owners` |
| `fact_owner` | Business owner of a dated policy fact (for example "Credit Ops"). Free text, not a user |
| `verified`, `review_due`, `review_due_source` | `review_due` = explicit front matter value, else `min(verified + 90 days, valid_until)`; source `explicit` or `derived` |
| `valid_from`, `valid_until` | Dated policy facts |
| `sources`, `citations` | Structured `{repo, path, line, url}` or `{url}` (§3.4) |
| `scene_id` | Key into `scenes`, or `null` |
| `sections` | `[{ key: intro\|warmup\|learn\|do\|quiz\|more, title, html }]`, with block placeholders (§3.1). `intro` (empty `title`) holds content before the first heading, such as a callout or a pass-mark table; 12 lessons have one. The heading itself is not in `html` |
| `blocks` | `[{ block_id, type, section, …payload }]`; `block_id` is `<lesson_id>:b<n>` (`n` = index in `blocks[]`, so it moves when a block is inserted; progress never keys on it); `type` is one of the 12 block types in `build.py` `BLOCKS`; `section` is the key of the section whose html holds its placeholder. Quiz blocks carry `questions: [{question_id, stem_hash, legacy_key, stem_html, options: [{option_id, html}]}]` and no answer. Lab steps carry `step_id` and `legacy_key`, check items `item_id` and `legacy_key`; other payload fields are as `build.py` emits them |
| `text` | Plain text for search |
| `content_hash` | Per lesson, so `import_release` upserts only changed lessons and can tell whether progress still applies |

### 2.2 Stable IDs

| Thing | ID | Legacy key (today's `localStorage`) |
|---|---|---|
| Quiz question | `<lesson_id>:quiz<k>:<i>`, `k` counts quiz blocks only | `<lesson_id>#<block index>.<i>` (`src/app.js` `qkey`) |
| Lab step | `<lesson_id>:lab<k>:<i>` | `<lesson_id>#lab<block index>.<i>` |
| Check item | `<lesson_id>:check<k>:<i>` | `<lesson_id>#ck<block index>.<i>` |
| Scene predict | `scene:<scene_id>:s<n>`, `n` = 0-based step index | none |

Quiz IDs count quiz blocks, not all blocks, so adding a diagram above a quiz does not renumber its questions. Each
question also carries `stem_hash` (`sha1:` of the normalised stem, 10 hex) so Frappe can tell "same slot, edited text"
from "same question", and `legacy_key` so a learner's exported browser progress can be imported.

Options carry `option_id` letters `a`, `b`, `c`… in **authored** order. A renderer may shuffle for display (seeded by
`question_id`), but it submits the authored `option_id`.

### Scenes: two layers and predict

`scenes[]` holds each scene as `build.py` normalises it (`body`, `key`, `changes`, `cite`, `card` rendered to html), plus
the two layers of a step and its guess-first question:

| Step field | Meaning |
|---|---|
| `user_sees` | Plain text: what the user sees on screen at this step |
| `code` | Inline html: the code behind the step ("Xem code"). A `lens` of `{pm: …}` on the lesson means Product hides it |
| `predict` | `null`, or `{predict_id, kind, question, options, answer, explain}`. `kind: "choice"`: `options[]` and a 0-based integer `answer`. `kind: "number"`: no options, `answer` is the expected value as a string (for example `"57"`). Predict is not graded, so its answer stays inline |

### 2.3 Owners

`content/owners.json` is a list of 11 teams: `academy`, `farmgate`, `farmnet-farmlink`, `platform`, `tc-services`,
`data`, `people-platform`, `farmhub`, `connect`, `cerify`, `ai-groot`. Each has `status` (`maintainer`,
`codeowners-verified` or `unassigned`), `code_paths`, `codeowners_source`, `reviewers` (handles copied from tc-api
CODEOWNERS only), `academy_reviewers` (handles that opted in to review lessons here), `slack_channel` (all `null` until
confirmed) and `tracks` (the parts that hold the team's lessons). Frappe uses it to route issue reports and the drift
report; it is not a permission source.

### 2.4 Schema version policy

`schema/bundle.v1.schema.json` has two copies: this repo's, and the one `techcoop_frappe/techcoop_academy/` keeps to
validate imports. Both change together: Frappe rejects a minor above its copy (a strict copy would refuse the new
optional fields anyway), so the Frappe copy is updated and deployed **before** this repo starts emitting the new minor.
`build.py` `SCHEMA_VERSION` and `schema/validate_bundle.py` `SCHEMA_VERSION` must be equal (a unit test checks it).

## 3. Rendering and trust boundary

### 3.1 Placeholder protocol

Section `html` contains one empty element per interactive block, exactly as `build.py` writes it today:

```html
<div class="blk blk-{type}" data-blk="{n}"></div>
```

`n` is the 0-based index into that lesson's `blocks[]`. The renderer finds each placeholder, reads `blocks[n]`, checks that
`blocks[n].type == {type}`, and mounts the block there. A placeholder whose index or type does not match is a bundle error:
render an inline "this block could not be shown" notice and report it, never guess. Scene-backed lessons render
`scenes[scene_id]` above the sections.

### 3.2 Sanitize on the Frappe side

The HTML is generated, not hand-written: text is escaped, and links are either `#route` (in-app) or `https://` with
`target="_blank" rel="noopener"`. The repo is public and accepts pull requests, so a malicious PR is the threat model.
Frappe must still pass every `html` field through its HTML sanitizer before storing or rendering it, and must rewrite
`#l-<id>`, `#g-<id>`, `#svc-<id>` routes to portal routes rather than trusting them as URLs.

- Sanitize **each `html` field**, not the bundle string: `frappe.utils.html_utils.sanitize_html` returns a JSON string
  unchanged unless `always_sanitize=True`.
- `sanitize_html` (nh3) keeps `class`, `id`, `target`, `href` and every `data-*` attribute, so the
  `<div class="blk blk-…" data-blk="n">` placeholders survive. `rel` is not on its allowlist and is rewritten. It does
  not rewrite the `#l-`/`#g-`/`#svc-` routes; the importer does. Confirm on a bench once (*open*).
- The portal adds defence in depth with its existing client sanitizer (`hr_portal` `src/ats/lib/sanitizeHtml.ts`,
  `SafeHtml.vue`).

### 3.3 Answer keys

`answer_keys` sits outside the lesson objects. `get_lesson` never returns it; `submit_quiz` grades on the server and
returns the explanation with the grade. **This is "not in the HR portal client payload", not secrecy**: the same
answers ship in `standalone.html` and in this public repository. Do not use quiz scores for anything that would need
real secrecy (performance reviews, probation decisions).

### 3.4 Citations for readers without GitHub

Lesson HTML links into private GitHub repositories (about 1,860 links). Many portal readers (PM, BA, QA, HR) cannot
open them. Every lesson therefore also carries structured `citations[]` and `sources[]`
(`{repo, path, line, url}`). When the viewer has no GitHub access, the renderer shows `repo:path:line` as plain text
instead of a dead link. Frappe decides "has GitHub access" (for example, a field on Employee); the bundle does not.

### 3.5 Bundle storage

Store the bundle as a **private `File` attached to its `Academy Content Release`**, not in a field: a 4 MB JSON or Long
Text field would load on every `get_doc` and be copied into Version rows. The release keeps only small fields (hashes,
counts, validation report, changed and removed lesson ids). `get_lesson` serves lessons from a cache keyed by
`content_hash` (for example `frappe.cache().hset("academy:<hash>", lesson_id, …)`), rebuilt from the File on a miss. A
lesson payload is 25 KB raw / 5 KB gzipped at the median and 66 KB / 9 KB at most.

## 4. Doctypes

Six Doctypes in the module `TechCoop Academy`. Names are from the deck plus `Academy Issue Report`; fields are proposed.
`techcoop_frappe` forbids hard deletes: every Doctype has a lifecycle field, or is listed in
`data_lifecycle.APPEND_ONLY_DOCTYPES` (`techcoop_frappe/tests/test_data_lifecycle_contracts.py` enforces it). Roles
(`Academy Admin`, `Academy Content Importer`) come from the `Role` fixture; the module ships **no patch**.

| Doctype | Key fields | Links |
|---|---|---|
| **Academy Track** | `track_id` (role id from `roles`, for example `backend`), `title`, `is_active`, `lms_course` | `LMS Course` (optional, for LMS reports) |
| **Academy Learner** | `employee` (unique), `user`, `track`, `mentor`, `start_date`, `status` (Active, Paused, Completed), `lms_enrollment` | `Employee` (manager comes from `Employee.reports_to`), `User`, `Academy Track`, `LMS Enrollment` |
| **Academy Content Release** | `bundle_version`, `schema_version`, `git_commit`, `content_hash` (unique), `status` (Imported, Active, Archived, Rejected), `bundle_file` (private File, §3.5), `counts`, `validation_report`, `changed_lessons`, `removed_lessons`, `imported_by`, `imported_at`, `activated_by`, `activated_at` | none |
| **Academy Lesson Progress** | `learner`, `lesson_id`, `status` (not_started, in_progress, done, archived), `steps` (JSON: lab and check keys), `lesson_content_hash` at completion, `release`, `completed_at`, `last_seen_at`; unique (`learner`, `lesson_id`) through a deterministic name such as `format:{learner}-{lesson_id}`, so no index patch is needed | `Academy Learner`, `Academy Content Release` |
| **Academy Quiz Attempt** | **Append-only** (in `APPEND_ONLY_DOCTYPES`, no lifecycle field). `learner`, `lesson_id`, `question_id`, `stem_hash`, `bundle_version`, `release`, `option_id`, `correct`, `attempted_at`, `client_attempt_id` (unique, for offline retry) | `Academy Learner`, `Academy Content Release` |
| **Academy Issue Report** | Holds `report_issue` (§5). `learner`, `lesson_id`, `block_id`, `step`, `message`, `owner_team`, `release`, `status` (Open, Triaged, Closed) | `Academy Learner`, `Academy Content Release` |

Exactly one release is Active at a time. Progress and attempts key on `lesson_id` and `question_id`, never on a release,
so they survive new releases.

## 5. Whitelisted APIs

All are `@frappe.whitelist()` methods at `/api/method/techcoop_frappe.techcoop_academy.api.<name>`, JSON in and out;
writes are `methods=["POST"]`. Each checks access first, then calls the domain module. Errors use Frappe's
standard exceptions (`frappe.PermissionError` gives HTTP 403, `frappe.ValidationError` gives 417 with a message).

| API | Request | Response |
|---|---|---|
| `get_my_academy` | none | `{ learner: {employee, track, mentor, start_date}, release: {bundle_version, content_hash}, parts: [{id, title, lessons: [{id, title, kind, minutes, status}]}], next_lesson_id, review_due_count }` |
| `get_track` | `{ track_id }` | `{ track: {track_id, title}, parts: [{id, title, lessons: [{id, title, kind, level, minutes, prereq, optional}]}] }` from the active release |
| `get_lesson` | `{ lesson_id }` | `{ lesson: <lesson object without answer_keys>, scene: <scene or null>, progress: {status, steps}, attempts: {<question_id>: {correct, attempted_at}} }` |
| `save_progress` | `{ lesson_id, lesson_content_hash, status?, steps: {<key>: true}, client_ts }` | `{ status, saved_at }`. Merges `steps`; never moves `done` back |
| `submit_quiz` | `{ lesson_id, question_id, option_id, stem_hash, bundle_version, client_attempt_id }` | `{ attempt_id, correct, correct_option_id, explanation_html, duplicate }` |
| `report_issue` | `{ lesson_id, block_id?, step?, message }` | `{ report_id, owner_team }`. Stored as an `Academy Issue Report` and routed by `owner_team`; it never files a GitHub issue (the repo is public) |
| `get_team_progress` | `{ employee? }` | `{ learners: [{employee, name, track, done, total, last_seen_at, lessons: {<lesson_id>: status}}] }`, scoped by §6 |
| `import_release` | `{ bundle }` or `{ file_url }` | `{ release, status: "Imported" \| "Rejected", errors: [], counts, changed_lessons: [], removed_lessons: [] }`. Validates only; never activates |
| `activate_release` | `{ release }` | `{ active_release, previous_release, archived_lessons: [] }` |

## 6. Permission matrix (enforced in the backend)

The portal hides what a user cannot do, but every check below runs on the server.

| API | Learner | Mentor | Lead / Manager | HR | Academy Admin | CI service account |
|---|---|---|---|---|---|---|
| `get_my_academy`, `get_track`, `get_lesson` | own | own | own | own | yes | no |
| `save_progress`, `submit_quiz` | own records only | own | own | own | own | no |
| `report_issue` | yes | yes | yes | yes | yes | no |
| `get_team_progress` | no | learners where `mentor` = self | employees whose `reports_to` chain reaches self | all | all | no |
| `import_release` | no | no | no | no | yes | **yes, and nothing else** |
| `activate_release` | no | no | no | no | yes | no |

- "Lead / Manager" is computed from HRMS `Employee.reports_to`; whether it covers indirect reports is a product decision
  (default: direct and indirect).
- The CI service account is a dedicated user with one custom role, `Academy Content Importer` (from the `Role`
  fixture, no DocPerm), whose only permission is `import_release`, as KPI Sync does today. It cannot read learner data
  and cannot activate. A human Academy Admin activates.
- **No API depends on `LMS Student`.** LMS adds that role to new users, but `techcoop_frappe` strips it from portal-only
  users (CDO members and parents, survey respondents), and some employees lack it. The learner is the viewer's own
  Employee (`hr_api.resolve_own_employee()`, a direct `Employee.user_id` link); delegated or no-employee viewers get
  `status: "no_employee"`. Learners get no Desk DocPerm: the API reads and writes their rows after the own-learner check.
  Do not reuse the portal capability `lms`, which means "can read LMS Enrollment".
- Nobody can write another learner's progress or attempts, including HR and Admin.

## 7. Edge cases

| # | Case | Required behaviour |
|---|---|---|
| 1 | Bundle fails the schema, has the wrong major version, or `content_hash` does not match | `import_release` stores a Rejected release with errors; the Active release is untouched |
| 2 | A lesson is renamed or removed in a new bundle | Matched by `lesson_id` only. A missing id moves its progress to `archived` on activation; nothing is deleted. A rename is a new id, so old progress is archived, not moved |
| 3 | A quiz question is edited (`stem_hash` changes) | Old attempts keep their `bundle_version` and grade; nothing is regraded. The question shows as unanswered-since-change |
| 4 | A learner changes track | Progress is per lesson, so lessons shared by both tracks stay done |
| 5 | LMS Enrollment sync fails | Academy progress is saved first and is the source of truth; the LMS update retries in a background job without losing it. The job writes to one **lesson-less** LMS Course per track (so LMS never recomputes its progress) with `doc.flags.managed_by_caller = True` (otherwise LMS reverts `progress`), and keeps that course out of the `Newhire Onboarding` program unless product asks |
| 6 | A bad release went live | `activate_release` on the previous release rolls back; progress is unaffected |
| 7 | A user opens another learner's URL or API | Permission error (403), no data |
| 8 | The learner is offline or the request times out | The portal queues `save_progress` and `submit_quiz`; `client_attempt_id` makes a retried attempt idempotent (`duplicate: true`) |

## 8. Spike questions (1 week on people-dev)

| # | Question | Done when |
|---|---|---|
| 0 | Placement and LMS reuse: new app `techcoop_academy` or module in `techcoop_frappe`; custom Doctypes or LMS Doctypes? | **Answered by the repo's conventions:** module `techcoop_frappe.techcoop_academy`, custom Doctypes linking to LMS; set as the push script default |
| 1 | Render in the portal from the bundle, or import into LMS and use LMS pages? | Both tried on the two sample lessons; one chosen |
| 2 | Bundle storage on Frappe Cloud: File attachment or JSON in a record; request size limit | A 4 MB bundle imports on people-dev |
| 3 | Push from CI: Jenkins (credential in infra) or GitHub Actions protected Environment with an API key | Credential owner named; push runs only on `main`, never on pull requests |
| 4 | Does the LMS onboarding report still work when Academy links `LMS Enrollment`? | Report shows Academy learners correctly |
| 5 | Can a portal-only user without the `LMS Student` role use every Academy API? | Designed as yes (§6); prove it with a native test |
| 6 | Mobile performance of `seq` diagrams and the isometric `scene` renderer inside the portal | Usable on a mid-range Android phone |

**Spike sample:** `dist/bundle/spike-sample.v1.json` holds two real lessons with `"partial": true`, plus only the
owners, levels, parts (with `lessons` cut to the two), glossary terms and map nodes they reference (none today), the
scene, every role with its `milestones` (`flow-am-day-story` is for `all`), the top-level `milestones` and their answer
keys:

| Lesson | Why |
|---|---|
| `flow-tc-outbox` | `seq`, `states`, `check`, `lab`, `reveal`, `quiz` in one lesson, 17 citations |
| `flow-am-day-story` + scene `am-day-system` | Scene with `user_sees`, `code`, `predict`; a lab; a quiz; a `lens` |

They reference lessons that are not in the sample on purpose (`svc-tc-services`, `flow-events`,
`flow-repayment-story`, `#l-lab-setup-e2e`, and most milestone lessons), so the Spike also proves that dangling
references are tolerated when `partial` is true. The sample is also the fixture for Frappe's offline tests.

### Testing on the Frappe side

| Layer | Tool | Notes |
|---|---|---|
| Backend, offline | `pytest` with the MagicMock `frappe` stub (`tests/conftest.py`) | Schema accept and reject, invariants, route rewrite, progress merge, grading, LMS sync early returns. `techcoop_academy` joins the unit lane's module list |
| Backend, native | `FrappeTestCase` suite on the snapshot bench | Permission matrix (§6) row by row, `assertQueryCount` over ≥ 20 learners, activation and rollback, real `sanitize_html` |
| hr_portal units | **Bun's test runner** (`bun:test`, run by `scripts/test-frontend.ts`), not Vitest | Mount with `createApp` as in `LearningCard.test.ts` |
| hr_portal browser | Playwright against a **mocked Frappe API** (`page.route`, the `e2e/groot.spec.ts` harness) | `hr_portal/e2e/academy.spec.ts` feeds `get_lesson` from `spike-sample.v1.json`, at desktop and mobile sizes; it joins the browser lane automatically |

## 9. Open decisions outside the Spike

- **Repository visibility.** `techcoop-academy` is public and holds internal policy tables, internal hostnames and
  links into private repos. Decide visibility (an org admin decision) before adding the push job or issue reporting.
  Until then `ci/nightly_drift.py --create-issues` refuses a public (or unreadable) issue repo unless
  `--allow-public-repo` is passed.
- **Expired policy content.** `credit-layers-story` teaches a fact whose `valid_until` (2026-09-15) has passed; its
  `fact_owner` (Credit Ops) must confirm or replace it.
