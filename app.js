import { Shell } from './shell.js';
import { tree, englishTree, profile } from './content.js';
import { messages } from './i18n.js';
import { renderAboutHTML } from './resume-render.js';
import { siteCopy, makeStructuredData, pageUrl } from './site.config.mjs';
import { HOME, mergeDocumentIndex, routeForHome, routeForDirectory } from './public-content.js';
import { RESUME_FILENAME } from './identity.js';

// Each language has a stable, crawlable URL. Do not override it using cookies or browser preferences.
const root = document.documentElement;
const siteBase = new URL(root.dataset.siteBase || './', location.href);
const configuredSiteUrl = root.dataset.siteUrl || '';
const pageKind = root.dataset.pageKind || 'home';
const documentCount = Number(root.dataset.docCount || 0);
const localeHref = lang => new URL(routeForHome(lang), siteBase).href;
let language = root.dataset.uiLanguage === 'en' ? 'en' : 'zh';
const t = key => messages[language][key] ?? key;
const home = HOME;

// Metadata is independent from the article bodies. A homepage visit never
// downloads the index or any raw Markdown until a visitor uses the shell.
let documents = [];
let indexLoaded = !(documentCount > 0);
let indexPromise = null;
let documentById = new Map();
const loadedDocuments = new Map();
const runtimeTrees = new Map();
const baseTree = lang => lang === 'en' ? englishTree : tree;
function treeForLanguage(lang = language) {
  if (!documents.length) return baseTree(lang);
  if (!runtimeTrees.has(lang)) runtimeTrees.set(lang, mergeDocumentIndex(baseTree(lang), documents, lang, loadedDocuments));
  return runtimeTrees.get(lang);
}
let shell = new Shell(treeForLanguage(), {language});
const records = [];
// The storage key remains stable across cosmetic rebrands so existing history survives.
const historyKey = 'nemo-shell-history:' + siteBase.pathname;
try {
  const saved = JSON.parse(sessionStorage.getItem(historyKey) || '[]');
  if (Array.isArray(saved)) shell.history = saved.filter(line => typeof line === 'string' && line.length <= 4096).slice(-150);
} catch { /* A private or disabled storage session still works normally. */ }
function saveHistory() {
  try { sessionStorage.setItem(historyKey, JSON.stringify(shell.history.slice(-150))); } catch {}
}
function rebuildShell() {
  const old = shell;
  runtimeTrees.clear();
  shell = new Shell(treeForLanguage(), {language});
  shell.cwd = old.cwd;
  shell.previousCwd = old.previousCwd;
  shell.history = old.history;
}
function publicUrl(relative) {
  // The generated manifest contains root-relative-to-site public asset paths.
  // Never use it to request anything outside this site's deployed base.
  const url = new URL(relative, siteBase);
  if (url.origin !== siteBase.origin || !url.pathname.startsWith(siteBase.pathname)) throw new Error('Invalid public asset path');
  return url.href;
}
async function readPublicJson(path) {
  const response = await fetch(publicUrl(path), {credentials:'same-origin', redirect:'error'});
  if (!response.ok) throw new Error('Unable to load public content');
  return response.json();
}
async function ensureIndex() {
  if (indexLoaded) return;
  if (!indexPromise) {
    indexPromise = (async () => {
      const index = await readPublicJson('data/index.json');
      if (!Array.isArray(index) || index.some(doc => !doc || typeof doc.id !== 'string' ||
        !['posts', 'misc'].includes(doc.section) || typeof doc.virtualPath !== 'string' ||
        typeof doc.route !== 'string' || typeof doc.rawPath !== 'string')) throw new Error('Invalid document index');
      documents = index;
      documentById = new Map(index.map(doc => [doc.id, doc]));
      indexLoaded = true;
      rebuildShell();
    })().catch(error => { indexPromise = null; throw error; });
  }
  return indexPromise;
}
async function loadCommandDocuments(line) {
  await ensureIndex();
  const needed = shell.requiredDocumentIds(line).filter(id => !loadedDocuments.has(id));
  if (!needed.length) return;
  try {
    // A recursive grep can intentionally read many documents; bound concurrent
    // requests while retaining already loaded Markdown for the current tab.
    for (let offset = 0; offset < needed.length; offset += 4) {
      const batch = await Promise.allSettled(needed.slice(offset, offset + 4).map(async id => {
        const doc = documentById.get(id);
        if (!doc) throw new Error('Unknown public document');
        const data = await readPublicJson(doc.rawPath);
        if (typeof data?.markdown !== 'string') throw new Error('Invalid public document');
        loadedDocuments.set(id, data.markdown);
      }));
      if (batch.some(item => item.status === 'rejected')) throw new Error('Unable to load public content');
    }
  } finally { rebuildShell(); }
}
const transcript = document.getElementById('transcript');
const input = document.getElementById('command-input');
const form = document.getElementById('command-form');
const cwd = document.getElementById('cwd');
const suggestions = document.getElementById('suggestions');
const themeToggle = document.getElementById('theme-toggle');
let historyIndex = 0;
let draft = '';
let composing = false;
let hydrated = false;
let workQueue = Promise.resolve();
function enqueue(action) {
  workQueue = workQueue.then(action).catch(() => {
    // Keep the queue usable after a failed network request or interaction.
    suggestions.replaceChildren(element('span', 'output-error', t('shellError')));
    suggestions.hidden = false;
  });
  return workQueue;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function prompt(path) {
  const node = element('span', 'prompt');
  for (const [cls, txt] of [
    ['prompt-user', 'guest'], ['prompt-at', '@'], ['prompt-host', profile.username],
    ['prompt-punctuation', ':'], ['prompt-path', shell.displayPath(path)], ['prompt-punctuation', ' $']
  ]) node.append(element('span', cls, txt));
  return node;
}
function appendCommand(line, path) {
  const block = element('div', 'command-block');
  const header = element('div', 'command-line');
  header.append(prompt(path), element('span', 'command-text', line));
  block.append(header);
  transcript.append(block);
  return block;
}

function quote(path) {
  return /^[~a-zA-Z0-9_./-]+$/.test(path) ? path : "'" + path.replaceAll("'", "'\\''") + "'";
}
function commandPath(absolute) {
  if (absolute === shell.cwd) return '.';
  const prefix = shell.cwd === '/' ? '/' : shell.cwd + '/';
  if (absolute.startsWith(prefix)) return absolute.slice(prefix.length);
  return shell.displayPath(absolute);
}
function fileButton(entry) {
  let route;
  if (entry.path === home + '/about.txt') route = routeForHome(language);
  else if ([home + '/posts', home + '/misc'].includes(entry.path)) route = routeForDirectory(entry.path.slice(home.length + 1), language);
  else if (entry.docId && typeof entry.route === 'string') route = entry.route;
  const linked = typeof route === 'string';
  const button = element(linked ? 'a' : 'button', 'file-entry' + (entry.type === 'dir' ? ' directory' : ''), entry.name + (entry.type === 'dir' && !entry.name.endsWith('/') ? '/' : ''));
  if (linked) { button.href = publicUrl(route); button.dataset.routeLink = 'true'; }
  else button.type = 'button';
  button.dataset.openPath = entry.path;
  button.title = entry.title || t(entry.type === 'dir' ? 'openDirectory' : 'readFile') + entry.name;
  return button;
}
function output(block, result) {
  if (!result) return;
  if (result.kind === 'listing' && Array.isArray(result.entries)) {
    const groups = result.groups || [{path:result.path, entries:result.entries}];
    for (const group of groups) {
      if (groups.length > 1) block.append(element('div', 'listing-label', shell.displayPath(group.path) + ':'));
      if (result.long) {
        const list = element('ul', 'file-long output');
        for (const entry of group.entries) {
          const row = element('li', '');
          const bytes = entry.size ?? (entry.type === 'dir' ? 0 : new TextEncoder().encode(entry.content || '').length);
          const size = result.human && bytes >= 1024 ? (bytes / 1024).toFixed(1) + 'K' : String(bytes);
          row.append(
            element('span', 'file-perms', entry.mode || (entry.type === 'dir' ? 'dr-xr-xr-x' : '-r--r--r--')),
            element('span', 'file-owner', profile.username),
            element('span', 'file-size', size),
            fileButton(entry)
          );
          list.append(row);
        }
        block.append(element('div', 'output output-text', 'total ' + group.entries.length), list);
      } else {
        const grid = element('div', 'file-grid output');
        for (const entry of group.entries) grid.append(fileButton(entry));
        if (grid.childElementCount) block.append(grid);
      }
    }
    return;
  }
  if (!result.text) return;
  const wrapper = element('div', 'output' +
    (result.kind === 'file' ? ' output-file' : '') +
    (result.path === home + '/about.txt' ? ' output-about' : '') +
    (result.kind === 'error' ? ' output-error' : ''));
  if (result.kind === 'file' && result.path === home + '/about.txt' && result.text === treeForLanguage()[home + '/about.txt'].content) {
    // The semantic HTML renderer accepts only escaped résumé text and confirmed links.
    wrapper.innerHTML = renderAboutHTML(result.text, profile);
    block.append(wrapper);
    return;
  }
  const pre = element('pre', 'output-text');
  if (result.path === home + '/about.txt' && result.kind === 'file') {
    // Only the source-confirmed, fixed professional contact links are linkified.
    const contactLines = result.text.split('\n');
    contactLines.forEach((line, index) => {
      if (index > 0) pre.append(document.createTextNode('\n'));
      const contact = [profile.github, profile.x, profile.email].find(value => value && line.endsWith(value));
      if (!contact) { pre.append(document.createTextNode(line)); return; }
      pre.append(document.createTextNode(line.slice(0, -contact.length)));
      const a = element('a', 'contact-link', contact);
      a.href = contact === profile.email ? 'mailto:' + profile.email : contact;
      if (contact !== profile.email) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      pre.append(a);
    });
  } else pre.textContent = result.text;
  wrapper.append(pre);
  block.append(wrapper);
}

function setTheme(theme, persist = true) {
  const next = theme === 'toggle' ? (document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark') : theme;
  if (next !== 'light' && next !== 'dark') return;
  document.documentElement.dataset.theme = next;
  themeToggle.textContent = t(next === 'dark' ? 'lightMode' : 'darkMode');
  document.querySelector('meta[name="theme-color"]').content = next === 'dark' ? '#000000' : '#faf9f6';
  if (persist) {
    try { localStorage.setItem('chen-sh-theme', next); } catch {}
  }
}
function initializeTheme() {
  let saved;
  try { saved = localStorage.getItem('chen-sh-theme'); } catch {}
  setTheme(saved || 'light', false);
}
function download(result) {
  const url = URL.createObjectURL(new Blob([result.text ?? ''], {type:'text/plain;charset=utf-8'}));
  const a = element('a', '');
  a.href = url;
  a.download = RESUME_FILENAME;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function clearSuggestions() {
  suggestions.replaceChildren();
  suggestions.hidden = true;
}
function syncPrompt() {
  cwd.textContent = shell.displayPath();
  historyIndex = shell.history.length;
  draft = '';
  clearSuggestions();
}
const hints = document.querySelector('.terminal-hints');
const footer = document.querySelector('.footer');
let lastPromptTarget;
function positionPrompt({resizing = false} = {}) {
  const viewport = window.visualViewport;
  const height = viewport?.height ?? window.innerHeight;
  const offset = viewport?.offsetTop ?? 0;
  const {top, bottom} = input.getBoundingClientRect();
  const center = (top + bottom) / 2;
  // Leave most of the visible area for output and the lower portion for typing.
  const desktop = window.matchMedia('(min-width: 900px) and (pointer: fine)').matches;
  const target = offset + height * (desktop ? .75 : .6);
  const scrollTop = Math.max(0, window.scrollY + center - target);
  // The last command needs real scroll space below it, even with a keyboard open.
  const tail = hints.getBoundingClientRect().bottom - center + footer.offsetHeight;
  root.style.setProperty('--prompt-space', Math.max(0, window.innerHeight - target - tail) + 'px');
  // Resizing browser chrome shouldn't pull a reader back from the transcript.
  const nearPrompt = Math.abs(center - lastPromptTarget) < 48;
  lastPromptTarget = target;
  if (resizing && !nearPrompt && document.activeElement !== input) return;
  window.scrollTo({
    top:scrollTop,
    behavior:!resizing && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
  });
}
function revealPrompt(focus) {
  if (focus && document.activeElement !== input) input.focus({preventScroll:true});
  else positionPrompt();
}
input.addEventListener('focus', () => positionPrompt());
(window.visualViewport ?? window).addEventListener('resize', () => {
  if (lastPromptTarget !== undefined) positionPrompt({resizing:true});
});
async function execute(raw, {focus = true, scroll = true} = {}) {
  const line = String(raw ?? '').trim();
  clearSuggestions();
  if (!line) return;
  const path = shell.cwd;
  const record = {line, path, previousCwd:shell.previousCwd, historyBefore:shell.history.length};
  const block = appendCommand(line, path);
  let result;
  try {
    await loadCommandDocuments(line);
    result = shell.run(line);
  } catch {
    record.runtimeError = true;
    if (line.length <= 4096) shell.history.push(line);
    result = {kind:'error', text:t('shellError')};
  }
  if (result.kind === 'clear') {
    transcript.replaceChildren();
    records.length = 0;
  } else if (result.kind === 'theme') {
    setTheme(result.theme);
    record.theme = document.documentElement.dataset.theme;
    output(block, {text:'theme: ' + record.theme});
  } else if (result.kind === 'download') {
    download(result);
    output(block, {text:t('downloaded')});
  } else {
    output(block, result);
  }
  if (result.kind !== 'clear') { record.result = result; records.push(record); }
  saveHistory();
  syncPrompt();
  if (scroll) revealPrompt(focus);
  return block;
}

// Root entries act like three pages when clicked. The root listing remains, but
// the previous page/visible scrollback is replaced. Typed shell commands retain
// normal append-only behavior and the actual command history is never discarded.
const rootEntries = ['about.txt', 'posts', 'misc'].map(name => home + '/' + name);
async function keepRootListing() {
  const index = records.findIndex(({result}) =>
    result.kind === 'listing' && result.groups?.length === 1 &&
    result.groups[0].path === home &&
    rootEntries.every(path => result.entries.some(entry => entry.path === path)));
  if (index >= 0 && transcript.children[index]) {
    const listing = transcript.children[index];
    const record = records[index];
    // Retain the listing DOM itself, including its clickable entries and focus.
    for (const block of [...transcript.children]) if (block !== listing) block.remove();
    records.splice(0, records.length, record);
  } else {
    transcript.replaceChildren();
    records.length = 0;
    await execute(shell.cwd === home ? 'ls' : 'ls ~', {focus:false, scroll:false});
  }
}
async function openRootEntry(path) {
  await keepRootListing();
  const options = {focus:false, scroll:false};
  if (path === home + '/about.txt') {
    if (shell.cwd !== home) await execute('cd ~', options);
    await execute('cat about.txt', options);
  } else {
    const arg = shell.cwd === home ? path.slice(home.length + 1) : shell.displayPath(path);
    await execute('cd ' + quote(arg), options);
    await execute('ls', options);
  }
  window.scrollTo({top:0, behavior:'instant'});
}

async function openPath(path) {
  if (rootEntries.includes(path)) { await openRootEntry(path); return; }
  await ensureIndex();
  const entry = shell.entry(path);
  if (!entry) return;
  const arg = quote(commandPath(path));
  if (entry.type === 'dir') {
    await execute('cd ' + arg, {focus:false, scroll:false});
    await execute('ls', {focus:false});
  } else await execute('cat ' + arg, {focus:false});
}
document.addEventListener('click', event => {
  const target = event.target.closest('[data-command], [data-open-path]');
  if (!target) return;
  // Actual page links keep native navigation, copy-link and modifier-click
  // semantics. Only virtual subfolders and explicit commands are intercepted.
  if (target.matches('a[href]')) return;
  if (target.dataset.openPath) enqueue(() => openPath(target.dataset.openPath));
  else enqueue(() => execute(target.dataset.command, {focus:false}));
});
input.addEventListener('compositionstart', () => { composing = true; });
input.addEventListener('compositionend', () => { composing = false; });
form.addEventListener('submit', e => {
  e.preventDefault();
  if (!composing) {
    const command = input.value;
    input.value = '';
    clearSuggestions();
    enqueue(() => execute(command));
  }
});
input.addEventListener('input', clearSuggestions);

function moveHistory(direction) {
  const hist = shell.history;
  if (!hist.length) return;
  if (historyIndex === hist.length) draft = input.value;
  historyIndex = Math.max(0, Math.min(hist.length, historyIndex + direction));
  input.value = historyIndex === hist.length ? draft : hist[historyIndex];
  input.setSelectionRange(input.value.length, input.value.length);
  clearSuggestions();
}
function chooseSuggestion(value) {
  input.value = value;
  input.focus({preventScroll:true});
  input.setSelectionRange(input.value.length, input.value.length);
  clearSuggestions();
}
function autocomplete() {
  const matches = shell.complete(input.value);
  if (!matches.length) return;
  if (matches.length === 1) {
    chooseSuggestion(matches[0]);
    return;
  }
  let common = matches[0];
  for (const match of matches) {
    while (!match.startsWith(common)) common = common.slice(0, -1);
  }
  if (common.length > input.value.length) input.value = common;
  suggestions.replaceChildren(element('span', '', t('matches')));
  for (const match of matches.slice(0, 25)) {
    const button = element('button', '', match);
    button.type = 'button';
    button.addEventListener('click', () => chooseSuggestion(match));
    suggestions.append(button);
  }
  suggestions.hidden = false;
}
input.addEventListener('keydown', e => {
  if (e.isComposing || composing || e.keyCode === 229) return;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    const direction = e.key === 'ArrowUp' ? -1 : 1;
    if (hydrated) moveHistory(direction);
    else enqueue(() => moveHistory(direction));
  } else if (e.key === 'Tab' && input.value && !e.shiftKey && suggestions.hidden) {
    // A following Tab moves to controls so keyboard users can leave the field.
    if (!indexLoaded || !hydrated) {
      e.preventDefault();
      const draftValue = input.value;
      enqueue(async () => {
        await ensureIndex();
        if (input.value !== draftValue || document.activeElement !== input) return;
        const matches = shell.complete(draftValue);
        if (matches.length && !(matches.length === 1 && matches[0] === draftValue)) autocomplete();
        else document.getElementById('run-button')?.focus();
      });
    } else {
      const matches = shell.complete(input.value);
      if (matches.length && !(matches.length === 1 && matches[0] === input.value)) { e.preventDefault(); autocomplete(); }
    }
  } else if (e.key === 'Escape') {
    clearSuggestions();
  } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
    e.preventDefault(); input.value = ''; clearSuggestions(); enqueue(() => execute('clear'));
  } else if (e.ctrlKey && e.key.toLowerCase() === 'c' && input.selectionStart === input.selectionEnd) {
    e.preventDefault(); input.value = ''; clearSuggestions();
  }
});


function applyLanguageUI() {
  const copy = siteCopy[language];
  root.lang = copy.lang;
  root.dataset.uiLanguage = language;
  if (pageKind === 'home') {
    document.title = copy.title;
    document.querySelector('[name="description"]').content = copy.description;
    const canonicalUrl = pageUrl(language, configuredSiteUrl);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical && canonicalUrl) canonical.href = canonicalUrl;
    const metaValues = {
      'og:title': copy.title, 'og:description': copy.description, 'og:locale': copy.ogLocale,
      'og:locale:alternate': siteCopy[language === 'en' ? 'zh' : 'en'].ogLocale,
      'twitter:title': copy.title, 'twitter:description': copy.description,
    };
    if (canonicalUrl) metaValues['og:url'] = canonicalUrl;
    for (const [key,value] of Object.entries(metaValues)) {
      const nodes = document.querySelectorAll('meta[property="'+key+'"],meta[name="'+key+'"]');
      for (const node of nodes) node.content = value;
    }
    const jsonld = document.getElementById('profile-jsonld');
    if (jsonld) jsonld.textContent = JSON.stringify(makeStructuredData(language, configuredSiteUrl));
  }
  const brand = document.querySelector('.brand');
  if (brand) brand.href = localeHref(language);
  const icon = document.querySelector('link[rel=icon]');
  if (icon) icon.href = new URL('favicon.svg', siteBase).href;
  for (const [selector, attribute, datasetKey] of [
    ['[data-i18n]', null, 'i18n'],
    ['[data-i18n-aria]', 'aria-label', 'i18nAria'],
    ['[data-i18n-title]', 'title', 'i18nTitle'],
    ['[data-i18n-placeholder]', 'placeholder', 'i18nPlaceholder']
  ]) {
    for (const node of document.querySelectorAll(selector)) {
      const text = t(node.dataset[datasetKey]);
      if (attribute) node.setAttribute(attribute, text);
      else node.textContent = text;
    }
  }
  for (const link of document.querySelectorAll('[data-language]')) {
    if (pageKind === 'home') link.href = localeHref(link.dataset.language);
    if (link.dataset.language === language) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  setTheme(document.documentElement.dataset.theme, false);
  clearSuggestions();
}
function switchLanguage(next, {updateUrl = true} = {}) {
  if (!messages[next] || next === language) return;
  const old = shell;
  const topbar = document.querySelector('.topbar');
  const headerBottom = topbar.getBoundingClientRect().bottom;
  const oldBlocks = Array.from(transcript.children);
  const anchorIndex = window.scrollY > 0
    ? oldBlocks.findIndex(block => block.getBoundingClientRect().bottom > headerBottom)
    : -1;
  const anchorOffset = anchorIndex >= 0 ? oldBlocks[anchorIndex].getBoundingClientRect().top - headerBottom : 0;
  const oldScroll = window.scrollY;
  language = next;
  if (updateUrl) {
    try { history.pushState({locale: language}, '', localeHref(language)); }
    catch { /* The visual state remains usable even if History API is unavailable. */ }
  }
  applyLanguageUI();

  // Re-render the already visible transcript using the translated virtual tree.
  // Replay only the simulated shell calculation, never UI effects such as downloads
  // and theme toggles. Preserve current directory, previous directory and history.
  const replay = new Shell(treeForLanguage(), {language});
  shell = new Shell(treeForLanguage(), {language});
  shell.cwd = old.cwd;
  shell.previousCwd = old.previousCwd;
  shell.history = [...old.history];
  transcript.replaceChildren();
  for (const record of records) {
    const block = appendCommand(record.line, record.path);
    replay.cwd = record.path;
    replay.previousCwd = record.previousCwd;
    replay.history = old.history.slice(0, record.historyBefore);
    if (record.runtimeError) output(block, {kind:'error', text:t('shellError')});
    else if (record.result.kind === 'theme') output(block, {text:'theme: ' + record.theme});
    else if (record.result.kind === 'download') output(block, {text:t('downloaded')});
    else if (record.line === 'date') output(block, record.result);
    else output(block, replay.run(record.line));
  }
  cwd.textContent = shell.displayPath();
  const newAnchor = anchorIndex >= 0 ? transcript.children[anchorIndex] : null;
  if (newAnchor) {
    const delta = newAnchor.getBoundingClientRect().top - topbar.getBoundingClientRect().bottom - anchorOffset;
    window.scrollTo({top:window.scrollY + delta, behavior:'instant'});
  } else window.scrollTo({top:oldScroll, behavior:'instant'});
}
if (pageKind === 'home') {
  for (const link of document.querySelectorAll('[data-language]')) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enqueue(() => switchLanguage(link.dataset.language));
    });
  }
  window.addEventListener('popstate', () => {
    const path = location.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
    const englishPath = new URL(localeHref('en')).pathname.replace(/\/$/, '');
    enqueue(() => switchLanguage(path === englishPath ? 'en' : 'zh', {updateUrl:false}));
  });
}
const topbar = document.querySelector('.topbar');
function updateHeaderHeight() {
  document.documentElement.style.setProperty('--topbar-height', topbar.offsetHeight + 'px');
}
if ('ResizeObserver' in window) new ResizeObserver(updateHeaderHeight).observe(topbar);
updateHeaderHeight();

initializeTheme();
applyLanguageUI();
if (profile.github) {
  const url = profile.github.startsWith('https://') ? profile.github : 'https://github.com/' + profile.github.replace(/^github\.com\//, '');
  document.getElementById('github-link').href = url;
}
document.getElementById('year').textContent = new Date().getFullYear();
// The build has already rendered the command transcript into the document.
// Seed shell/history state without replacing or scrolling any rendered blocks.
// Directory and article pages need the index, but their already rendered article
// is not downloaded twice merely to initialize the static `cat` record.
async function hydratePage() {
  let commands;
  try { commands = JSON.parse(root.dataset.initialCommands || 'null'); } catch {}
  if (!Array.isArray(commands) || !commands.every(line => typeof line === 'string')) {
    commands = pageKind === 'home' ? ['ls', 'cat about.txt'] : ['ls', 'cd ' + (root.dataset.section === 'misc' ? 'misc' : 'posts'), 'ls'];
  }
  if (pageKind !== 'home') {
    try { await ensureIndex(); } catch { /* Static content remains available; retry on the next interaction. */ }
  }
  if (!transcript.children.length) {
    for (const line of commands) await execute(line, {focus:false, scroll:false});
  } else {
    for (const line of commands) {
      const record = {line, path:shell.cwd, previousCwd:shell.previousCwd, historyBefore:shell.history.length};
      record.result = shell.run(line);
      records.push(record);
    }
    for (const button of transcript.querySelectorAll('[data-open-path]')) {
      const entry = shell.entry(button.dataset.openPath);
      if (entry && !button.title) button.title = entry.title || t(entry.type === 'dir' ? 'openDirectory' : 'readFile') + entry.name;
    }
  }
  transcript.removeAttribute('data-prerendered-home');
  hydrated = true;
  syncPrompt();
}
workQueue = hydratePage().catch(() => { hydrated = true; syncPrompt(); });
