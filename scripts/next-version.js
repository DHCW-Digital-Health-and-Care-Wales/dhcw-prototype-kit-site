'use strict';

// Works out the next version of the site from the commit messages since the
// last release tag, in the same way as dhcw-design-system:
//
//   feat!: or BREAKING CHANGE:  major (minor while the version is below 1.0.0)
//   feat:                       minor
//   fix:                        patch
//
// Only commits that change the website count. A "Release-As: x.y.z" line in a
// commit message forces that version.

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const HEADER = /^(\w+)(?:\([^)]*\))?(!)?:\s*\S/;
const LEVELS = ['patch', 'minor', 'breaking'];
const SITE_PATHS = ['src/', '_config.yml'];

function parse(version) {
  const match = SEMVER.exec(version);
  if (!match) throw new Error(`"${version}" is not a plain x.y.z version.`);
  return match.slice(1).map(Number);
}

function isNewer(a, b) {
  const left = parse(a);
  const right = parse(b);
  const index = left.findIndex((number, i) => number !== right[i]);
  return index !== -1 && left[index] > right[index];
}

function changesSite(files) {
  return files.some((file) => SITE_PATHS.some((site) => (site.endsWith('/') ? file.startsWith(site) : file === site)));
}

function levelOf(message) {
  const match = HEADER.exec(message.split('\n')[0]);
  if (!match) return null;
  if (match[2] || /^BREAKING[ -]CHANGE:/m.test(message)) return 'breaking';
  return { feat: 'minor', fix: 'patch' }[match[1]] || null;
}

function bump(current, level) {
  const [major, minor, patch] = parse(current);
  if (level === 'breaking' && major > 0) return `${major + 1}.0.0`;
  if (level === 'patch') return `${major}.${minor}.${patch + 1}`;
  return `${major}.${minor + 1}.0`;
}

// Each commit is { message, files }, newest first.
function nextVersion(current, allCommits) {
  const commits = allCommits.filter(({ message }) => !message.startsWith('chore(release):'));

  const forced = commits.map(({ message }) => /^Release-As:\s*(\d+\.\d+\.\d+)\s*$/im.exec(message)).find(Boolean);
  if (forced && isNewer(forced[1], current)) return { release: true, version: forced[1], reason: 'a Release-As line' };

  const levels = commits.filter(({ files }) => changesSite(files)).map(({ message }) => levelOf(message));
  const top = LEVELS.filter((level) => levels.includes(level)).pop();
  if (!top) return { release: false, version: current, reason: 'no feat, fix or breaking commit has changed the website since the last release' };
  return { release: true, version: bump(current, top), reason: `a ${top} change` };
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function latestTag(cwd) {
  return git(['tag', '--list', 'v*', '--sort=-v:refname'], cwd)
    .split('\n')
    .find((tag) => SEMVER.test(tag.slice(1)));
}

// A merge commit lists what it changed against its first parent, so a merge
// titled feat or fix counts like any other commit.
function commitsSince(tag, cwd) {
  return git(['log', tag ? `${tag}..HEAD` : 'HEAD', '--format=%x1d%B%x1e', '--name-only', '--diff-merges=first-parent'], cwd)
    .split('\x1d')
    .filter((entry) => entry.includes('\x1e'))
    .map((entry) => {
      const [message, files] = entry.split('\x1e');
      return { message: message.trim(), files: files.split('\n').map((file) => file.trim()).filter(Boolean) };
    });
}

function determine(cwd = ROOT) {
  const tag = latestTag(cwd);
  const current = tag ? tag.slice(1) : JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8')).version;
  return { current, ...nextVersion(current, commitsSince(tag, cwd)) };
}

if (require.main === module) {
  const { release, version, current, reason } = determine();
  console.log(release ? `Releasing ${version} (from ${current}) because of ${reason}.` : `No release: ${reason}. The version stays ${current}.`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `release=${release}\nversion=${version}\n`);
}

module.exports = { nextVersion, determine };
