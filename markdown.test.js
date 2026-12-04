import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { directoryRoute, documentRoute, loadDocuments } from './markdown.mjs';

function fixture(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'nemo-markdown-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [relative, content] of Object.entries(files)) {
    const destination = join(root, relative);
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, content);
  }
  return root;
}

test('reads source Markdown recursively, metadata, locales and deterministic routes', t => {
  const root = fixture(t, {
    'posts/系统设计/Agent 架构.md': '---\ntitle: Agent 架构\ndescription: Agent 工具设计与系统集成。\ndate: 2026-12-03\nlang: zh-CN\ntags: [AI, Architecture, AI]\n---\n# Agent 架构\n\n正文。\n\n## 设计\n\n- 项目一\n',
    'misc/tools.md': '# Developer **tools**\n\nA useful description with **formatting**.\n',
    'posts/ignore.txt': 'not a markdown document',
    'posts/.hidden/secret.md': '# Hidden',
  });
  const documents = loadDocuments(root);
  assert.equal(documents.length, 2);
  const [post, misc] = documents;
  assert.deepEqual({ section: post.section, relativePath: post.relativePath, title: post.title, description: post.description, language: post.language, date: post.date, tags: post.tags },
    { section: 'posts', relativePath: '系统设计/Agent 架构.md', title: 'Agent 架构', description: 'Agent 工具设计与系统集成。', language: 'zh', date: '2026-12-03', tags: ['AI','Architecture'] });
  assert.equal(post.virtualPath, '/home/nemo/posts/系统设计/Agent 架构.md');
  assert.equal(documentRoute(post), 'posts/' + encodeURIComponent('系统设计') + '/agent-' + encodeURIComponent('架构') + '/');
  assert.equal(post.markdown, '# Agent 架构\n\n正文。\n\n## 设计\n\n- 项目一\n');
  assert.doesNotMatch(post.html, /<h1>/);
  assert.match(post.html, /<h2>设计<\/h2>/);
  assert.match(post.html, /<li>项目一<\/li>/);
  assert.equal(misc.title, 'Developer tools');
  assert.equal(misc.description, 'A useful description with formatting.');
  assert.equal(misc.language, 'en');
  assert.equal(documentRoute(misc), 'en/misc/tools/');
  assert.equal(directoryRoute('posts', 'en'), 'en/posts/');
  assert.deepEqual(loadDocuments(root).map(doc => doc.id), documents.map(doc => doc.id));
});

test('safe HTML and permitted links; metadata title does not introduce a second H1', t => {
  const root = fixture(t, {
    'posts/safe.md': '---\ntitle: A separate title\nlang: en\n---\n# Actual headline\n\n## Details\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert%281%29) [safe](https://example.com) [example](mailto:x@example.com)\n\n`<script>`\n',
  });
  const [doc] = loadDocuments(root);
  assert.equal(doc.title, 'A separate title');
  assert.doesNotMatch(doc.html, /<h1>|<script>|href="javascript:/i);
  assert.match(doc.html, /<h2>Actual headline<\/h2>/);
  assert.match(doc.html, /<h3>Details<\/h3>/);
  assert.match(doc.html, /&lt;script&gt;/);
  assert.match(doc.html, /href="https:\/\/example.com"/);
  assert.match(doc.html, /href="mailto:x@example.com"/);
});

test('cross-links resolve to generated document paths across languages and directories', t => {
  const root = fixture(t, {
    'posts/start.md': '# Start Here\n\n[中文](../misc/中文.md#intro)\n\n[Next](nested/Next%20Page.md)\n',
    'misc/中文.md': '# 中文\n\n说明。\n',
    'posts/nested/Next Page.md': '# Next Page\n\n[Back](../start.md)\n',
  });
  const docs = loadDocuments(root);
  const start = docs.find(doc => doc.relativePath === 'start.md');
  assert.equal(start.language, 'zh'); // Han text in the body triggers zh unless lang is explicit.
  // Override the mixed-language detection by using explicit metadata when needed.
  const next = docs.find(doc => doc.relativePath === 'nested/Next Page.md');
  assert.match(start.html, new RegExp('href="../../misc/' + encodeURIComponent('中文') + '/#intro"'));
  assert.match(start.html, /href="\.\.\/\.\.\/en\/posts\/nested\/next-page\/"/);
  assert.match(next.html, /href="\.\.\/\.\.\/\.\.\/\.\.\/posts\/start\/"/);
});

test('rejects route collisions and invalid frontmatter', t => {
  const collision = fixture(t, {'posts/Foo Bar.md':'# One','posts/foo-bar.md':'# Two'});
  assert.throws(() => loadDocuments(collision), /route collision/);
  const badDate = fixture(t, {'posts/a.md':'---\ndate: 2026-02-30\n---\n# A'});
  assert.throws(() => loadDocuments(badDate), /valid calendar date/);
  const badLang = fixture(t, {'posts/a.md':'---\nlang: xx\n---\n# A'});
  assert.throws(() => loadDocuments(badLang), /unsupported lang/);
  const badYaml = fixture(t, {'misc/a.md':'---\ntitle: [bad\n---\n# A'});
  assert.throws(() => loadDocuments(badYaml), /invalid YAML/);
});

test('ignores symlinked files and missing sections', t => {
  const root = fixture(t, { 'posts/a.md': '# A', 'outside.md': '# Outside' });
  symlinkSync(join(root, 'outside.md'), join(root, 'posts', 'b.md'));
  symlinkSync(root, join(root, 'misc'));
  assert.equal(loadDocuments(root).length, 1);
});

const pixelPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVQImWNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==', 'base64');

test('local raster images are content-addressed, deduplicated and rewritten relative to article routes', t => {
  const root = fixture(t, {
    'posts/nested/pictures.md': '# Pictures\n\n![a](../images/pixel%20one.png)\n\n![b](/posts/images/pixel%20one.png?version=1)\n\n![remote](https://example.com/image.jpg)\n',
    'posts/images/pixel one.png': pixelPng,
  });
  const [doc] = loadDocuments(root);
  assert.equal(doc.assets.length, 1);
  const [asset] = doc.assets;
  assert.equal(asset.sourcePath, join(root, 'posts/images/pixel one.png'));
  assert.match(asset.outputPath, /^assets\/content-images\/[a-f0-9]{64}\.png$/);
  assert.ok(doc.html.includes('src="../../../../' + asset.outputPath + '"'));
  assert.ok(doc.html.includes('src="../../../../' + asset.outputPath + '?version=1"'));
  assert.ok(doc.html.includes('src="https://example.com/image.jpg"'));
  assert.equal((doc.html.match(/loading="lazy"/g) || []).length, 3);
  assert.equal((doc.html.match(/decoding="async"/g) || []).length, 3);
});

test('rejects missing, non-raster, mismatched-signature, hidden and outside-collection local images', t => {
  const missing = fixture(t, {'posts/a.md':'# A\n\n![x](missing.png)'});
  assert.throws(() => loadDocuments(missing), /posts\/a\.md: image "missing.png": local image not found/);
  const svg = fixture(t, {'posts/a.md':'# A\n\n![x](vector.svg)', 'posts/vector.svg':'<svg/>'});
  assert.throws(() => loadDocuments(svg), /unsupported image format/);
  const mislabeled = fixture(t, {'posts/a.md':'# A\n\n![x](vector.png)', 'posts/vector.png':'<svg/>'});
  assert.throws(() => loadDocuments(mislabeled), /signature does not match/);
  const hidden = fixture(t, {'posts/a.md':'# A\n\n![x](.secret.png)', 'posts/.secret.png':pixelPng});
  assert.throws(() => loadDocuments(hidden), /hidden paths/);
  const outside = fixture(t, {'posts/a.md':'# A\n\n![x](../outside.png)', 'outside.png':pixelPng});
  assert.throws(() => loadDocuments(outside), /must resolve inside posts\/ or misc\//);
  const encodedEscape = fixture(t, {'posts/a.md':'# A\n\n![x](%2e%2e%2foutside.png)', 'outside.png':pixelPng});
  assert.throws(() => loadDocuments(encodedEscape), /must resolve inside/);
});

test('rejects symlinked images and symlinked ancestor directories', t => {
  const root = fixture(t, {'posts/a.md':'# A\n\n![x](linked.png)', 'outside.png':pixelPng});
  symlinkSync(join(root, 'outside.png'), join(root, 'posts', 'linked.png'));
  assert.throws(() => loadDocuments(root), /symbolic links/);
  const nested = fixture(t, {'misc/a.md':'# A\n\n![x](linked/image.png)', 'outside/image.png':pixelPng});
  symlinkSync(join(nested, 'outside'), join(nested, 'misc', 'linked'));
  assert.throws(() => loadDocuments(nested), /symbolic links/);
});
