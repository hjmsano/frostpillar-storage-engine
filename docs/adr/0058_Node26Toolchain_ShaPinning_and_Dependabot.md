# 58. Node.js 26 Toolchain, SHA Pinning and Dependabot

Date: 2026-12-23

## Status

Accepted

## Context

The development tools had not been updated since July, and the locked packages had many known advisories. Dependabot security updates failed because the affected packages were indirect. Renovate and Dependabot were both active.

## Decision

- Develop, test and release on Node.js 26 and pnpm 12. Keep `engines` unchanged for users and test on Node.js 24 too.
- Compile with TypeScript 7. Install the TypeScript 6 API next to it for `typescript-eslint`.
- Pin development dependencies to exact versions, GitHub Actions to commit SHAs, and pnpm to its SHA-512 hash.
- Replace Renovate with Dependabot, and merge its pull requests automatically when all checks pass.
- Shorten the minimum release age from 7 to 5 days, to match the Dependabot cooldown. Otherwise pnpm would reject versions that Dependabot proposes.

This follows `frostpillar-btree` ADR 0028.

## Alternatives Considered

- **Raise `engines.node` to 26**: Breaks users on Node.js 24, and the code does not need it.
- **Stay on TypeScript 5**: Falls behind the supported release line.
- **Keep Renovate**: Two updaters propose the same changes.

## Consequences

- pnpm 12 publishes to npm itself instead of calling the npm CLI. The next release is the first to use it with Trusted Publishing.
- Upgrading pnpm means changing its version and hash together.
