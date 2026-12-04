# Chen Huang · Terminal Portfolio

A personal résumé site with an interactive, browser-side Linux-style shell.
The visual direction is inspired by minimalist terminal-themed personal websites;
the interface, shell implementation, and content are original to this project.

## Local preview

The website has no third-party browser runtime dependencies. Build-time dependencies are locked in `package-lock.json`. Run `npm ci` once, then `npm start`. The build generates fully rendered, minified HTML, inline CSS and one fingerprinted browser script into `.preview/`; the loopback preview server sends gzip-compressed responses.

```bash
cd /root/jianli/terminal-resume
npm ci
npm start
```

Open http://127.0.0.1:8765/ in a browser. The server binds to loopback only.
The local preview is deliberately marked noindex. For GitHub Pages, follow [DEPLOY.md](DEPLOY.md); the included workflow runs automatically whenever the main branch changes. To generate the indexable production package, read [SEO.md](SEO.md), then set `SITE_URL` to the actual public HTTPS site URL and run `npm run build`. Deploy only the generated `dist/` directory. No backend, sign-in, or secret is needed.

## Use

Visitors may click any file or directory shown by `ls`, or type commands:

```sh
ls -l
cat about.txt
cd posts
ls
cd ..
cat about.txt | grep ChainIDE
tree
help
theme dark
download
```

Tab completion, ↑/↓ command recall, Ctrl+L clear, and light/dark theme switching
are included. The sticky header includes a Chinese/English switch. Browse files and directories using Linux-style commands or by clicking filenames. Typed commands extend the terminal transcript until `clear` is used; clicking one of the three home entries keeps the root listing and replaces the page below it, while preserving command history. The résumé, terminal help, and downloads follow the selected language, while file names and shell commands remain unchanged. `download` saves a UTF-8 text résumé containing the public website content.

The complete résumé lives in `about.txt`; entering `posts/` or `misc/` displays a short localized directory note and the generated article links. Clicking a Markdown file opens its own fully rendered static page. Typed `cat`, `grep`, etc. read Markdown lazily from the virtual filesystem. The shell is read-only: commands only operate on the virtual résumé and built article data. It cannot execute operating-system commands, access the host filesystem, or perform arbitrary network requests.

## Content

`content.js` contains profile information and the virtual filesystem.
It is based on the supplied December 3, 2026 senior software engineer PDF résumé,
with private telephone information intentionally omitted. Review the content and
contact details before publishing. The production build removes the preview noindex setting and generates real canonical and sitemap URLs from the configured public address.

```
~
├── about.txt
├── posts/
└── misc/
```

## Update articles

Write Markdown directly under the real repository folders `posts/` and `misc/`.
Each file is rendered at build time; no Markdown parser or article body is
loaded on the homepage. Optional frontmatter:

```yaml
---
title: My article title
lang: en
date: "2026-12-04"
description: A short factual summary
tags: [engineering]
---
```

Without frontmatter, the first Markdown heading becomes the title and the
language is inferred from the text. Use stable filenames, and keep relative
image assets in the content folders. Local raster images are copied to hashed
assets and lazy-loaded. The generated pages, canonical URLs and sitemap are
updated automatically by GitHub Actions after a push to `main`.
No placeholder articles have been added.

## Tests

```sh
npm test
```
