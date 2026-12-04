<div align="center">

# `nemo.sh`

A personal website, expressed as a Unix-style home directory.

[**中文 ↗**](https://wklili.github.io/nemo-portfolio/) &nbsp;·&nbsp; [**English ↗**](https://wklili.github.io/nemo-portfolio/en/)

</div>

```console
guest@nemo:~ $ ls
about.txt    posts/    misc/

guest@nemo:~ $ cat about.txt | head -3
Chen Huang
Senior Software Engineer · Senior Frontend · Full-stack AI Applications
Nanjing, China

guest@nemo:~ $
```

## Interface

The terminal isn't just a visual theme. It's the navigation model.

Explore the filesystem with `ls`, `cd` and `cat`, search with `grep`, or combine commands with pipes. File links work alongside keyboard navigation, Tab completion and command history.

## Architecture

- **Static-first** — pre-rendered HTML, semantic content and bilingual URLs.
- **Minimal runtime** — native JavaScript, one minified bundle, no frontend framework.
- **Virtual shell** — a read-only filesystem running entirely in the browser.
- **Markdown publishing** — build-time rendering, stable article URLs and automatic GitHub Pages deployment.

## Writing

```text
posts/    Technical articles and engineering notes
misc/     Experiments and observations
```

Every Markdown file is a source document. Changes to either directory are automatically rendered, indexed in the sitemap, and published through GitHub Actions.
