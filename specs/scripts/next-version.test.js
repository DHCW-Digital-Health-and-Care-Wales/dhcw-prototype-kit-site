import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { nextVersion, determine } from '../../scripts/next-version.js';

const page = (message) => ({ message, files: ['src/guides.html'] });

describe('the next version', () => {
  it.each([
    ['1.2.3', 'fix(navigation): correct a link', '1.2.4'],
    ['1.2.3', 'feat(guides): add a guide', '1.3.0'],
    ['1.2.3', 'feat(guides)!: change page addresses', '2.0.0'],
    ['1.2.3', 'fix: move a page\n\nBREAKING CHANGE: the old address has gone', '2.0.0'],
    ['0.1.0', 'feat!: change page addresses', '0.2.0'],
    ['0.0.0', 'feat: add the prototype kit website', '0.1.0'],
  ])('%s with "%s" becomes %s', (current, message, expected) => {
    expect(nextVersion(current, [page(message)])).toMatchObject({ release: true, version: expected });
  });

  it('uses the biggest change when there are several', () => {
    expect(nextVersion('1.2.3', [page('fix: a'), page('feat: b'), page('docs: c')]).version).toBe('1.3.0');
  });

  it.each(['docs(guides): reword a step', 'build(deps): update packages', 'Update guides', 'chore(release): v1.2.3'])('"%s" does not release', (message) => {
    expect(nextVersion('1.2.3', [page(message)])).toMatchObject({ release: false, version: '1.2.3' });
  });

  it('does not release a fix that leaves the website alone', () => {
    expect(nextVersion('1.2.3', [{ message: 'fix(tests): wait for the page', files: ['specs/e2e/landing.spec.js'] }]).release).toBe(false);
  });

  it('follows a Release-As line, but never goes backwards', () => {
    expect(nextVersion('0.4.0', [page('chore: go live\n\nRelease-As: 1.0.0')]).version).toBe('1.0.0');
    expect(nextVersion('1.2.3', [page('chore: old\n\nRelease-As: 1.0.0')]).release).toBe(false);
  });

  it('reads the commits since the last tag', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'next-version-'));
    const git = (...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { cwd });
    const commit = (message) => {
      fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
      fs.writeFileSync(path.join(cwd, 'src/index.html'), message);
      git('add', '.');
      git('commit', '-m', message);
    };
    try {
      git('init');
      fs.writeFileSync(path.join(cwd, 'package.json'), '{ "version": "0.0.0" }');
      commit('feat: add the website');
      expect(determine(cwd)).toMatchObject({ current: '0.0.0', release: true, version: '0.1.0' });
      git('tag', 'v0.1.0');
      expect(determine(cwd)).toMatchObject({ current: '0.1.0', release: false });
      commit('fix: correct a link');
      expect(determine(cwd)).toMatchObject({ current: '0.1.0', release: true, version: '0.1.1' });
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });
});
