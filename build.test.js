import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderIndex, renderPage, normalizeSiteUrl, renderRobots, renderSitemap, build, documentIndex } from './build.mjs';
import { loadDocuments, documentRoute } from './markdown.mjs';
import { makeStructuredData, siteCopy, pageUrl } from './site.config.mjs';

const fixture = 'https://portfolio.example.org/profile/';
const getJsonLd = html => JSON.parse(html.match(/<script type="application\/ld\+json" id="profile-jsonld">([^<]+)<\/script>/)[1]);

test('separate locale pages contain a single fully rendered résumé and no indexable preview metadata', () => {
  for (const language of ['zh','en']) {
    const html = renderIndex({language});
    assert.match(html,/data-prerendered-home/);
    assert.ok(html.includes('lang="'+siteCopy[language].lang+'"'));
    assert.ok(html.includes('<title>'+siteCopy[language].title+'</title>'));
    assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
    assert.doesNotMatch(html,/rel="canonical"|property="og:url"|data-copy-lang=/);
    assert.equal((html.match(/class="resume-article output-text"/g) || []).length,1);
    assert.equal((html.match(/<h1\b/g) || []).length,1);
    if (language === 'zh') {
      assert.match(html,/<h1 class="resume-name">chen\.h<\/h1>/);
      assert.match(html,/href="\.\/en\/" aria-label="English"/);
      assert.match(html,/href="\.\/posts\/"/);
      assert.doesNotMatch(html,/<h2>Professional Experience<\/h2>/);
    } else {
      assert.match(html,/<h1 class="resume-name">chen\.h<\/h1>/);
      assert.match(html,/href="\.\.\/" aria-label="简体中文"/);
      assert.match(html,/placeholder="Enter a command…"/);
      assert.doesNotMatch(html,/<h2>工作经历 \/ Professional Experience<\/h2>/);
    }
    assert.deepEqual([...html.matchAll(/data-open-path="([^"]+)"/g)].map(match => match[1]),["/home/elio/about.txt","/home/elio/posts","/home/elio/misc"]);
    assert.equal((html.match(/class="command-block"/g) || []).length,2);
    assert.match(html,/<span class="brand-mark" aria-hidden="true">~\/<\/span> elio\.sh<\/a>/);
    assert.deepEqual([...html.matchAll(/class="prompt-host">([^<]+)<\/span>/g)].map(match => match[1]),['elio','elio','elio']);
    assert.doesNotMatch(html,/\/home\/nemo|guest@nemo|nemo\.sh/);
    assert.ok(html.indexOf('localStorage.getItem("chen-sh-theme")') < html.indexOf('<style>'));
    assert.doesNotMatch(html,/\{\{[A-Z_]+\}\}/);
    assert.match(html,/© <span id="year">2026<\/span> chen\.h/);
    assert.equal(getJsonLd(html)['@type'],'ProfilePage');
    assert.ok(html.includes('href="https://x.com/MoganAcid" target="_blank" rel="noopener noreferrer"'));
  }
  assert.match(renderRobots(),/Disallow: \//);
});

test('production metadata is localized, canonical, reciprocal and grounded in résumé facts', () => {
  for (const language of ['zh','en']) {
    const html = renderIndex({language,siteUrl:fixture});
    const url = pageUrl(language,fixture);
    assert.ok(html.includes('data-site-url="'+fixture+'"'));
    assert.ok(html.includes('<link rel="canonical" href="'+url+'">'));
    assert.ok(html.includes('<link rel="alternate" hreflang="zh-CN" href="'+fixture+'">'));
    assert.ok(html.includes('<link rel="alternate" hreflang="en" href="'+fixture+'en/">'));
    assert.ok(html.includes('<link rel="alternate" hreflang="x-default" href="'+fixture+'">'));
    assert.match(html,/<meta name="robots" content="index,follow,/);
    const schema = getJsonLd(html);
    assert.deepEqual(schema,makeStructuredData(language,fixture));
    assert.equal(schema.mainEntity['@id'],fixture+'#person');
    assert.deepEqual(schema.mainEntity.sameAs,['https://github.com/WKlili','https://x.com/MoganAcid']);
    assert.deepEqual(schema.mainEntity.alternateName,['chen.h','elio']);
    assert.equal(schema.mainEntity.name,'chen.h');
    assert.equal(siteCopy[language].personName,'chen.h');
    assert.ok(schema.description.startsWith('chen.h'));
    assert.match(html,/<meta property="og:site_name" content="elio · chen\.h">/);
    assert.doesNotMatch(JSON.stringify(schema),/telephone|\b1[3-9]\d{9}\b/);
  }
});

test('URL validation and crawler discovery never invent a deployment address', () => {
  assert.equal(normalizeSiteUrl(''), '');
  assert.equal(normalizeSiteUrl('https://portfolio.example.org/profile'),fixture);
  for (const url of ['http://portfolio.example.org','https://localhost','https://127.0.0.1','https://[::1]','https://example.local','https://portfolio.example.org/?x=1','https://portfolio.example.org/#fragment','https://x:y@portfolio.example.org']) {
    assert.throws(()=>normalizeSiteUrl(url),/SITE_URL/);
  }
  assert.throws(()=>renderSitemap(''),/SITE_URL/);
  assert.match(renderRobots(fixture),/User-agent: OAI-SearchBot\nAllow: \//);
  const sitemap=renderSitemap(fixture);
  assert.equal((sitemap.match(/<url>/g)||[]).length,2);
  assert.ok(sitemap.includes('<loc>'+fixture+'en/</loc>'));
});

test('build produces compressed, crawlable Markdown articles and only one browser bundle', async () => {
  const tmp=mkdtempSync(join(tmpdir(),'nemo-build-'));
  const source=join(tmp,'source'),output=join(tmp,'dist');
  mkdirSync(join(source,'posts'),{recursive:true});mkdirSync(join(source,'misc','nested'),{recursive:true});
  const articleText='---\ntitle: Engineering note\nlang: en\ndate: 2026-12-04\n---\n# Engineering note\n\nUnique markdown body 123.\n\n## Section\n\n- Example';
  writeFileSync(join(source,'posts','engineering.md'),articleText);
  writeFileSync(join(source,'misc','nested','记录.md'),'# 实验记录\n\n真实内容示例。');
  try {
    assert.equal(await build({siteUrl:fixture,outputDir:output,contentRoot:source}),output);
    const root=readFileSync(join(output,'index.html'),'utf8');
    const en=readFileSync(join(output,'en/index.html'),'utf8');
    assert.match(root,/<meta name="robots" content="index,follow,/);
    const script=root.match(/<script type="module" src="\.\/(assets\/app\.[a-f0-9]{12}\.js)"/)[1];
    assert.equal(readdirSync(join(output,'assets')).filter(n=>/^app\./.test(n)).length,1);
    assert.ok(existsSync(join(output,script)));
    assert.ok(en.includes('../'+script));
    assert.ok(!root.includes('Unique markdown body 123.'));
    assert.ok(!readFileSync(join(output,script),'utf8').includes('Unique markdown body 123.'));
    assert.doesNotMatch(root,/modulepreload|shell\.js|content\.js/);
    const docs=loadDocuments(source);
    const manifest=JSON.parse(readFileSync(join(output,'data/index.json'),'utf8'));
    assert.deepEqual(manifest,JSON.parse(JSON.stringify(documentIndex(docs))));
    assert.ok(manifest.every(x=>!Object.hasOwn(x,'markdown')&&!Object.hasOwn(x,'html')));
    assert.ok(manifest.every(x=>x.virtualPath.startsWith('/home/elio/')));
    const post=docs.find(x=>x.section==='posts');
    const postHtml=readFileSync(join(output,documentRoute(post),'index.html'),'utf8');
    assert.match(postHtml,/<h1>Engineering note<\/h1>/);
    assert.match(postHtml,/Unique markdown body 123\./);
    assert.match(postHtml,/<h2>Section<\/h2>/);
    assert.equal(getJsonLd(postHtml)['@type'],'BlogPosting');
    assert.equal(getJsonLd(postHtml).author.name,'chen.h');
    assert.deepEqual(getJsonLd(postHtml).author.sameAs,['https://github.com/WKlili','https://x.com/MoganAcid']);
    assert.match(postHtml,/<p class="article-meta"><span>chen\.h<\/span>/);
    assert.ok(postHtml.includes('href="'+fixture+'en/posts/engineering/"'));
    const directory=readFileSync(join(output,'posts/index.html'),'utf8');
    assert.ok(directory.includes('en/posts/engineering/'));
    assert.match(getJsonLd(directory).description,/^chen\.h 的/);
    assert.match(readFileSync(join(output,'sitemap.xml'),'utf8'),/en\/posts\/engineering\//);
    assert.equal(JSON.parse(readFileSync(join(output,manifest.find(x=>x.id===post.id).rawPath),'utf8')).markdown,post.markdown);
    // A removed Markdown file disappears from the next generated output.
    rmSync(join(source,'posts','engineering.md'));
    await build({siteUrl:fixture,outputDir:output,contentRoot:source});
    assert.ok(!existsSync(join(output,'en/posts/engineering/index.html')));
    assert.match(readFileSync(join(output,'posts/index.html'),'utf8'),/content="noindex,follow"/);
  } finally {rmSync(tmp,{recursive:true,force:true});}
});
