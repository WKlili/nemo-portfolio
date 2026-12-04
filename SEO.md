# elio.sh · SEO / GEO launch and validation

This portfolio contains one public résumé per language and optional original Markdown articles. Search engines and AI search services receive the same verifiable content that a human sees. Empty `posts/` and `misc/` pages are marked noindex and excluded from the sitemap; populated collections and articles become crawlable automatically.

## What is implemented

- Separate, static Chinese and English homepages. Each locale renders its own
  full résumé before JavaScript runs, with semantic identity and experience
  headings, paragraphs, lists, and links.
- Real HTML language links; switching languages in the browser also changes the
  URL so visitors can share/bookmark the selected version.
- Descriptive locale-specific page titles and descriptions focused on the
  profile's name, actual software-engineering role, AI applications, developer
  tools and technology stack.
- Structured identity data (Schema.org ProfilePage/Person), confirmed GitHub
  identity and employer/education/skills facts as applicable. No telephone,
  invented credentials, testimonials, or fabricated achievements.
- Production self-canonical URLs, reciprocal hreflang language references,
  sitemap and crawler directives, generated only from the configured public URL.
- Lightweight minified HTML and inline CSS, one fingerprinted minified browser script, and lazily loaded article data. The interactive shell is an enhancement, not a prerequisite for reading the résumé or any article.
- Preview remains noindex and listens only on the local loopback address.
  Robots directives are not authentication or access control.

## Build a public package

Set `SITE_URL` to the exact final public HTTPS address, including any intended
subdirectory. Do not use the preview address. Do not assume that the visual brand
`elio.sh` is an owned domain.

```sh
# Set SITE_URL to the actual public address first.
SITE_URL="$PUBLIC_SITE_URL" npm run build
npm test
```

Deploy only the generated production `dist/` directory to the matching address.
Make the English page accessible at `en/` under that address. Use HTTPS, and
redirect alternate hostname/scheme or `index.html` variants to the canonical
URLs where the host supports it. If the site is deployed in a subdirectory,
the domain's root robots.txt must allow that location; robots.txt is only
recognized at the domain root.

## Once actually published

1. Check the two live pages with an ordinary HTTP request and with JavaScript
   disabled. Verify HTTP 200, readable résumé content, one H1, language, canonical,
   and reciprocal hreflang. Confirm no preview noindex directive remains.
2. Check the actual root robots.txt and sitemap URL. Ensure crawlers are not
   blocked by CDN challenges, authentication, redirect loops, or unintended
   noindex HTTP headers.
3. Verify the public property in Google Search Console and Bing Webmaster Tools;
   submit the generated sitemap and inspect the two URLs. Ask for indexing only
   once they are publicly available. IndexNow may be configured after the host
   and ownership key are known; no submission or external account action has
   been performed during local development.
4. Link the canonical portfolio from the owner's GitHub profile (only with owner
   approval), and use consistent public name/role across verified profiles.
5. When adding real blog posts under `posts/` or `misc/`, the build creates stable article URLs, titles, author structured data, canonical URLs and sitemap entries automatically. Provide accurate publication dates and descriptions in Markdown frontmatter when available. Add original case studies with
   factual, verifiable details, not invented metrics or keyword stuffing.
6. Monitor impressions, indexing, crawl issues and AI citation visibility in the
   available webmaster tools. Use name-based and factual queries such as
   "chen.h ChainIDE", "chen.h developer tools", "chen.h AI 专利交底书审阅" and
   "chen.h Alibaba merchant workbench"; these are examples for monitoring,
   not promises of ranking.

Public search discovery is an external process: technical readiness does
not guarantee indexing, ranking, AI citations, or the timing of any of them.
Model-training crawler controls are separate from AI search discovery; review
those preferences before public launch if needed.

## Authoritative references

- [Google: localized versions and hreflang](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google: ProfilePage structured data](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- [Google: AI search optimization](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Google: sitemap generation and submission](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a)
- [OpenAI: crawler controls](https://developers.openai.com/api/docs/bots)

Standard SEO and helpful, factual content are the foundation of GEO. No
special `llms.txt` ranking treatment or guaranteed citations are assumed.
