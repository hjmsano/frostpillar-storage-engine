# Spec: Toolchain and Dependency Automation

Status: Active
Version: 0.1
Last Updated: 2026-12-23

## 1. Scope

This spec defines the development toolchain, how dependencies are pinned, and how updates are proposed and merged. It does not change what the published package requires from its users.

## 2. Toolchain Contract

- Development, CI and release MUST use Node.js 26 (`.nvmrc`, workflows, Dev Container).
- The published package MUST keep `engines.node` at `>=24.0.0` and `engines.pnpm` at `>=10.0.0`. CI MUST run the tests on Node.js 24 as well.
- `@types/node` MUST stay on major 24, so that the code cannot use an API that Node.js 24 lacks.
- `packageManager` MUST pin pnpm 12 by exact version and SHA-512 hash.
- pnpm settings MUST live in `pnpm-workspace.yaml`. pnpm 11 and later read only authentication and registry settings from `.npmrc`.
- `tsc` MUST be TypeScript 7, installed as `typescript-7`. The name `typescript` MUST resolve to the TypeScript 6 API until `typescript-eslint` supports version 7.
- A Dev Container with Node.js 26 MUST be provided.

## 3. Pinning Contract

- Every GitHub Action MUST be pinned to a full commit SHA, followed by a comment with its version.
- Every entry in `dependencies` and `devDependencies` MUST be an exact version, and `saveExact` MUST be `true`.
- Every package in `pnpm-lock.yaml` MUST have a SHA-512 integrity hash.

## 4. Dependabot Contract (`.github/dependabot.yml`)

- MUST cover `npm` and `github-actions` at `/`, daily, with a 5-day cooldown. `@frostpillar/*` packages are exempt, as they are from `minimumReleaseAge`.
- MUST group minor and patch updates of development packages into one pull request, and all GitHub Actions updates into another.
- MUST ignore major updates of `typescript` and `@types/node`.
- MUST use the commit prefix `fix` for runtime dependencies, so that Release Please proposes a release, and `chore` for everything else.
- Dependabot is the only dependency updater. `renovate.json` MUST NOT exist.

## 5. Auto-merge Contract (`.github/workflows/auto-merge.yml`)

- MUST run only on pushes to `dependabot/**` by `dependabot[bot]`.
- MUST NOT check out or run pull request code.
- MUST ignore its own check run and require `lint-and-test` by name.
- MUST merge only when every other check has passed and the pull request is not behind `main`.
- A merge made with `GITHUB_TOKEN` does not start `push` workflows, so CI and Release Please do not run after an auto-merge. CI has already tested the same content, and Release Please reads all new commits on the next push.
