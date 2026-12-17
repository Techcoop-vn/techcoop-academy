#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Push a validated Content Bundle to the Frappe side (docs/frappe-contract.md §5, import_release).

    python3 ci/push_bundle.py --dry-run
    FRAPPE_API_KEY=... FRAPPE_API_SECRET=... python3 ci/push_bundle.py \\
        --site https://people.techcoop.dev --endpoint techcoop_frappe.techcoop_academy.api.import_release

The bundle is validated with schema/validate_bundle.py before anything is sent; an invalid bundle never leaves
this machine. The request is POST {site}/api/method/{endpoint} with body {"bundle": <bundle>}, Frappe token auth
and an X-Academy-Content-Hash header. The defaults point at people-dev (https://people.techcoop.dev, deployed by
Jenkins, not Frappe Cloud) and at the module techcoop_frappe/techcoop_academy/ (module "TechCoop Academy" in
techcoop_frappe's modules.txt); both stay parameters so production or a renamed module needs no code change.

import_release only imports and validates on the Frappe side; a human Academy Admin activates the release.
Exit codes: 0 pushed (or dry run passed), 1 invalid bundle or rejected by Frappe, 2 usage or network error.
Standard library only.
"""
import argparse
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "schema"))
import validate_bundle as V  # noqa: E402

DEFAULT_BUNDLE = ROOT / "dist" / "bundle" / "bundle.v1.json"
DEFAULT_SITE = "https://people.techcoop.dev"
DEFAULT_ENDPOINT = "techcoop_frappe.techcoop_academy.api.import_release"


def endpoint_url(site, endpoint):
    site = site.rstrip("/")
    parsed = urllib.parse.urlparse(site)
    local = parsed.hostname in ("localhost", "127.0.0.1")
    if parsed.scheme != "https" and not (parsed.scheme == "http" and local):
        raise ValueError("--site must be https:// (http:// only for localhost), got %r" % site)
    if not endpoint or any(c in endpoint for c in "/?#") or not all(part.isidentifier() for part in endpoint.split(".")):
        raise ValueError("--endpoint must be a dotted Python path like techcoop_frappe.techcoop_academy.api.import_release, got %r" % endpoint)
    return "%s/api/method/%s" % (site, endpoint)


def frappe_error(payload):
    """The error text of a Frappe response body, or None when it reports success."""
    if not isinstance(payload, dict):
        return None
    for key in ("exc_type", "exception", "exc"):
        if payload.get(key):
            return "%s: %s" % (key, str(payload[key])[:500])
    msg = payload.get("message")
    if isinstance(msg, dict) and str(msg.get("status", "")).lower() == "rejected":
        return "release rejected: %s" % json.dumps(msg.get("errors") or msg, ensure_ascii=False)[:1000]
    return None


def push(bundle_bytes, content_hash, url, key, secret, timeout):
    body = b'{"bundle":' + bundle_bytes + b"}"
    req = urllib.request.Request(url, data=body, method="POST", headers={
        "Content-Type": "application/json; charset=utf-8",
        "Accept": "application/json",
        "Authorization": "token %s:%s" % (key, secret),
        "X-Academy-Content-Hash": content_hash,
        "User-Agent": "techcoop-academy-ci/1",
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            status, raw = resp.status, resp.read()
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    try:
        payload = json.loads(raw.decode("utf-8") or "null")
    except ValueError:
        payload = raw.decode("utf-8", "replace")[:500]
    return status, payload


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--bundle", default=str(DEFAULT_BUNDLE), help="bundle file (default: dist/bundle/bundle.v1.json)")
    ap.add_argument("--site", default=os.environ.get("FRAPPE_ACADEMY_URL") or DEFAULT_SITE, help="Frappe site URL (env FRAPPE_ACADEMY_URL)")
    ap.add_argument("--endpoint", default=os.environ.get("FRAPPE_ACADEMY_ENDPOINT") or DEFAULT_ENDPOINT,
                    help="whitelisted method path (env FRAPPE_ACADEMY_ENDPOINT; default %s)" % DEFAULT_ENDPOINT)
    ap.add_argument("--api-key", default=os.environ.get("FRAPPE_API_KEY", ""), help="API key (env FRAPPE_API_KEY)")
    ap.add_argument("--api-secret", default=os.environ.get("FRAPPE_API_SECRET", ""), help="API secret (env FRAPPE_API_SECRET)")
    ap.add_argument("--dry-run", action="store_true", help="validate and print what would be sent; send nothing")
    ap.add_argument("--timeout", type=float, default=60, help="seconds (default 60)")
    a = ap.parse_args(argv)

    try:
        url = endpoint_url(a.site, a.endpoint)
    except ValueError as e:
        print("ERROR %s" % e)
        return 2
    path = pathlib.Path(a.bundle)
    try:
        raw = path.read_bytes()
    except OSError as e:
        print("ERROR cannot read %s: %s (run python3 build.py --bundle)" % (path, e))
        return 2
    try:
        bundle = json.loads(raw.decode("utf-8"))
    except ValueError as e:
        print("ERROR %s is not JSON: %s" % (path, e))
        return 1
    problems = V.validate_bundle(bundle)
    for p in problems[:40]:
        print("ERROR %s: %s" % (path, p))
    if problems:
        print("not pushed: %s has %d problem(s)" % (path, len(problems)))
        return 1
    if bundle.get("partial"):
        print("ERROR %s is a partial bundle (spike sample); only a full bundle may be imported" % path)
        return 1
    summary = "%s %s (%d lessons, %.0f KB)" % (bundle["bundle_version"], bundle["content_hash"], bundle["counts"]["lessons"], len(raw) / 1024.0)
    if a.dry_run:
        print("dry run: would POST %s to %s with X-Academy-Content-Hash %s" % (summary, url, bundle["content_hash"]))
        return 0
    if not a.api_key or not a.api_secret:
        print("ERROR no credentials: set FRAPPE_API_KEY and FRAPPE_API_SECRET (or --api-key/--api-secret), or use --dry-run")
        return 2
    print("pushing %s to %s" % (summary, url))
    try:
        status, payload = push(raw, bundle["content_hash"], url, a.api_key, a.api_secret, a.timeout)
    except (urllib.error.URLError, OSError) as e:
        print("ERROR request failed: %s" % e)
        return 2
    problem = frappe_error(payload)
    if status >= 400 or problem:
        print("ERROR Frappe answered HTTP %d: %s" % (status, problem or json.dumps(payload, ensure_ascii=False)[:1000]))
        return 1
    msg = payload.get("message") if isinstance(payload, dict) else payload
    print("imported: HTTP %d %s" % (status, json.dumps(msg, ensure_ascii=False)[:1000]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
