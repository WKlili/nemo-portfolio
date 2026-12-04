// Production-only transformations: one self-contained browser bundle and inline
// minified CSS. Report on-wire compression estimates without shipping redundant
// .gz/.br files, which require an encoding-aware host to serve correctly.
import { build as bundle, transform } from 'esbuild';
import { minify } from 'html-minifier-terser';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';

export function sizeStats(value) {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value);
  return {
    raw: bytes.byteLength,
    gzip: gzipSync(bytes, {level: 9}).byteLength,
    brotli: brotliCompressSync(bytes, {
      params: {[constants.BROTLI_PARAM_QUALITY]: 11},
    }).byteLength,
  };
}

/** Bundle every browser module into a single immutable ESM file. */
export async function prepareOptimizedAssets(rootDir, outputDir) {
  const root = resolve(rootDir);
  const assetDir = join(resolve(outputDir), 'assets');
  const [result, sourceCss] = await Promise.all([
    bundle({
      absWorkingDir: root,
      entryPoints: ['app.js'],
      outfile: 'app.js',
      bundle: true,
      minify: true,
      format: 'esm',
      platform: 'browser',
      target: 'es2022',
      sourcemap: false,
      legalComments: 'none',
      treeShaking: true,
      write: false,
      metafile: true,
    }),
    readFile(join(root, 'style.css'), 'utf8'),
  ]);
  if (result.outputFiles.length !== 1 || Object.values(result.metafile.outputs).some(output => output.imports.length)) {
    throw new Error('The browser app must produce exactly one self-contained JavaScript bundle');
  }
  const javascript = Buffer.from(result.outputFiles[0].contents);
  const {code} = await transform(sourceCss, {
    loader: 'css', minify: true, target: 'es2022',
  });
  const css = code.trim();
  const hash = createHash('sha256').update(javascript).digest('hex').slice(0, 12);
  const filename = 'app.' + hash + '.js';
  const scriptPath = 'assets/' + filename;
  await mkdir(assetDir, {recursive: true});
  await writeFile(join(assetDir, filename), javascript);
  // Clear only earlier generated bundles, not user-authored files. There is one
  // browser app payload per build even when repeatedly building into one folder.
  const oldAssets = await readdir(assetDir, {withFileTypes:true});
  await Promise.all(oldAssets.filter(entry => entry.isFile() && /^app\.[a-f0-9]{12}\.js$/.test(entry.name) && entry.name !== filename)
    .map(entry => unlink(join(assetDir, entry.name))));
  return {
    scriptPath,
    css,
    stats: {javascript: sizeStats(javascript), css: sizeStats(css)},
  };
}

/**
 * HTML compression keeps structural tags, accessibility attributes, JSON-LD and
 * scripts intact. Standard HTML pre/textarea preserve whitespace automatically;
 * the additional fragments cover terminal text with CSS white-space:pre-wrap.
 */
export async function minifyPage(html) {
  return minify(html, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    collapseInlineTagWhitespace: false,
    removeComments: true,
    removeAttributeQuotes: false,
    removeOptionalTags: false,
    removeEmptyAttributes: false,
    removeRedundantAttributes: false,
    decodeEntities: false,
    minifyCSS: false,
    minifyJS: false,
    keepClosingSlash: true,
    ignoreCustomFragments: [
      /<p\b[^>]*\bclass="[^"]*\bresume-contact\b[^"]*"[^>]*>[\s\S]*?<\/p>/gi,
      /<span\b[^>]*\bclass="[^"]*\bcommand-text\b[^"]*"[^>]*>[\s\S]*?<\/span>/gi,
    ],
  });
}
