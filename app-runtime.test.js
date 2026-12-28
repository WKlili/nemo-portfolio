import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal DOM/event fixture for application-level fetch/queue tests. The static
// page itself is verified by build.test.js; a browser is unnecessary to test
// whether runtime hydration and commands access the intended content assets.
class Element {
  constructor(tag = 'div', text = '') {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.style = {setProperty() {}};
    this.events = new Map();
    this._text = text;
    this.value = '';
    this.hidden = true;
    this.selectionStart = this.selectionEnd = 0;
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
  set innerHTML(value) { this.textContent = String(value); }
  get childElementCount() { return this.children.length; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this._text = ''; this.children = children; }
  addEventListener(type, fn) { (this.events.get(type) ?? this.events.set(type, []).get(type)).push(fn); }
  emit(type, event = {}) { for (const fn of this.events.get(type) ?? []) fn({preventDefault() {}, ...event}); }
  querySelectorAll() { return []; }
  setAttribute(name, value) { this[name] = String(value); }
  removeAttribute(name) { delete this[name]; }
  hasAttribute(name) { return name in this; }
  matches(selector) { return selector === 'a[href]' && this.tagName === 'A' && typeof this.href === 'string'; }
  closest() { return this; }
  focus() {}
  getBoundingClientRect() { return {top:0,bottom:20}; }
  setSelectionRange(start,end) { this.selectionStart = start; this.selectionEnd = end; }
}

const docs = [
  {id:'post',section:'posts',virtualPath:'/home/elio/posts/post.md',title:'Post',language:'zh',route:'posts/post/',rawPath:'data/docs/post.json',byteLength:25},
  {id:'note',section:'misc',virtualPath:'/home/elio/misc/note.md',title:'Note',language:'en',route:'en/misc/note/',rawPath:'data/docs/note.json',byteLength:10},
];
const bodies = {post:'# Post\nneedle in posts',note:'# Note\nneedle in misc'};

function fixture(kind, {deferIndex = false, savedHistory = []} = {}) {
  const root = new Element('html');
  const article = kind === 'article';
  const commands = article ? ['ls','cd posts','cat post.md'] : ['ls','cat about.txt'];
  root.dataset = {
    pageKind:kind, section:article ? 'posts' : '', documentId:article ? 'post' : '',
    docCount:'2', uiLanguage:'zh', theme:'light', siteBase:article ? '../../' : './',
    siteUrl:'https://example.net/portfolio/', initialCommands:JSON.stringify(commands),
  };
  const ids = new Map(['transcript','command-input','command-form','cwd','suggestions','theme-toggle','run-button','github-link','year','profile-jsonld'].map(id => [id,new Element()]));
  const transcript = ids.get('transcript');
  transcript.children = commands.map((_,i) => new Element('div','static-' + i));
  const description = new Element(), theme = new Element(), canonical = new Element(), brand = new Element('a'), icon = new Element(), topbar = new Element();
  const hints = new Element(), footer = new Element();
  footer.offsetHeight = 50;
  const languageLinks = ['zh','en'].map(lang => { const a = new Element('a'); a.dataset.language = lang; a.href = lang === 'zh' ? 'article/' : 'en/posts/'; return a; });
  description.content = 'article description';
  canonical.href = 'https://example.net/portfolio/posts/post/';
  const doc = new Element(); doc.title = 'original article title'; doc.documentElement = root;
  doc.getElementById = id => ids.get(id) ?? null;
  doc.querySelector = selector => ({'[name="description"]':description,'meta[name="theme-color"]':theme,'link[rel="canonical"]':canonical,'.brand':brand,'link[rel=icon]':icon,'.topbar':topbar,'.terminal-hints':hints,'.footer':footer})[selector] ?? null;
  doc.querySelectorAll = selector => selector === '[data-language]' ? languageLinks : [];
  doc.createElement = tag => new Element(tag);
  doc.createTextNode = text => new Element('text',text);
  const requests = [];
  let release;
  const waitIndex = deferIndex ? new Promise(resolve => { release = resolve; }) : Promise.resolve();
  const storage = new Map([['nemo-shell-history:/portfolio/', JSON.stringify(savedHistory)]]);
  const storageApi = {getItem:key => storage.get(key) ?? null,setItem:(key,value) => storage.set(key,value)};
  const old = {};
  const globals = {
    document:doc,
    location:new URL('https://example.net/portfolio/' + (article ? 'posts/post/' : '')),
    window:{innerHeight:800,scrollY:0,addEventListener(){},scrollTo(){},matchMedia(){return {matches:false};}},
    localStorage:{getItem(){return null;},setItem(){}}, sessionStorage:storageApi,
    fetch:async url => {
      requests.push(url.replace('https://example.net/portfolio/',''));
      if (url.endsWith('/data/index.json')) { await waitIndex; return {ok:true,json:async()=>docs}; }
      const id = url.match(/\/([^/]+)\.json$/)?.[1];
      return {ok:Object.hasOwn(bodies,id),json:async()=>({markdown:bodies[id]})};
    },
  };
  for (const [key,value] of Object.entries(globals)) { old[key] = Object.getOwnPropertyDescriptor(globalThis,key); Object.defineProperty(globalThis,key,{configurable:true,writable:true,value}); }
  const submit = command => { ids.get('command-input').value = command; ids.get('command-form').emit('submit'); };
  return {doc,root,ids,transcript,requests,storage,description,canonical,brand,languageLinks,submit,release,
    restore(){for(const [key,descriptor] of Object.entries(old)) descriptor ? Object.defineProperty(globalThis,key,descriptor) : delete globalThis[key];}};
}
async function until(predicate) {
  for(let n=0;n<100;n++) { if(predicate()) return; await new Promise(resolve=>setTimeout(resolve,5)); }
  assert.fail('runtime did not reach expected state');
}

test('home startup does not fetch posts; metadata and bodies load only on requested terminal actions', async () => {
  const f = fixture('home');
  try {
    const initial = [...f.transcript.children];
    await import('./app.js?runtime=home');
    assert.deepEqual(f.requests, []);
    assert.deepEqual(f.transcript.children,initial);
    f.submit('ls posts');
    await until(()=>f.transcript.textContent.includes('post.md'));
    assert.deepEqual(f.requests,['data/index.json']);
    assert.match(f.transcript.textContent,/guest@elio:/);
    const fileLink = f.transcript.children.at(-1).children.at(-1).children[0];
    assert.equal(fileLink.href,'https://example.net/portfolio/posts/post/');
    assert.equal(fileLink.tagName,'A');
    f.doc.emit('click',{target:fileLink});
    assert.deepEqual(f.requests,['data/index.json']);
    f.submit('cat posts/post.md');
    await until(()=>f.transcript.textContent.includes('needle in posts'));
    assert.deepEqual(f.requests,['data/index.json','data/docs/post.json']);
    f.submit('grep -r needle misc');
    await until(()=>f.transcript.textContent.includes('needle in misc'));
    assert.deepEqual(f.requests,['data/index.json','data/docs/post.json','data/docs/note.json']);
    f.submit('head -1 posts/post.md');
    await until(()=>f.transcript.children.at(-1)?.children?.length > 1 && f.transcript.children.at(-1).textContent.includes('# Post'));
    assert.equal(f.requests.length,3);
    assert.ok(JSON.parse(f.storage.get('nemo-shell-history:/portfolio/')).includes('cat posts/post.md'));
  } finally { f.restore(); }
});

test('article hydration keeps static HTML and SEO, queues input, and does not refetch its body', async () => {
  const f = fixture('article',{deferIndex:true,savedHistory:['echo previous page']});
  try {
    const initial = [...f.transcript.children];
    await import('./app.js?runtime=article');
    f.submit('pwd');
    assert.deepEqual(f.requests,['data/index.json']);
    assert.deepEqual(f.transcript.children,initial);
    f.release();
    await until(()=>f.transcript.children.length === 4 && f.transcript.children[3].textContent.includes('/home/elio/posts'));
    assert.deepEqual(f.transcript.children.slice(0,3),initial);
    assert.deepEqual(f.requests,['data/index.json']);
    assert.equal(f.ids.get('cwd').textContent,'~/posts');
    assert.equal(f.doc.title,'original article title');
    assert.equal(f.description.content,'article description');
    assert.equal(f.canonical.href,'https://example.net/portfolio/posts/post/');
    assert.equal(f.brand.href,'https://example.net/portfolio/');
    assert.equal(f.languageLinks[1].href,'en/posts/');
    f.submit('cat post.md');
    await until(()=>f.transcript.textContent.includes('needle in posts'));
    assert.deepEqual(f.requests,['data/index.json','data/docs/post.json']);
    assert.ok(JSON.parse(f.storage.get('nemo-shell-history:/portfolio/')).includes('echo previous page'));
  } finally { f.restore(); }
});

test('command buttons leave typing room and adapt to the visible keyboard viewport', async () => {
  const f = fixture('home');
  try {
    const viewport = window.visualViewport = new Element();
    Object.assign(viewport, {height:800, offsetTop:0});
    const input = f.ids.get('command-input');
    input.getBoundingClientRect = () => ({top:1190-window.scrollY, bottom:1210-window.scrollY});
    f.doc.querySelector('.terminal-hints').getBoundingClientRect = () => ({bottom:1250-window.scrollY});
    const scrolls = [];
    window.scrollTo = options => { scrolls.push(options); window.scrollY = options.top; };
    f.root.style.setProperty = (key, value) => { f.root.style[key] = value; };
    await import('./app.js?runtime=prompt');
    viewport.emit('resize');
    assert.equal(scrolls.length, 0);
    const help = new Element('button');
    help.dataset.command = 'help';
    f.doc.emit('click', {target:help});
    await until(() => scrolls.length > 0);
    assert.deepEqual(scrolls[0], {top:720, behavior:'smooth'});
    assert.equal(f.root.style['--prompt-space'], '220px');
    f.doc.activeElement = input;
    Object.assign(viewport, {height:400, offsetTop:30});
    viewport.emit('resize');
    assert.deepEqual(scrolls[1], {top:930, behavior:'instant'});
    assert.equal(f.root.style['--prompt-space'], '430px');
    f.doc.activeElement = null;
    window.scrollY = 0;
    viewport.emit('resize');
    assert.equal(scrolls.length, 2);

    window.matchMedia = query => ({matches:query.includes('pointer: fine')});
    Object.assign(viewport, {height:800, offsetTop:0});
    input.emit('focus');
    assert.deepEqual(scrolls[2], {top:600, behavior:'smooth'});
    assert.equal(f.root.style['--prompt-space'], '100px');
  } finally { f.restore(); }
});
