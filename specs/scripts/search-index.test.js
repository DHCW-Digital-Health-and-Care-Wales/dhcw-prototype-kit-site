import { describe, it, expect } from 'vitest';
import { buildIndex, render, toText } from '../../scripts/build-search-index.js';

describe('search index', () => {
  const index = buildIndex();
  const byUrl = Object.fromEntries(index.map((entry) => [entry.u, entry]));

  it('holds every page except the search page', () => {
    expect(index).toHaveLength(28);
    expect(byUrl['search.html']).toBeUndefined();
    expect(byUrl['cookie-policy.html']).toBeTruthy();
  });

  it('gives every page a title and a description, with no template code in them', () => {
    for (const entry of index) {
      expect(entry.t, entry.u).toBeTruthy();
      expect(entry.d, entry.u).toBeTruthy();
      expect(entry.t + entry.d + entry.b, entry.u).not.toMatch(/\{\{|\{%/);
    }
  });

  it('says which guide a step belongs to, because two guides have steps with the same name', () => {
    expect(byUrl['create-a-new-prototype/make-your-first-change.html'].c).toBe('Create a new prototype');
    expect(byUrl['work-on-an-existing-prototype/make-your-first-change.html'].c).toBe('Work on an existing prototype');
  });

  it('turns markup and entities into plain text', () => {
    expect(toText('<p>Use <a href="#">links</a> &amp; &quot;buttons&quot;</p>')).toBe('Use links & "buttons"');
  });

  it('is written as a script that sets window.NHSW_SEARCH_INDEX', () => {
    expect(new Function('window', `${render(index)}; return window.NHSW_SEARCH_INDEX;`)({})).toEqual(index);
  });
});
