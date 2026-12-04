import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { prepareOptimizedAssets, minifyPage, sizeStats } from './optimize.mjs';

test('browser assets become one deterministic, content-hashed ESM payload', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'nemo-optimize-'));
  try {
    const root = join(temp, 'src');
    const output = join(temp, 'dist');
    await mkdir(root);
    await writeFile(join(temp, 'package.json'), '{"type":"module"}');
    const text = 'a string with  meaningful spaces and unicode 中文. '.repeat(50);
    await writeFile(join(root, 'dependency.js'), 'export const message = ' + JSON.stringify(text));
    await writeFile(join(root, 'app.js'), "import { message } from './dependency.js';\nexport const result = message;\n");
    const sourceCss = '.example {\n  margin: 0px 0px 0px 0px;\n  content: "a  b";\n  color: #ffffff;\n}\n';
    await writeFile(join(root, 'style.css'), sourceCss);

    const first = await prepareOptimizedAssets(root, output);
    assert.match(first.scriptPath, /^assets\/app\.[a-f0-9]{12}\.js$/);
    const javascript = await readFile(join(output, first.scriptPath));
    assert.equal(first.scriptPath, 'assets/app.' + createHash('sha256').update(javascript).digest('hex').slice(0, 12) + '.js');
    assert.deepEqual(await readdir(join(output, 'assets')), [first.scriptPath.split('/')[1]]);
    const module = await import(pathToFileURL(join(output, first.scriptPath)).href);
    assert.equal(module.result, text);
    assert.ok(first.css.length < sourceCss.length);
    assert.match(first.css, /content:"a  b"/);
    assert.deepEqual(first.stats.javascript, sizeStats(javascript));
    assert.deepEqual(first.stats.css, sizeStats(first.css));
    assert.ok(first.stats.javascript.gzip < first.stats.javascript.raw);
    assert.ok(first.stats.javascript.brotli < first.stats.javascript.raw);

    const repeated = await prepareOptimizedAssets(root, output);
    assert.equal(repeated.scriptPath, first.scriptPath);
    await writeFile(join(output, 'assets', 'keep.txt'), 'not a generated asset');
    await writeFile(join(root, 'dependency.js'), 'export const message = "changed";');
    const changed = await prepareOptimizedAssets(root, output);
    assert.notEqual(changed.scriptPath, first.scriptPath);
    assert.deepEqual((await readdir(join(output, 'assets'))).sort(), [changed.scriptPath.split('/')[1], 'keep.txt'].sort());
  } finally {
    await rm(temp, {recursive:true, force:true});
  }
});

test('HTML minification preserves code, inline strings, structured data, and accessible semantic markup', async () => {
  const codeBlock = '  one\n    two &lt; three\n';
  const inlineScript = 'const greeting = "Hello  there";\nconsole.log(greeting);';
  const structuredData = '{\n  "@type": "Person",\n  "name": "Taylor  Example"\n}';
  const input = `<!doctype html>
<html lang="zh-CN" data-site-url="">
  <head>
    <!-- generated metadata -->
    <script type="application/ld+json">${structuredData}</script>
    <script>${inlineScript}</script>
  </head>
  <body>
    <main aria-label="简历">
      <article>
        <h1>Taylor Example</h1>
        <p>Some <strong>important words</strong> and more.</p>
        <pre><code>${codeBlock}</code></pre>
        <p class="resume-contact">Email    : chen@example.net</p>
        <span class="command-text">cat  about.txt</span>
        <a href="../" data-language="zh" aria-label="简体中文" aria-current="page">中</a>
      </article>
    </main>
  </body>
</html>`;
  const output = await minifyPage(input);
  assert.ok(output.length < input.length);
  assert.ok(output.includes('<pre><code>' + codeBlock + '</code></pre>'));
  assert.ok(output.includes('<script>' + inlineScript + '</script>'));
  assert.ok(output.includes('<script type="application/ld+json">' + structuredData + '</script>'));
  assert.ok(output.includes('<h1>Taylor Example</h1>'));
  assert.ok(output.includes('<p>Some <strong>important words</strong> and more.</p>'));
  assert.ok(output.includes('<p class="resume-contact">Email    : chen@example.net</p>'));
  assert.ok(output.includes('<span class="command-text">cat  about.txt</span>'));
  assert.ok(output.includes('data-site-url=""'));
  assert.ok(output.includes('aria-label="简体中文" aria-current="page"'));
  assert.ok(!output.includes('generated metadata'));
});
