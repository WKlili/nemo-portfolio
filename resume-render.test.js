import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderAboutHTML } from './resume-render.js';
import { tree, englishTree, profile } from './content.js';

test('the complete résumé is semantic HTML with a single identity heading in each language', () => {
  for (const files of [tree, englishTree]) {
    const html = renderAboutHTML(files['/home/elio/about.txt'].content, profile);
    assert.match(html, /^<article class="resume-article output-text">/);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.equal((html.match(/<h2\b/g) || []).length, 4);
    assert.match(html, /<h3\b/);
    assert.match(html, /<h4\b/);
    assert.match(html, /<ul class="resume-points"><li>/);
    assert.ok(html.includes(profile.github));
    assert.ok(html.includes('href="' + profile.x + '" target="_blank" rel="noopener noreferrer"'));
    assert.ok(html.includes('mailto:' + profile.email));
    assert.ok(html.includes('TypeScript'));
    assert.ok(html.includes('ChainIDE'));
    assert.ok(html.includes('PostgreSQL'));
  }
});
test('semantic renderer escapes arbitrary text instead of interpreting it as markup', () => {
  const html = renderAboutHTML('<script>bad</script>\nRole\nCity\n\n# Contact\n\n<img src=x>', profile);
  assert.doesNotMatch(html, /<script>|<img /);
  assert.match(html, /&lt;script&gt;/);
});
test('skill wrapping preserves separators, escaped text and deliberate line breaks', () => {
  const text = 'Name\nRole\nCity\n\n# 专业能力\n\n工具\n  多 Agent 隔离 · React 19\n  <script> · CI/CD';
  const html = renderAboutHTML(text, profile);
  assert.ok(html.includes('<p class="resume-stack"><span>多 Agent 隔离 ·</span> <span>React 19</span><br><span>&lt;script&gt; ·</span> <span>CI/CD</span></p>'));
});
