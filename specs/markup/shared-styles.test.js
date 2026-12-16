import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = path.resolve(import.meta.dirname, '../../src');
const read = (file) => fs.readFileSync(path.join(src, file), 'utf8');

describe('the site uses the wide container', () => {
  it.each([
    ['_includes/header.html', 'nhsw-site-header__container--wide'],
    ['_includes/nav.html', 'nhsw-site-header__nav-container--wide'],
    ['_includes/phase-banner.html', 'nhsw-phase-banner__container--wide'],
    ['_includes/site-footer.html', 'nhsw-site-footer__container--wide'],
    ['_layouts/guide.html', 'class="nhsw-wide-container"'],
    ['index.html', 'class="nhsw-wide-container"'],
    ['index.html', 'nhsw-site-header__container--wide'],
  ])('%s uses %s', (file, name) => {
    expect(read(file)).toContain(name);
    expect(read(file)).not.toMatch(/nhsw-fluid-container|__container--fluid/);
  });
});

it('the breadcrumb uses the flush modifier', () => {
  expect(read('_includes/breadcrumb.html')).toContain('class="nhsw-breadcrumb nhsw-breadcrumb--flush"');
});
