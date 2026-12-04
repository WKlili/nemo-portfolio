// Build-time Markdown ingestion; no parser or document contents in the browser bundle.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, resolve } from 'node:path';
import MarkdownIt from 'markdown-it';
import { parseDocument } from 'yaml';
import { HOME } from './identity.js';

const sections = ['posts', 'misc'];
const parser = new MarkdownIt({ html: false, linkify: false, typographer: false });
const defaultValidateLink = parser.validateLink.bind(parser);
parser.validateLink = value => {
  // Keep relative links, anchors and ordinary web/contact destinations only.
  // Markdown-it also checks normalized URL forms for known unsafe protocols.
  const url = String(value).trim();
  if (!defaultValidateLink(url)) return false;
  const scheme = url.match(/^([a-z][a-z0-9+.-]*):/i);
  return !scheme || /^(https?|mailto)$/i.test(scheme[1]);
};
const digest = value => createHash('sha256').update(value).digest('hex');
const fail = (path, message) => { throw new Error(path + ': ' + message); };

function walk(directory, prefix = '') {
  if (!existsSync(directory)) return [];
  const stat = lstatSync(directory);
  if (stat.isSymbolicLink() || !stat.isDirectory()) return [];
  const entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return entries.flatMap(entry => {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) return [];
    const relativePath = prefix + entry.name;
    const absolutePath = join(directory, entry.name);
    if (entry.isDirectory()) return walk(absolutePath, relativePath + '/');
    return entry.isFile() && /\.md$/i.test(entry.name) ? [{ relativePath, absolutePath }] : [];
  });
}

function splitFrontmatter(raw, file) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!text.startsWith('---\n')) return { attributes: {}, markdown: text };
  // A standalone leading horizontal rule remains ordinary Markdown unless
  // there is a closing frontmatter delimiter.
  const match = /^---\n([\s\S]*?)^---[ \t]*(?:\n|$)/m.exec(text);
  if (!match || match.index !== 0) return { attributes: {}, markdown: text };
  const parsed = parseDocument(match[1], { schema: 'core', strict: true, uniqueKeys: true });
  if (parsed.errors.length) fail(file, 'invalid YAML frontmatter: ' + parsed.errors[0].message);
  let attributes;
  try { attributes = parsed.toJS({ maxAliasCount: 20 }) ?? {}; }
  catch (error) { fail(file, 'invalid YAML frontmatter: ' + error.message); }
  if (!attributes || typeof attributes !== 'object' || Array.isArray(attributes) ||
      Object.getPrototypeOf(attributes) !== Object.prototype) {
    fail(file, 'frontmatter must be a mapping');
  }
  return { attributes, markdown: text.slice(match[0].length) };
}

function inlineText(token) {
  if (!token) return '';
  if (token.children) return token.children.map(inlineText).join('');
  if (token.type === 'softbreak' || token.type === 'hardbreak') return ' ';
  if (token.type === 'text' || token.type === 'code_inline' || token.type === 'image') return token.content ?? '';
  return '';
}

const tidyText = text => String(text ?? '').replace(/\s+/gu, ' ').trim();

function headingText(tokens) {
  const i = tokens.findIndex(token => token.type === 'heading_open');
  return i < 0 ? '' : tidyText(inlineText(tokens[i + 1]));
}

function paragraphText(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type === 'paragraph_open') {
      const text = tidyText(inlineText(tokens[i + 1]));
      if (text) return text;
    }
  }
  return '';
}

function optionalString(attributes, key, file) {
  const value = attributes[key];
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') fail(file, key + ' must be a string');
  return tidyText(value);
}

function descriptionFor(tokens, title) {
  const text = paragraphText(tokens) || title;
  const chars = Array.from(text);
  return chars.length > 165 ? chars.slice(0, 162).join('').trimEnd() + '…' : text;
}

function localeFor(attributes, title, markdown, file) {
  const raw = optionalString(attributes, 'lang', file) || optionalString(attributes, 'language', file);
  if (!raw) return /\p{Script=Han}/u.test(title + '\n' + markdown) ? 'zh' : 'en';
  if (/^zh(?:[-_](?:CN|Hans|TW|Hant|HK))?$/i.test(raw)) return 'zh';
  if (/^en(?:[-_][a-z]{2})?$/i.test(raw)) return 'en';
  fail(file, 'unsupported lang/language (use zh or en)');
}

function dateFor(attributes, file) {
  const date = optionalString(attributes, 'date', file);
  if (!date) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(file, 'date must use YYYY-MM-DD');
  const timestamp = Date.parse(date + 'T00:00:00.000Z');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
    fail(file, 'date is not a valid calendar date');
  }
  return date;
}

function tagsFor(attributes, file) {
  const value = attributes.tags;
  if (value === undefined || value === null) return undefined;
  const values = typeof value === 'string' ? value.split(',') : value;
  if (!Array.isArray(values) || values.some(tag => typeof tag !== 'string')) {
    fail(file, 'tags must be a list of strings or a comma-separated string');
  }
  const tags = [...new Set(values.map(tidyText).filter(Boolean))];
  return tags.length ? tags : undefined;
}

function slugSegment(value) {
  const slug = value.normalize('NFKC').toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\p{Mark}]+/gu, '-').replace(/^-+|-+$/g, '');
  return encodeURIComponent(slug || 'entry-' + digest(value).slice(0, 10));
}

function slugFor(relativePath) {
  return relativePath.replace(/\.md$/i, '').split('/').map(slugSegment).join('/');
}

export function directoryRoute(section, language = 'zh') {
  if (!sections.includes(section)) throw new Error('Unknown document section: ' + section);
  if (language !== 'zh' && language !== 'en') throw new Error('Unsupported language: ' + language);
  return (language === 'en' ? 'en/' : '') + section + '/';
}

export function documentRoute(doc) {
  return directoryRoute(doc.section, doc.language) + doc.slugPath + '/';
}

function rasterExtension(buffer, ext) {
  if (ext === '.png' && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return '.png';
  if (/^\.jpe?g$/.test(ext) && buffer.length >= 3 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return '.jpg';
  if (ext === '.gif' && /^GIF8[79]a$/.test(buffer.subarray(0, 6).toString('ascii'))) return '.gif';
  if (ext === '.webp' && buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp';
  if (ext === '.avif' && buffer.length >= 16 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const boxSize = buffer.readUInt32BE(0);
    const brands = [buffer.subarray(8, 12).toString('ascii')];
    for (let offset = 16; offset + 4 <= Math.min(boxSize || buffer.length, buffer.length); offset += 4) {
      brands.push(buffer.subarray(offset, offset + 4).toString('ascii'));
    }
    if (brands.some(brand => brand === 'avif' || brand === 'avis')) return '.avif';
  }
  return '';
}

const allowedRasterExtensions = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif']);

function localImage(doc, href, sourceBase, root) {
  const docPath = doc.section + '/' + doc.relativePath;
  const invalid = message => fail(docPath, 'image "' + href + '": ' + message);
  let target, decoded;
  try {
    target = new URL(href, sourceBase);
    decoded = decodeURIComponent(target.pathname.slice(1));
  } catch { invalid('invalid relative URL'); }
  if (decoded.includes('\\') || decoded.includes('\0')) invalid('invalid image path');
  const normalized = posix.normalize(decoded);
  const parts = normalized.split('/');
  if (!sections.includes(parts[0]) || parts.length < 2 ||
      parts.some(part => !part || part.startsWith('.'))) invalid('must resolve inside posts/ or misc/ without hidden paths or traversal outside them');
  const ext = posix.extname(normalized).toLowerCase();
  if (!allowedRasterExtensions.has(ext)) invalid('unsupported image format (PNG, JPEG, GIF, WebP and AVIF only)');

  // lstat each segment, so even a nested directory symlink cannot escape the
  // document collection or reference unreviewed local files.
  let path = root;
  for (let i = 0; i < parts.length; i++) {
    path = join(path, parts[i]);
    let stat;
    try { stat = lstatSync(path); }
    catch { invalid('local image not found: ' + normalized); }
    if (stat.isSymbolicLink()) invalid('symbolic links are not permitted');
    if (i < parts.length - 1 ? !stat.isDirectory() : !stat.isFile()) {
      invalid('not a regular image file: ' + normalized);
    }
  }
  const buffer = readFileSync(path);
  const detected = rasterExtension(buffer, ext);
  if (!detected) invalid('image signature does not match its raster file extension');
  const outputPath = 'assets/content-images/' + digest(buffer) + detected;
  return {
    asset: { sourcePath: path, outputPath },
    url: posix.relative(documentRoute(doc), outputPath) + target.search + target.hash,
  };
}

function renderDoc(doc, tokens, routes, root) {
  // The page template owns the H1. Remove a matching first heading, and
  // demote remaining H1 headings (and their subheadings) to article headings.
  const firstHeading = tokens.findIndex(token => token.type === 'heading_open');
  if (firstHeading >= 0 && tokens[firstHeading].level === 0 &&
      tidyText(inlineText(tokens[firstHeading + 1])) === doc.title) {
    tokens.splice(firstHeading, 3);
  }
  const shouldDemote = tokens.some(token => token.type === 'heading_open' && token.tag === 'h1');
  if (shouldDemote) {
    for (const token of tokens) {
      if (/^heading_(?:open|close)$/.test(token.type)) {
        token.tag = 'h' + Math.min(6, Number(token.tag.slice(1)) + 1);
      }
    }
  }

  // Standard relative links to source Markdown files are translated to their
  // generated pages, preserving deployment subpaths and cross-language routes.
  const sourceBase = 'https://example.invalid/' + doc.section + '/' +
    doc.relativePath.split('/').map(encodeURIComponent).join('/');
  for (const token of tokens) {
    if (!token.children) continue;
    for (const child of token.children) {
      if (child.type === 'image') {
        child.attrSet('loading', 'lazy');
        child.attrSet('decoding', 'async');
        const src = child.attrGet('src');
        if (!src) fail(doc.section + '/' + doc.relativePath, 'image has an empty URL');
        if (!/^(?:https?:|\/\/)/i.test(src)) {
          if (/^[a-z][a-z0-9+.-]*:/i.test(src)) {
            fail(doc.section + '/' + doc.relativePath, 'unsupported image URL scheme: ' + src);
          }
          const { asset, url } = localImage(doc, src, sourceBase, root);
          if (!doc.assets.some(item => item.outputPath === asset.outputPath)) doc.assets.push(asset);
          child.attrSet('src', url);
        }
        continue;
      }
      if (child.type !== 'link_open') continue;
      const href = child.attrGet('href');
      if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href)) continue;
      try {
        const target = new URL(href, sourceBase);
        const targetDoc = routes.get(decodeURIComponent(target.pathname.slice(1)));
        if (!targetDoc) continue;
        const relative = posix.relative(documentRoute(doc), documentRoute(targetDoc));
        child.attrSet('href', (relative ? relative + '/' : './') + target.search + target.hash);
      } catch { /* Keep ordinary unresolved links unchanged. */ }
    }
  }

  return parser.renderer.render(tokens, parser.options, {});
}

/** Load Markdown files recursively from posts/ and misc/. */
export function loadDocuments(rootDir) {
  const root = resolve(rootDir);
  const docs = [];
  const routes = new Map();
  const routePaths = new Map();
  const ids = new Set();

  for (const section of sections) {
    for (const { relativePath, absolutePath } of walk(join(root, section))) {
      const file = section + '/' + relativePath;
      const { attributes, markdown } = splitFrontmatter(readFileSync(absolutePath, 'utf8'), file);
      const tokens = parser.parse(markdown, {});
      const stem = relativePath.split('/').at(-1).replace(/\.md$/i, '');
      const title = optionalString(attributes, 'title', file) || headingText(tokens) ||
        tidyText(stem.replace(/[-_]+/g, ' ')) || stem;
      const doc = {
        id: digest(file).slice(0, 20),
        section,
        relativePath,
        virtualPath: HOME + '/' + file,
        slugPath: slugFor(relativePath),
        language: localeFor(attributes, title, markdown, file),
        title,
        description: optionalString(attributes, 'description', file) || descriptionFor(tokens, title),
        date: dateFor(attributes, file),
        tags: tagsFor(attributes, file),
        markdown,
        html: '',
        assets: [],
      };
      const route = documentRoute(doc);
      if (routePaths.has(route)) fail(file, 'generated route collision with ' + routePaths.get(route));
      if (ids.has(doc.id)) fail(file, 'generated document id collision');
      routePaths.set(route, file);
      ids.add(doc.id);
      docs.push({ doc, tokens });
      routes.set(file, doc);
    }
  }

  for (const { doc, tokens } of docs) doc.html = renderDoc(doc, tokens, routes, root);
  return docs.map(({ doc }) => doc).sort((a, b) =>
    (b.date || '').localeCompare(a.date || '') ||
    a.section.localeCompare(b.section, 'en') || a.relativePath.localeCompare(b.relativePath, 'en'));
}
