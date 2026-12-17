# TechCoop Academy. Every target uses the Python standard library only (Python 3.9+).
# REPOS is the folder that holds the sibling clones (tc-api/, techcoop-architecture/, datawarehouse/ ...).

PY    ?= python3
REPOS ?= ..
PORT  ?= 8000

.DEFAULT_GOAL := help
.PHONY: help build check bundle content-test test drift e2e codeowners serve clean

help: ## List the targets
	@awk 'BEGIN {FS = ":.*## "} /^[a-z0-9-]+:.*## / {printf "  make %-13s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

build: ## Build dist/ (site, standalone.html, data/content.json)
	$(PY) build.py

check: ## Validate content and check every citation and make target against $(REPOS)
	$(PY) build.py --check --dry --repos $(REPOS)

bundle: ## Build dist/ plus dist/bundle/ (bundle, manifest, spike sample) and validate both bundles
	$(PY) build.py --bundle
	$(PY) schema/validate_bundle.py dist/bundle/bundle.v1.json dist/bundle/spike-sample.v1.json

content-test: ## Gate 5: content rules over every lesson (validates dist/bundle/ too when it exists)
	$(PY) ci/content_test.py

test: ## Unit tests for build.py, the bundle validator and the CI scripts
	$(PY) -m unittest discover -s tests

drift: ## Nightly drift report (dry run) into dist/drift/
	$(PY) ci/nightly_drift.py --dry-run --repos $(REPOS) --json-out dist/drift/drift.json --md-out dist/drift/drift.md

e2e: ## Browser end-to-end checks of dist/ in headless Chrome (run make build first; OUT=<folder> for screenshots)
	node tests/e2e.mjs

codeowners: ## Regenerate .github/CODEOWNERS from content/owners.json and lesson front matter
	$(PY) build.py --codeowners

serve: build ## Build, then serve dist/ on http://localhost:$(PORT)
	cd dist && $(PY) -m http.server $(PORT)

clean: ## Remove dist/
	rm -rf dist
