import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Shell } from './shell.js';
import { tree, englishTree, profile } from './content.js';
import { RESUME_FILENAME } from './identity.js';
import { messages } from './i18n.js';

const expected = [
  '/', '/home', '/home/elio',
  '/home/elio/about.txt', '/home/elio/posts', '/home/elio/misc',
].sort();

test('both languages expose only one résumé and two empty described directories', () => {
  for (const files of [tree, englishTree]) {
    assert.deepEqual(Object.keys(files).sort(), expected);
    assert.equal(files['/home/elio/about.txt'].type, 'file');
    assert.ok(files['/home/elio/about.txt'].content.length > 0);
    for (const name of ['posts', 'misc']) {
      const path = '/home/elio/' + name;
      assert.equal(files[path].type, 'dir');
      assert.ok(files[path].description.length > 0);
    }
    const shell = new Shell(files);
    assert.deepEqual(shell.run('ls').entries.map(entry => entry.name), ['about.txt', 'posts', 'misc']);
  }
  assert.match(tree['/home/elio/posts'].description, /没有文章/);
  assert.match(tree['/home/elio/misc'].description, /没有内容/);
  assert.match(englishTree['/home/elio/posts'].description, /No posts yet/);
  assert.match(englishTree['/home/elio/misc'].description, /Nothing here yet/);
});

test('about.txt contains the full résumé and download respects the selected language', () => {
  const english = new Shell(englishTree, {language:'en'});
  const chinese = new Shell(tree, {language:'zh'});
  const englishAbout = english.run('cat about.txt').text;
  const chineseAbout = chinese.run('cat about.txt').text;
  for (const section of ['Senior Software Engineer', 'Core Stack', 'Professional Experience', 'Cross-Market Real-Time Pricing', 'AI Patent Disclosure Review Workbench', 'White Matrix', 'Alibaba Group', 'Deepexi', 'Weichi', 'Education and Background', 'Contact']) {
    assert.ok(englishAbout.includes(section), section);
  }
  for (const section of ['高级软件工程师', '专业能力', '工作经历', '跨市场实时比价与自动套利', '专利交底书', '纯白矩阵', '阿里巴巴', '北京滴普科技', '上海蔚驰', '教育与其他', '联系方式']) {
    assert.ok(chineseAbout.includes(section), section);
  }
  for (const shell of [english,chinese]) {
    const about = shell.run('cat about.txt').text;
    assert.equal(about.split('\n')[0], 'chen.h');
    assert.match(about,/^Name +: chen\.h$/m);
    assert.ok(about.includes(profile.email));
    assert.ok(about.includes(profile.github));
    assert.ok(about.includes(profile.x));
    assert.equal(shell.run('download').text, about);
    assert.equal(shell.run('hostname').text, profile.username);
    assert.equal(shell.run('pwd').text, '/home/elio');
  }
});

test('all profile display names use the public identity and preserve contact information', () => {
  assert.equal(profile.name, 'chen.h');
  assert.equal(profile.englishName, 'chen.h');
  assert.equal(profile.publicName, 'chen.h');
  assert.equal(profile.username, 'elio');
  assert.equal(profile.github, 'https://github.com/WKlili');
  assert.equal(profile.x, 'https://x.com/MoganAcid');
  assert.equal(profile.email, 'nemohuangchen@gmail.com');
  assert.equal(RESUME_FILENAME, 'chen.h-resume.txt');
  assert.equal(messages.zh.downloaded, '已生成 ' + RESUME_FILENAME);
  assert.equal(messages.en.downloaded, 'Created ' + RESUME_FILENAME);
});

test('public content contains no personal sensitive information or confidential chain names', () => {
  // Allow separators and an optional international dialing prefix when checking.
  const mobile = /(?<!\d)(?:\+?86[\s-]*)?1[3-9]\d[\s-]*\d{4}[\s-]*\d{4}(?!\d)/;
  const sensitive = /黄晨|CHEN HUANG|\bicp\b|icpswap|partydex|icp-faster|小红书|前同事/i;
  assert.doesNotMatch(JSON.stringify(profile), mobile);
  assert.doesNotMatch(JSON.stringify(profile), sensitive);
  for (const files of [tree, englishTree]) {
    for (const [path, entry] of Object.entries(files)) {
      if (entry.type === 'file') {
        assert.doesNotMatch(entry.content, mobile, path);
        assert.doesNotMatch(entry.content, sensitive, path);
      }
      if (entry.description) {
        assert.doesNotMatch(entry.description, mobile, path);
        assert.doesNotMatch(entry.description, sensitive, path);
      }
    }
  }
});

test('dark theme uses a pure black background without green tint', () => {
  const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
  const buildSrc = readFileSync(new URL('./build.mjs', import.meta.url), 'utf8');
  const appSrc = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.match(css, /:root\[data-theme="dark"\][\s\S]*--bg:\s*#000000;/);
  assert.doesNotMatch(css, /#191d1a/i);
  assert.doesNotMatch(buildSrc, /#191d1a/i);
  assert.doesNotMatch(appSrc, /#191d1a/i);
  assert.ok(buildSrc.includes('"#000000"'));
  assert.ok(appSrc.includes("'#000000'"));
});
