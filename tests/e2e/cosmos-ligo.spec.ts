import { test, expect, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const SCRIPT = path.join(ROOT, '.github/harness/scripts/entangle.mjs');

type Fixture = { root: string; script: string; base: string; head: string };
type FixtureOptions = { changedPath?: string; deleted?: boolean };

function git(root: string, args: string[]) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout.trim();
}

function createGitFixture({ changedPath = 'src/hub%file.js', deleted = false }: FixtureOptions = {}): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cosmos-ligo-'));
  const script = path.join(root, '.github/harness/scripts/entangle.mjs');
  fs.mkdirSync(path.dirname(script), { recursive: true });
  fs.copyFileSync(SCRIPT, script);

  const write = (file: string, contents: string) => {
    const target = path.join(root, ...file.split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents, 'utf8');
  };

  write('src/hub%file.js', 'export const version = 1;\n');
  write('src/other.js', 'export const unrelated = 1;\n');
  for (let index = 1; index <= 10; index++) {
    write(`referrers/source-${String(index).padStart(2, '0')}.md`, `Reference: '../src/hub%file.js'\n`);
  }
  write('tests/hub.spec.ts', `Reference: '../src/hub%file.js'\n`);
  write('src/bridge.md', `Reference: '../referrers/source-01.md'\n`);

  git(root, ['init', '--quiet']);
  git(root, ['config', 'user.name', 'Harness LIGO Test']);
  git(root, ['config', 'user.email', 'harness-ligo@example.invalid']);
  git(root, ['add', '--all']);
  git(root, ['commit', '--quiet', '-m', 'fixture base']);
  const base = git(root, ['rev-parse', 'HEAD']);

  const target = path.join(root, ...changedPath.split('/'));
  if (deleted) fs.rmSync(target, { force: true });
  else fs.appendFileSync(target, '\n// refactored\n', 'utf8');
  git(root, ['add', '--all']);
  git(root, ['commit', '--quiet', '-m', 'fixture head']);
  const head = git(root, ['rev-parse', 'HEAD']);
  return { root, script, base, head };
}

function runChanged(fixture: Fixture, args: string[]) {
  return spawnSync('node', [fixture.script, '--changed', ...args], {
    cwd: fixture.root,
    encoding: 'utf8',
    timeout: 30_000,
  });
}

function cleanFixture(fixture: Fixture) {
  fs.rmSync(fixture.root, { recursive: true, force: true });
}

async function openCosmos(page: Page) {
  await page.goto('/cosmos/index.html');
  await page.keyboard.press('Escape');
}

test.describe('Cosmos LIGO Station — refactor hub preflight', () => {
  test('computes changed hub, two-hop refs and advisory tests from a real temporary Git diff', () => {
    const fixture = createGitFixture();
    try {
      const result = runChanged(fixture, ['--base', fixture.base, '--head', fixture.head, '--json']);
      expect(result.status, result.stderr).toBe(0);
      const report = JSON.parse(result.stdout);

      expect(report.changedPaths).toEqual(['src/hub%file.js']);
      expect(report.alerts).toHaveLength(1);
      expect(report.alerts[0].file).toBe('src/hub%file.js');
      expect(report.alerts[0].refs).toBe(11);
      expect(report.alerts[0].blastRadius).toContainEqual(expect.objectContaining({ file: 'src/bridge.md', hop: 2 }));
      expect(report.alerts[0].testSet).toContainEqual(expect.objectContaining({ file: 'tests/hub.spec.ts' }));
      expect(report.unscannedPaths).toEqual([]);
      expect(report.verification.testsExecuted).toBe(false);
      expect(report.verification.required).toBe(true);
      expect(report.method).toContain('not runtime impact');
    } finally {
      cleanFixture(fixture);
    }
  });

  test('reports an unrelated changed file as no hub found, never as verified safe', () => {
    const fixture = createGitFixture({ changedPath: 'src/other.js' });
    try {
      const result = runChanged(fixture, ['--base', fixture.base, '--head', fixture.head, '--json']);
      expect(result.status, result.stderr).toBe(0);
      const report = JSON.parse(result.stdout);

      expect(report.changedPaths).toEqual(['src/other.js']);
      expect(report.alerts).toEqual([]);
      expect(report.noHubMatched).toBe(true);
      expect(report.unscannedPaths).toEqual([]);
      expect(report.verification.testsExecuted).toBe(false);
      expect(report.disclaimer).toMatch(/does not prove.*safe/i);
    } finally {
      cleanFixture(fixture);
    }
  });

  test('warns when a changed file was deleted and escapes file paths in GitHub annotations', () => {
    const fixture = createGitFixture({ deleted: true });
    try {
      const result = runChanged(fixture, [
        '--base', fixture.base,
        '--head', fixture.head,
        '--github-actions',
        '--json',
      ]);
      expect(result.status, result.stderr).toBe(0);
      const report = JSON.parse(result.stdout);

      expect(report.changedPaths).toEqual(['src/hub%file.js']);
      expect(report.unscannedPaths).toEqual(['src/hub%file.js']);
      expect(report.verification.required).toBe(true);
      expect(report.verification.testsExecuted).toBe(false);
      expect(result.stdout).toContain('::warning file=src/hub%25file.js');
      expect(result.stdout).toContain('deleted or unavailable in the scanned base');
    } finally {
      cleanFixture(fixture);
    }
  });

  test('rejects malformed commit IDs and missing base/head arguments', () => {
    const fixture = createGitFixture();
    try {
      const malformed = runChanged(fixture, ['--base', 'main', '--head', fixture.head, '--json']);
      expect(malformed.status).toBe(2);
      expect(malformed.stderr).toContain('40-character commit SHA');

      const missing = runChanged(fixture, ['--base', fixture.base, '--json']);
      expect(missing.status).toBe(2);
      expect(missing.stderr).toContain('Usage');
    } finally {
      cleanFixture(fixture);
    }
  });

  test('annotates changed hub and exposes a static, honest Cosmos station', async ({ page }) => {
    const fixture = createGitFixture();
    try {
      const result = runChanged(fixture, [
        '--base', fixture.base,
        '--head', fixture.head,
        '--github-actions',
        '--json',
      ]);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain('::warning file=src/hub%25file.js,title=Refactor ripple');
      expect(result.stdout).toContain('11 incoming text references');
      expect(result.stdout).toContain('suggested preflight');
      expect(result.stdout).toContain('tests not executed');

      const reportStart = result.stdout.indexOf('{');
      const report = JSON.parse(result.stdout.slice(reportStart));
      expect(report.alerts).toHaveLength(1);
      expect(report.verification.testsExecuted).toBe(false);
    } finally {
      cleanFixture(fixture);
    }

    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await openCosmos(page);

    const section = page.locator('#lab');
    const station = section.locator('.lab-card').filter({ has: page.locator('.ligo-flow') });
    await expect(station).toHaveCount(1);
    await expect(station.locator('.lab-head h3')).toContainText('Gravitational Waves');
    await expect(station.locator('.lab-badge')).toContainText('LIGO');
    await expect(section.locator('.lab-card')).toHaveCount(13);
    await expect(section.locator('.section-head p')).toContainText('13 thí nghiệm');
    await expect(station.locator('.ligo-flow li')).toHaveCount(4);
    await expect(station).toContainText('≥10 file tham chiếu');
    await expect(station).toContainText('text-reference reachability');
    await expect(station).toContainText('not runtime impact');
    await expect(station).toContainText('testSet');
    await expect(station).toContainText('tests are not executed');
    await expect(station.locator('code')).toContainText('node .github/harness/scripts/entangle.mjs --changed');

    const links = station.locator('.ligo-sources a');
    await expect(links).toHaveCount(2);
    await expect(links.nth(0)).toHaveAttribute('href', /github\.com\/mrdanhdanh\/CLAUDE_VS\/blob\/main\/\.github\/workflows\/cosmos-ligo\.yml/);
    await expect(links.nth(1)).toHaveAttribute('href', /github\.com\/mrdanhdanh\/CLAUDE_VS\/blob\/main\/\.github\/harness\/scripts\/entangle\.mjs/);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
    expect(errors).toEqual([]);
  });

  test('fits the station without horizontal overflow at 375, 768, and 1280px', async ({ page }) => {
    await openCosmos(page);
    const station = page.locator('#lab .lab-card').filter({ has: page.locator('.ligo-flow') });
    await station.scrollIntoViewIfNeeded();

    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const bounds = await station.evaluate((element) => {
        const card = element.getBoundingClientRect();
        return {
          documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          items: [...element.querySelectorAll('.ligo-flow li')].map((item) => {
            const rect = item.getBoundingClientRect();
            return { left: rect.left - card.left, right: rect.right - card.right };
          }),
        };
      });
      expect(bounds.documentOverflow, `document overflow at ${width}px`).toBeLessThanOrEqual(1);
      for (const item of bounds.items) {
        expect(item.left, `flow item left overflow at ${width}px`).toBeGreaterThanOrEqual(-1);
        expect(item.right, `flow item right overflow at ${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('protects the read-only PR workflow and refreshes the static graph during Pages deploy', () => {
    const ligoWorkflow = fs.readFileSync(path.join(ROOT, '.github/workflows/cosmos-ligo.yml'), 'utf8');
    expect(ligoWorkflow).toContain('pull_request_target:');
    expect(ligoWorkflow).toContain('contents: read');
    expect(ligoWorkflow).not.toMatch(/(?:contents|pull-requests):\s*write/);
    expect(ligoWorkflow).toContain('persist-credentials: false');
    expect(ligoWorkflow).toContain('refs/pull/');
    expect(ligoWorkflow).toContain('git config --local --unset-all');
    expect(ligoWorkflow).toContain('--github-actions');
    expect(ligoWorkflow).not.toContain('npm test');
    expect(ligoWorkflow).not.toContain('npm install');

    const pagesWorkflow = fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8');
    expect(pagesWorkflow).toContain('entangle.mjs --graph --out www/cosmos/graph.json');
  });

  test('reconciles the shipped LIGO and Wormhole topics and retains four real roadmap proposals', async ({ page }) => {
    await openCosmos(page);
    const future = page.locator('#future');
    await expect(future.locator('.future-card')).toHaveCount(4);
    await expect(future.locator('.future-card .eta')).toHaveCount(4);
    await expect(future).toContainText('12 hướng cũ đã ship');
    await expect(future).toContainText('còn 4 đề tài');
    await expect(future).not.toContainText('Gravitational Waves');
    await expect(future).not.toContainText('Trạm LIGO');
    await expect(future).not.toContainText('Wormhole');
    await expect(future).toContainText('Light Echo');
    await expect(future).toContainText('Cosmic Ray');
    await expect(future).toContainText('Supernova');
    await expect(future).toContainText('Event Horizon Lock');
  });
});
