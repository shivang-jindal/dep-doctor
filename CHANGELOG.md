# Changelog

All notable changes to `dep-doctor` are documented here. Format: Keep a Changelog; versioning: SemVer.

## [Unreleased]

### Fixed

- `--include` can now narrow the plan: CLI include patterns replace the default `"*"` (a wildcard is redundant next to explicit patterns), while explicit config include rules are still unioned in. Previously the flag appended to `["*"]` and matched everything. 52 tests.

### Changed

- `report` validates the saved report's structure before rendering: a hand-edited or truncated file is one clean usage error listing the missing fields instead of a renderer stack trace.

## [0.1.0] - 2026-12-04

### Added

- Initial public release: The upgrade bot that finishes the job — triage-and-research engine for npm dependency upgrades.
- 45 tests covering the CLI, core logic, invalid input and cross-platform paths.
- CI matrix (Node 20/22/24), CONTRIBUTING.md, SECURITY.md with a direct security contact.
- Zero runtime dependencies; Node >= 20; Apache-2.0 licensed.
