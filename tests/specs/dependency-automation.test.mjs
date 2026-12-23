import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';

const readGithubFile = (name) => readFileSync(`.github/${name}`, 'utf8');

test('Dependabot is the only updater and groups updates', () => {
  const { updates } = parse(readGithubFile('dependabot.yml'));
  const [npm, actions] = updates;

  assert.equal(existsSync('renovate.json'), false);
  assert.deepEqual(
    updates.map((update) => update['package-ecosystem']),
    ['npm', 'github-actions'],
  );
  for (const update of updates) {
    assert.equal(update.directory, '/');
    assert.equal(update.schedule.interval, 'daily');
    assert.equal(update.cooldown['default-days'], 5);
  }
  assert.deepEqual(npm.cooldown.exclude, ['@frostpillar/*']);
  assert.deepEqual(npm.groups, {
    'npm-dev-minor-patch': {
      'dependency-type': 'development',
      'update-types': ['minor', 'patch'],
    },
  });
  assert.deepEqual(
    npm.ignore,
    ['typescript', '@types/node'].map((name) => ({
      'dependency-name': name,
      'update-types': ['version-update:semver-major'],
    })),
  );
  assert.deepEqual(actions.groups, { 'github-actions': { patterns: ['*'] } });
});

test('only runtime dependency updates lead to a package release', () => {
  const [npm, actions] = parse(readGithubFile('dependabot.yml')).updates;

  assert.deepEqual(npm['commit-message'], {
    prefix: 'fix',
    'prefix-development': 'chore',
  });
  assert.deepEqual(actions['commit-message'], { prefix: 'chore' });
});

test('auto-merge runs only for Dependabot and never runs its code', () => {
  const workflow = parse(readGithubFile('workflows/auto-merge.yml'));

  assert.deepEqual(workflow.on, { push: { branches: ['dependabot/**'] } });
  for (const job of Object.values(workflow.jobs)) {
    assert.equal(job.if, "github.actor == 'dependabot[bot]'");
    assert.ok(job.steps.every((step) => step.uses === undefined));
  }
});

test('auto-merge requires CI and an up-to-date branch', () => {
  const workflow = readGithubFile('workflows/auto-merge.yml');
  const required = /REQUIRED_CHECK: (\S+)/.exec(workflow)?.[1] ?? '';
  const guard = workflow.indexOf('.behind_by');

  assert.ok(required in parse(readGithubFile('workflows/ci.yml')).jobs);
  assert.match(workflow, /select\(\.name != env\.SELF_JOB\)/);
  assert.ok(guard > -1 && guard < workflow.indexOf('gh pr merge'));
});
