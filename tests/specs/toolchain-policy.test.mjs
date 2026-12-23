import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { parse } from 'yaml';

const readRepoFile = (...segments) =>
  readFileSync(path.resolve(process.cwd(), ...segments), 'utf8');

const packageJson = JSON.parse(readRepoFile('package.json'));

const nodeVersion = (workflow, job) =>
  parse(readRepoFile('.github/workflows', workflow)).jobs[job]?.steps.find(
    (step) => step.with?.['node-version'] !== undefined,
  )?.with['node-version'];

test('development uses Node 26 while the package supports Node 24', () => {
  assert.equal(readRepoFile('.nvmrc').trim(), 'v26');
  assert.equal(packageJson.engines.node, '>=24.0.0');
  assert.equal(packageJson.engines.pnpm, '>=10.0.0');
  assert.match(packageJson.devDependencies['@types/node'], /^\^?24\./);

  assert.equal(nodeVersion('ci.yml', 'test-node-24'), '24.x');
  assert.equal(nodeVersion('ci-release.yml', 'release'), '26.x');
});

test('pnpm 12 is pinned by SHA-512 and its settings live in pnpm-workspace.yaml', () => {
  assert.match(
    packageJson.packageManager,
    /^pnpm@12\.\d+\.\d+\+sha512\.[0-9a-f]{128}$/,
  );

  const settings = parse(readRepoFile('pnpm-workspace.yaml'));
  assert.equal(settings.engineStrict, true);
  assert.equal(settings.minimumReleaseAge, 7200);
  assert.deepEqual(settings.allowBuilds, { esbuild: true });
  assert.equal(existsSync('.npmrc'), false);
});

test('tsc is TypeScript 7 and tools import the TypeScript 6 API', () => {
  const installedVersion = (name) =>
    JSON.parse(readRepoFile('node_modules', name, 'package.json')).version;

  assert.match(
    packageJson.devDependencies['typescript-7'] ?? '',
    /^npm:typescript@/,
  );
  assert.match(installedVersion('typescript-7'), /^7\./);
  assert.match(installedVersion('typescript'), /^6\./);
});

test('dependencies are pinned to exact versions with SHA-512 hashes', () => {
  const unpinned = Object.entries({
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  }).filter(
    ([, spec]) => !/^(npm:(@[^/@]+\/)?[^/@]+@)?\d+\.\d+\.\d+$/.test(spec),
  );
  assert.deepEqual(unpinned, []);
  assert.equal(parse(readRepoFile('pnpm-workspace.yaml')).saveExact, true);

  const resolutions =
    readRepoFile('pnpm-lock.yaml').match(/resolution: \{.*\}/g) ?? [];
  assert.ok(resolutions.length > 0);
  assert.deepEqual(
    resolutions.filter((entry) => !entry.includes('integrity: sha512-')),
    [],
  );
});

test('GitHub Actions are pinned to commit SHAs with a version comment', () => {
  for (const file of readdirSync('.github/workflows')) {
    const uses =
      readRepoFile('.github/workflows', file).match(/^\s*(- )?uses:.*$/gm) ??
      [];
    assert.deepEqual(
      uses.filter((line) => !/@[0-9a-f]{40} # v\d+\.\d+\.\d+$/.test(line)),
      [],
    );
  }
});
