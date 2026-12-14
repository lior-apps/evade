# Evade core: engine plus the platform-native shells. Contract: ~/Web/apps/app-machine/CROSS_PLATFORM.md
SHELL := /bin/bash
CORE := .
export CARGO_BUILD_JOBS := 4

.PHONY: fmt lint test deny check

fmt:
	cargo fmt

lint:
	cargo fmt --check
	cargo clippy --all-targets -- -D warnings

test:
	cargo test

deny:
	cargo deny check

check: lint test deny
