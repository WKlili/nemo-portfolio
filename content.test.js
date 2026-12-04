import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Shell } from './shell.js';
import { tree, englishTree, profile } from './content.js';

const expected = [
  '/', '/home', '/home/nemo',
  '/home/nemo/about.txt', '/home/nemo/posts', '/home/nemo/misc',
].sort();

test('both languages expose only one résumé and two empty described directories', () => {
  for (const files of [tree, englishTree]) {
    assert.deepEqual(Object.keys(files).sort(), expected);
    assert.equal(files['/home/nemo/about.txt'].type, 'file');
    assert.ok(files['/home/nemo/about.txt'].content.length > 0);
    for (const name of ['posts', 'misc']) {
      const path = '/home/nemo/' + name;
      assert.equal(files[path].type, 'dir');
      assert.ok(files[path].description.length > 0);
    }
    const shell = new Shell(files);
    assert.deepEqual(shell.run('ls').entries.map(entry => entry.name), ['about.txt', 'posts', 'misc']);
  }
  assert.match(tree['/home/nemo/posts'].description, /没有文章/);
  assert.match(tree['/home/nemo/misc'].description, /没有内容/);
  assert.match(englishTree['/home/nemo/posts'].description, /No posts yet/);
  assert.match(englishTree['/home/nemo/misc'].description, /Nothing here yet/);
});

test('about.txt contains the full résumé and download respects the selected language', () => {
  const english = new Shell(englishTree, {language:'en'});
  const chinese = new Shell(tree, {language:'zh'});
  const englishAbout = english.run('cat about.txt').text;
  const chineseAbout = chinese.run('cat about.txt').text;
  for (const section of ['Senior Software Engineer', 'Core Stack', 'Professional Experience', 'AI Patent Disclosure Review Workbench', 'Multi-chain DEX / CEX', 'White Matrix', 'Alibaba Group', 'Deepexi', 'Weichi', 'Education and Background', 'Contact']) {
    assert.ok(englishAbout.includes(section), section);
  }
  for (const section of ['高级软件工程师', '专业能力', '工作经历', '专利交底书', '多链 DEX / CEX', '纯白矩阵', '阿里巴巴', '北京滴普科技', '上海蔚驰', '教育与其他', '联系方式']) {
    assert.ok(chineseAbout.includes(section), section);
  }
  for (const shell of [english,chinese]) {
    const about = shell.run('cat about.txt').text;
    assert.ok(about.includes(profile.email));
    assert.ok(about.includes(profile.github));
    assert.equal(shell.run('download').text, about);
    assert.equal(shell.run('hostname').text, profile.username);
    assert.equal(shell.run('pwd').text, '/home/nemo');
  }
});

test('public content contains no mainland Chinese mobile phone numbers', () => {
  // Allow separators and an optional international dialing prefix when checking.
  const mobile = /(?<!\d)(?:\+?86[\s-]*)?1[3-9]\d[\s-]*\d{4}[\s-]*\d{4}(?!\d)/;
  assert.doesNotMatch(JSON.stringify(profile), mobile);
  for (const files of [tree, englishTree]) {
    for (const [path, entry] of Object.entries(files)) {
      if (entry.type === 'file') assert.doesNotMatch(entry.content, mobile, path);
      if (entry.description) assert.doesNotMatch(entry.description, mobile, path);
    }
  }
});
