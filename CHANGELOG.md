# Changelog

All notable changes to `dep-doctor` are documented here. Format: Keep a Changelog; versioning: SemVer.

## [Unreleased]

## [0.2.0] - 2026-12-20

### Added

- `plan` now batches the included upgrades into PR-sized groups by semver class (`groups: [{id, count, deps}]` in `--json`, a `batches:` line in the table). Low-risk patch/minor batches come first and major upgrades last, so you can land the safe set while the risky ones are reviewed. Exposed as `groupPlan()` for programmatic use.

### Fixed

- CI workflow parsing now understands multi-line `run: |` / `run: >` blocks. Previously the block marker `|` itself was collected as a test command (poisoning oracle resolution with an "ambiguous test command" error) and the real command inside the block was never seen. Commands inside a block are now considered line by line, and block bodies are no longer misread as YAML keys.
- `--include` can now narrow the plan: CLI include patterns replace the default `"*"` (a wildcard is redundant next to explicit patterns), while explicit config include rules are still unioned in. Previously the flag appended to `["*"]` and matched everything. 52 tests.

### Changed

- `report` validates the saved report's structure before rendering: a hand-edited or truncated file is one clean usage error listing the missing fields instead of a renderer stack trace.

## [0.1.0] - 2026-12-04

### Added

- Initial public release: The upgrade bot that finishes the job — triage-and-research engine for npm dependency upgrades.
- 45 tests covering the CLI, core logic, invalid input and cross-platform paths.
- CI matrix (Node 20/22/24), CONTRIBUTING.md, SECURITY.md with a direct security contact.
- Zero runtime dependencies; Node >= 20; Apache-2.0 licensed.
