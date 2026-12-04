import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Shell } from './shell.js';

function fresh(options) {
  return new Shell({
    '/home/elio/about.txt': { type: 'file', content: 'Taylor Example\nSoftware engineer' },
    '/home/elio/resume.txt': { type: 'file', content: 'Java\nTypeScript\nJavaScript\nAgent engineering\nJava' },
    '/home/elio/.profile': { type: 'file', content: 'private-looking public dotfile' },
    '/home/elio/projects/build notes.txt': { type: 'file', content: 'Built an application.' },
    '/home/elio/projects/agent.txt': { type: 'file', content: 'Agent engineering' },
    '/home/elio/posts': { type: 'dir', description: 'No posts yet.' }
  }, options);
}

test('list and navigate virtual directories', () => {
  const sh = fresh();
  assert.equal(sh.cwd, '/home/elio');
  assert.equal(sh.displayPath(), '~');
  assert.equal(sh.run('pwd').text, '/home/elio');
  const listing = sh.run('ls -l');
  assert.equal(listing.kind, 'listing');
  assert.equal(listing.long, true);
  assert.equal(listing.entries.find(x => x.name === 'projects').type, 'dir');
  assert.ok(!listing.entries.some(x => x.name === '.profile'));
  assert.ok(sh.run('ls -a').entries.some(x => x.name === '.profile'));
  assert.equal(sh.run('cd projects').kind, 'text');
  assert.equal(sh.displayPath(), '~/projects');
  assert.equal(sh.run('cd ..').kind, 'text');
  assert.equal(sh.displayPath(), '~');
  assert.equal(sh.run('cd -').text, '/home/elio/projects');
  assert.equal(sh.run('cd ~/resume.txt').kind, 'error');
  assert.equal(sh.run('cd /../../..').kind, 'text');
  assert.equal(sh.cwd, '/');
  assert.equal(sh.run('cd').kind, 'text');
  assert.equal(sh.cwd, '/home/elio');
});

test('read files with quotes, absolute and relative paths', () => {
  const sh = fresh();
  assert.equal(sh.run('cat "~/projects/build notes.txt"').text, 'Built an application.');
  assert.equal(sh.run('cat projects/build\\ notes.txt').text, 'Built an application.');
  assert.equal(sh.run('cat /home/elio/about.txt').kind, 'file');
  assert.equal(sh.run('cat about.txt').path, '/home/elio/about.txt');
  assert.equal(sh.run('cat nonexistent.txt').kind, 'error');
  assert.equal(sh.run('cat projects').kind, 'error');
  assert.equal(sh.run('resume').text, sh.run('cat about.txt').text);
  assert.equal(sh.run('download').kind, 'download');
  assert.equal(sh.run('download').text, sh.run('resume').text);
  assert.equal(sh.run('download /etc/passwd').kind, 'error');
});

test('read-only filters and pipelines', () => {
  const sh = fresh();
  assert.equal(sh.run('head -n 2 resume.txt').text, 'Java\nTypeScript');
  assert.equal(sh.run('tail -2 resume.txt').text, 'Agent engineering\nJava');
  assert.equal(sh.run('tail -n0 resume.txt').text, '');
  assert.equal(sh.run('cat resume.txt | grep -in java').text, '1:Java\n3:JavaScript\n5:Java');
  assert.equal(sh.run('cat resume.txt | grep Java | sort | uniq').text, 'Java\nJavaScript');
  assert.match(sh.run('grep -r engineering .').text, /projects\/agent\.txt:Agent engineering/);
  assert.equal(sh.run('cat resume.txt | head -1 | wc -l').text, '1');
  assert.match(sh.run('tree').text, /└── resume.txt/);
  assert.equal(sh.run('find . -name "agent*" -type f').text, '~/projects/agent.txt');
});

test('command completion and state', () => {
  const sh = fresh();
  assert.deepEqual(sh.complete('pw'), ['pwd']);
  assert.deepEqual(sh.complete('cat abo'), ['cat about.txt']);
  assert.deepEqual(sh.complete('cd pro'), ['cd projects/']);
  assert.deepEqual(sh.complete('cat projects/bu'), ['cat "projects/build notes.txt"']);
  assert.deepEqual(sh.complete('cat resume.txt | gre'), ['cat resume.txt | grep']);
  assert.deepEqual(sh.complete('theme d'), ['theme dark']);
  assert.equal(sh.run('theme dark').theme, 'dark');
  assert.equal(sh.run('clear').kind, 'clear');
  assert.match(sh.run('history').text, /theme dark/);
});

test('shell control operators and writes are never evaluated', () => {
  const sh = fresh();
  assert.equal(sh.run('rm resume.txt').kind, 'error');
  assert.equal(sh.run('cat resume.txt > copy.txt').kind, 'error');
  assert.equal(sh.run('echo text; cat resume.txt').kind, 'error');
  assert.equal(sh.run('ls | cd /').kind, 'error');
  assert.equal(sh.cwd, '/home/elio');
  assert.equal(sh.run('echo "<b>literal</b>"').text, '<b>literal</b>');
  assert.equal(sh.run('echo "\$(ls)"').text, '$(ls)');
  assert.equal(sh.run('echo "a | b"').text, 'a | b');
  assert.equal(sh.run('echo "bad').kind, 'error');
  assert.equal(sh.run('cat /etc/passwd').kind, 'error');
  assert.equal(sh.run('cat resume.txt').kind, 'file');
});

test('localized shell help and stable nickname', () => {
  const zh = fresh();
  assert.equal(zh.language, 'zh');
  assert.match(zh.run('help').text, /可用命令/);
  assert.match(zh.run('man cat').text, /阅读文本文件/);
  assert.match(zh.run('ls --help').text, /列出目录/);

  const en = fresh({ language: 'en' });
  assert.equal(en.language, 'en');
  assert.match(en.run('help').text, /AVAILABLE COMMANDS/);
  assert.match(en.run('help').text, /Tab to autocomplete/);
  assert.doesNotMatch(en.run('help').text, /[\u4e00-\u9fff]/);
  assert.match(en.run('man cat').text, /Read text files/);
  assert.match(en.run('ls --help').text, /List directory contents/);
  assert.equal(en.run('hostname').text, 'elio');
  assert.equal(en.run('whoami').text, 'guest');
  assert.equal(en.run('ls /home').text, 'elio/');
  assert.equal(en.run('pwd').text, '/home/elio');
  assert.match(en.run('uname -a').text, /elio/);
  assert.match(en.run('ls -l').text, /elio/);

  en.language = 'zh';
  assert.match(en.run('help cat').text, /阅读文本文件/);
  assert.equal(en.run('pwd').text, '/home/elio');
});

test('directory descriptions are shown when entering a directory', () => {
  const sh = fresh();
  assert.equal(sh.run('cd posts').text, 'No posts yet.');
  assert.equal(sh.displayPath(), '~/posts');
  assert.equal(sh.run('ls').text, '');
  assert.equal(sh.run('cd ~').text, '');
  assert.equal(sh.run('cd -').text, '/home/elio/posts\nNo posts yet.');
});

test('lazy document requests resolve only read operands, not listing or search metadata', () => {
  const sh = new Shell({
    '/home/elio/about.txt': {type:'file',content:'about'},
    '/home/elio/posts/first.md': {type:'file',content:'',docId:'first',byteLength:42},
    '/home/elio/posts/nested/my note.md': {type:'file',content:'',docId:'nested',byteLength:12},
    '/home/elio/misc/other.md': {type:'file',content:'',docId:'other',byteLength:30},
  });
  assert.equal(sh.entry('/home/elio/posts/first.md').size, 42);
  assert.match(sh.run('ls -l posts').text, /42\s+first\.md/);
  for (const cmd of ['ls -l posts', 'find posts -type f', 'tree', 'cat --help', 'echo posts/first.md', 'resume', 'download', 'cat posts/first.md; echo invalid', 'ls posts | cd posts']) {
    assert.deepEqual(sh.requiredDocumentIds(cmd), [], cmd);
  }
  assert.deepEqual(sh.requiredDocumentIds('cat posts/first.md'), ['first']);
  assert.deepEqual(sh.requiredDocumentIds('open ~/posts/first.md'), ['first']);
  assert.deepEqual(sh.requiredDocumentIds('head -n 1 posts/first.md | tail -1 | wc -c'), ['first']);
  assert.deepEqual(sh.requiredDocumentIds('cat "posts/nested/my note.md" | grep text'), ['nested']);
  assert.deepEqual(sh.requiredDocumentIds('echo hello | grep -r hello'), []);
  assert.deepEqual(sh.requiredDocumentIds('grep -r needle posts'), ['first','nested']);
  assert.deepEqual(sh.requiredDocumentIds('grep -r needle /'), ['first','nested','other']);
  assert.deepEqual(sh.requiredDocumentIds('grep -r needle misc/other.md posts/first.md posts'), ['other','first','nested']);
  assert.deepEqual(sh.requiredDocumentIds('cat posts/first.md | sort misc/other.md'), ['first','other']);
  assert.equal(sh.run('cd posts/nested').kind, 'text');
  assert.deepEqual(sh.requiredDocumentIds('cat my\\ note.md'), ['nested']);
  assert.deepEqual(sh.requiredDocumentIds('grep -r needle'), ['nested']);
});
