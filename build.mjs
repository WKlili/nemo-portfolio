// Generate crawlable, minified static pages from the résumé and Markdown.
// All publishing happens through a separate, explicit production output.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join } from 'node:path';
import { isIP } from 'node:net';
import { Shell } from './shell.js';
import { tree, englishTree, profile } from './content.js';
import { messages } from './i18n.js';
import { siteCopy, makeStructuredData } from './site.config.mjs';
import { renderAboutHTML } from './resume-render.js';
import { loadDocuments, documentRoute, directoryRoute } from './markdown.mjs';
import { mergeDocumentIndex, HOME, routeForHome } from './public-content.js';
import { prepareOptimizedAssets, minifyPage, sizeStats } from './optimize.mjs';

const root = fileURLToPath(new URL('.',import.meta.url));
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const quote = path => /[\s"'\\|;&<>]/.test(path) ? '"'+path.replace(/["\\]/g,'\\$&')+'"' : path;
const early = '<script>try{if(localStorage.getItem("chen-sh-theme")==="dark"){document.documentElement.dataset.theme="dark";document.querySelector(\'meta[name="theme-color"]\').content="#191d1a"}}catch(e){}</script>';
const write = (file, value) => {mkdirSync(dirname(file),{recursive:true});writeFileSync(file,value)};
const publicUrl = (siteUrl, route='') => siteUrl ? new URL(route,siteUrl).href : '';
const sections = ['posts','misc'];

export function normalizeSiteUrl(value = '') {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  let url;
  try { url = new URL(raw); } catch { throw new Error('SITE_URL must be an absolute HTTPS deployment URL'); }
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.port ||
      !hostname.includes('.') || isIP(hostname.replace(/^\[|\]$/g, '')) ||
      /(?:^|\.)(?:localhost|local|invalid|test)$/.test(hostname) ||
      !hostname.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))) {
    throw new Error('SITE_URL must be a public HTTPS domain or its deployment subpath, without credentials, query, or hash');
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/';
  return url.href;
}

export function documentIndex(docs) {
  return docs.map(doc=>({
    id:doc.id,section:doc.section,relativePath:doc.relativePath,virtualPath:doc.virtualPath,
    title:doc.title,description:doc.description,language:doc.language,date:doc.date,tags:doc.tags,
    route:documentRoute(doc),rawPath:'data/articles/'+doc.id+'.json',
    byteLength:Buffer.byteLength(doc.markdown),
  }));
}
function pageRoute(page) {
  if(page.kind==='article') return documentRoute(page.doc);
  if(page.kind==='directory') return directoryRoute(page.section,page.language);
  return routeForHome(page.language);
}
function baseFor(route) {return route ? '../'.repeat(route.split('/').filter(Boolean).length) : './';}
function routeForLanguage(page, language) {
  if(page.kind==='article') return language===page.language ? pageRoute(page) : directoryRoute(page.section,language);
  if(page.kind==='directory') return directoryRoute(page.section,language);
  return routeForHome(language);
}
function prompt(path) {
  return '<span class="prompt"><span class="prompt-user">guest</span><span class="prompt-at">@</span><span class="prompt-host">'+escape(profile.username)+'</span><span class="prompt-punctuation">:</span><span class="prompt-path">'+escape(path)+'</span><span class="prompt-punctuation"> $</span></span>';
}
function commandLine(command,path) {
  return '<div class="command-line">'+prompt(path)+'<span class="command-text">'+escape(command)+'</span></div>';
}
function block(command,path,output='') {return '<div class="command-block">'+commandLine(command,path)+output+'</div>'}
function fileLink(entry,language,base,index) {
  let route;
  if(entry.path===HOME+'/about.txt') route=routeForHome(language);
  else if(sections.includes(entry.path.slice(HOME.length+1))) route=directoryRoute(entry.path.slice(HOME.length+1),language);
  else route=index.find(doc=>doc.virtualPath===entry.path)?.route;
  const name=entry.displayName || entry.name+(entry.type==='dir'?'/':'');
  const cls='file-entry'+(entry.type==='dir'?' directory':'');
  const title=entry.title || messages[language][entry.type==='dir'?'openDirectory':'readFile']+entry.name;
  const attrs='class="'+cls+'" data-open-path="'+escape(entry.path)+'" title="'+escape(title)+'"';
  if(route!==undefined) return '<a '+attrs+' data-route-link href="'+escape(base+route)+'">'+escape(name)+'</a>';
  return '<button type="button" '+attrs+'>'+escape(name)+'</button>';
}
function initialTranscript(page,docs,index,base) {
  const lang=page.language;
  const loaded=new Map(docs.map(doc=>[doc.id,doc.markdown]));
  const shell=new Shell(mergeDocumentIndex(lang==='en'?englishTree:tree,index,lang,loaded),{language:lang});
  const commands=[];
  function run(command,renderer=out=>out.text?'<pre class="output-text">'+escape(out.text)+'</pre>':'') {
    const path=shell.displayPath(); commands.push(command);
    return block(command,path,renderer(shell.run(command)));
  }
  let html=run('ls',out=>'<div class="file-grid output">'+out.entries.map(entry=>fileLink(entry,lang,base,index)).join('')+'</div>');
  if(page.kind==='home') {
    html+=run('cat about.txt',out=>'<div class="output output-file output-about">'+renderAboutHTML(out.text,profile)+'</div>');
  } else {
    html+=run('cd '+page.section,out=>{
      if(page.kind==='directory' && index.some(doc=>doc.section===page.section)){
        const label=pageCopy(page).title.split(' | ')[0];
        return '<div class="output directory-intro"><h1>'+escape(label)+'</h1><p>'+escape(out.text)+'</p></div>';
      }
      return out.text?'<pre class="output-text">'+escape(out.text)+'</pre>':'';
    });
    if(page.kind==='directory') {
      const list=index.filter(doc=>doc.section===page.section);
      const nested=list.some(doc=>doc.relativePath.includes('/'));
      html+=run(nested?'find . -type f':'ls',()=>{
        if(!list.length) return '';
        return '<div class="file-grid output document-list">'+list.map(doc=>fileLink({
          path:doc.virtualPath,name:doc.relativePath,displayName:doc.relativePath,type:'file',title:doc.title
        },lang,base,index)).join('')+'</div>';
      });
    } else {
      const doc=page.doc;
      html+=run('cat '+quote(doc.relativePath),()=>{
        const date=doc.date?'<time datetime="'+escape(doc.date)+'">'+escape(doc.date)+'</time>':'';
        const author='<span>'+escape(lang==='en'?profile.englishName:profile.name)+'</span>';
        const tags=doc.tags?.length?'<span>'+escape(doc.tags.join(' · '))+'</span>':'';
        return '<div class="output output-file"><article class="markdown-article output-text"><h1>'+escape(doc.title)+'</h1>'+
          '<p class="article-meta">'+[author,date,tags].filter(Boolean).join(' · ')+'</p>'+doc.html+'</article></div>';
      });
    }
  }
  return {html,commands,cwd:shell.displayPath()};
}

function pageCopy(page) {
  const lang=page.language, copy=siteCopy[lang];
  if(page.kind==='home') return copy;
  if(page.kind==='article') return {...copy,title:page.doc.title+' | '+(lang==='en'?profile.englishName:profile.name),description:page.doc.description};
  const label=page.section==='posts'?(lang==='en'?'Technical posts':'技术文章'):(lang==='en'?'Notes and experiments':'随手记录与实验');
  return {...copy,title:label+' | '+(lang==='en'?profile.englishName:profile.name),description:lang==='en'
    ? label+' by '+profile.publicName+', covering software engineering, developer tools and AI applications.'
    : profile.publicName+' 的'+label+'，记录软件工程、开发者工具与 AI 应用中的真实思考和实践。'};
}
function pageStructuredData(page,siteUrl,index) {
  if(page.kind==='home') return makeStructuredData(page.language,siteUrl);
  const url=publicUrl(siteUrl,pageRoute(page));
  const copy=pageCopy(page);
  if(page.kind==='article') {
    const doc=page.doc;
    return {'@context':'https://schema.org','@type':page.section==='posts'?'BlogPosting':'Article',
      ...(url?{'@id':url+'#article',url,mainEntityOfPage:url}:{}),
      headline:doc.title,description:doc.description,inLanguage:copy.lang,
      author:{'@type':'Person',name:siteCopy[page.language].personName,sameAs:[profile.github,profile.x],...(siteUrl?{'@id':siteUrl+'#person',url:siteUrl}:{})},
      ...(doc.date?{datePublished:doc.date}:{}),...(doc.tags?.length?{keywords:doc.tags.join(', ')}:{})};
  }
  return {'@context':'https://schema.org','@type':'CollectionPage',
    ...(url?{url}:{}),name:copy.title,description:copy.description,inLanguage:copy.lang,
    mainEntity:{'@type':'ItemList',itemListElement:index.filter(doc=>doc.section===page.section).map((doc,i)=>({
      '@type':'ListItem',position:i+1,name:doc.title,...(siteUrl?{url:publicUrl(siteUrl,doc.route)}:{})
    }))}};
}
function metadata(page,siteUrl,index) {
  const language=page.language, copy=pageCopy(page), other=siteCopy[language==='zh'?'en':'zh'];
  const meta=(name,value,property=false)=>'<meta '+(property?'property':'name')+'="'+escape(name)+'" content="'+escape(value)+'">';
  const indexable=Boolean(siteUrl)&&(page.kind!=='directory'||index.some(doc=>doc.section===page.section));
  const tags=[
    '<title>'+escape(copy.title)+'</title>',meta('description',copy.description),
    meta('robots',indexable?'index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1':siteUrl?'noindex,follow':'noindex,nofollow'),
    meta('og:type',page.kind==='article'?'article':page.kind==='home'?'profile':'website',true),
    meta('og:site_name',profile.username+' · '+profile.englishName,true),meta('og:title',copy.title,true),meta('og:description',copy.description,true),
    meta('og:locale',copy.ogLocale,true),meta('og:locale:alternate',other.ogLocale,true),
    meta('twitter:card','summary'),meta('twitter:title',copy.title),meta('twitter:description',copy.description)
  ];
  if(page.kind==='article'&&page.doc.date) tags.push(meta('article:published_time',page.doc.date,true));
  if(siteUrl) {
    const canonical=publicUrl(siteUrl,pageRoute(page));
    tags.push('<link rel="canonical" href="'+escape(canonical)+'">',meta('og:url',canonical,true));
    if(page.kind!=='article') {
      for(const lang of ['zh','en']) tags.push('<link rel="alternate" hreflang="'+siteCopy[lang].lang+'" href="'+escape(publicUrl(siteUrl,routeForLanguage(page,lang)))+'">');
      tags.push('<link rel="alternate" hreflang="x-default" href="'+escape(publicUrl(siteUrl,routeForLanguage(page,'zh')))+'">');
    }
  }
  tags.push('<script type="application/ld+json" id="profile-jsonld">'+json(pageStructuredData(page,siteUrl,index))+'</script>');
  return tags.join('\n  ');
}
function localeSwitch(page,base) {
  return ['zh','en'].map(lang=>{
    const href=base+routeForLanguage(page,lang), label=lang==='zh'?'简体中文':'English';
    return '<a data-language="'+lang+'" lang="'+siteCopy[lang].lang+'" hreflang="'+siteCopy[lang].lang+'" href="'+escape(href)+'" aria-label="'+label+'"'+
      (lang===page.language?' aria-current="page"':'')+'>'+(lang==='zh'?'中':'EN')+'</a>';
  }).join('<span aria-hidden="true">/</span>');
}
function localizeUI(html,language) {
  const copy=messages[language];
  return html.replace(/<(span|button)([^>]*\bdata-i18n="([^"]+)"[^>]*)>([^<]*)<\/\1>/g,
    (_,tag,attrs,key,old)=>'<'+tag+attrs+'>'+escape(copy[key]??old)+'</'+tag+'>')
    .replace(/<[^<>]*\bdata-i18n-(?:aria|title|placeholder)="[^"]+"[^<>]*>/g,tag=>{
      for(const [kind,key] of [...tag.matchAll(/\bdata-i18n-(aria|title|placeholder)="([^"]+)"/g)].map(m=>m.slice(1))) {
        const attribute=kind==='aria'?'aria-label':kind;
        if(copy[key]!==undefined) tag=tag.replace(new RegExp('\\s'+attribute+'="[^"]*"'),' '+attribute+'="'+escape(copy[key])+'"');
      }
      return tag;
    });
}

export function renderPage({language='zh',siteUrl='',kind='home',section='',doc=null,docs=[],assets}={}) {
  if(!Object.hasOwn(siteCopy,language)) throw new Error('Unsupported language: '+language);
  siteUrl=normalizeSiteUrl(siteUrl);
  const page={language,kind,section,doc}, route=pageRoute(page), base=baseFor(route);
  const index=documentIndex(docs), initial=initialTranscript(page,docs,index,base);
  const theme=['light','dark'].map(current=>'<span data-copy-theme="'+current+'">'+escape(messages[language][current==='dark'?'lightMode':'darkMode'])+'</span>').join('');
  let html=read('./index.template.html')
    .replaceAll('{{HTML_LANG}}',siteCopy[language].lang).replaceAll('{{LANGUAGE}}',language)
    .replaceAll('{{SITE_BASE}}',base).replaceAll('{{SITE_URL}}',escape(siteUrl))
    .replaceAll('{{PAGE_KIND}}',kind).replaceAll('{{SECTION}}',section)
    .replaceAll('{{DOCUMENT_ID}}',doc?.id??'').replaceAll('{{DOC_COUNT}}',String(docs.length))
    .replaceAll('{{INITIAL_COMMANDS}}',()=>escape(JSON.stringify(initial.commands)))
    .replaceAll('{{INITIAL_CWD}}',escape(initial.cwd))
    .replaceAll('{{HOME_HREF}}',escape(base+routeForHome(language)))
    .replaceAll('{{SHELL_HOST}}',escape(profile.username))
    .replaceAll('{{PUBLIC_NAME}}',escape(profile.publicName))
    .replaceAll('{{SCRIPT_PATH}}',escape(base+(assets?.scriptPath??'app.js')))
    .replace('<!-- SEO_METADATA -->',()=>metadata(page,siteUrl,index))
    .replace('<!-- EARLY_PREFERENCES -->',early)
    .replace('<!-- INLINE_STYLES -->',()=>'<style>'+(assets?.css??read('./style.css'))+'</style>')
    .replace('<!-- HOME_TRANSCRIPT -->',()=>initial.html)
    .replace('<!-- THEME_LABEL -->',theme)
    .replace('<!-- LOCALE_SWITCH -->',()=>localeSwitch(page,base))
    .replace('<!-- NOSCRIPT_COPY -->',language==='en'?'The page is readable without JavaScript. Enable JavaScript to interact with the terminal.':'无需 JavaScript 即可阅读页面。启用 JavaScript 后可与终端交互。');
  return localizeUI(html,language);
}
export function renderIndex(options={}) {return renderPage({...options,kind:'home'});}
export function renderRobots(siteUrl='') {
  siteUrl=normalizeSiteUrl(siteUrl);
  if(!siteUrl) return 'User-agent: *\nDisallow: /\n';
  return 'User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nSitemap: '+publicUrl(siteUrl,'sitemap.xml')+'\n';
}
export function renderSitemap(siteUrl,docs=[]) {
  siteUrl=normalizeSiteUrl(siteUrl);
  if(!siteUrl) throw new Error('A production SITE_URL is required for sitemap.xml');
  const pages=[];
  for(const lang of ['zh','en']) pages.push({kind:'home',language:lang});
  for(const section of sections) if(docs.some(doc=>doc.section===section)) for(const lang of ['zh','en']) pages.push({kind:'directory',section,language:lang});
  for(const doc of docs) pages.push({kind:'article',language:doc.language,section:doc.section,doc});
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+
    pages.map(page=>{
      const links=page.kind==='article'?[]:['zh','en','x-default'].map(lang=>'    <xhtml:link rel="alternate" hreflang="'+(lang==='x-default'?lang:siteCopy[lang].lang)+'" href="'+escape(publicUrl(siteUrl,routeForLanguage(page,lang==='en'?'en':'zh')))+'"/>');
      return '  <url>\n    <loc>'+escape(publicUrl(siteUrl,pageRoute(page)))+'</loc>'+ (links.length?'\n'+links.join('\n'):'')+'\n  </url>';
    }).join('\n')+'\n</urlset>\n';
}

function safeOutput(output) {
  // Clean only build-owned directories. Never erase the source or arbitrary,
  // nonempty folders supplied by a caller.
  if(output===resolve(root)) throw new Error('Build output must be separate from source');
  if(existsSync(output)) {
    const generated=existsSync(join(output,'.build-output'));
    if(!generated&&readdirSync(output).length) throw new Error('Refusing to overwrite non-build directory: '+output);
    if(generated) rmSync(output,{recursive:true,force:true});
  }
  mkdirSync(output,{recursive:true});
  write(join(output,'.build-output'),'Generated by build.mjs\n');
}
function physicalRoute(route) {return route.split('/').filter(Boolean).map(decodeURIComponent).join('/');}
export async function build({siteUrl='',outputDir,contentRoot=root}={}) {
  siteUrl=normalizeSiteUrl(siteUrl);
  const output=resolve(outputDir??resolve(root,siteUrl?'dist':'.preview'));
  const docs=loadDocuments(contentRoot), index=documentIndex(docs);
  safeOutput(output);
  const assets=await prepareOptimizedAssets(root,output);
  copyFileSync(resolve(root,'favicon.svg'),resolve(output,'favicon.svg'));
  const pages=[];
  for(const language of ['zh','en']) {
    pages.push({language,kind:'home'});
    for(const section of sections) pages.push({language,kind:'directory',section});
  }
  for(const doc of docs) pages.push({kind:'article',language:doc.language,section:doc.section,doc});
  const sizes={};
  for(const page of pages) {
    const route=pageRoute(page);
    const html=await minifyPage(renderPage({...page,siteUrl,docs,assets}));
    write(join(output,physicalRoute(route),'index.html'),html);
    sizes[route||'/']=sizeStats(html);
  }
  if(docs.length) write(join(output,'data/index.json'),JSON.stringify(index));
  for(const doc of docs) {
    write(join(output,'data/articles',doc.id+'.json'),JSON.stringify({markdown:doc.markdown}));
    for(const asset of doc.assets??[]) {
      const dest=join(output,asset.outputPath); mkdirSync(dirname(dest),{recursive:true});copyFileSync(asset.sourcePath,dest);
    }
  }
  write(join(output,'robots.txt'),renderRobots(siteUrl));
  if(siteUrl) write(join(output,'sitemap.xml'),renderSitemap(siteUrl,docs));
  write(join(output,'.nojekyll'),'');
  const report={html:sizes,...assets.stats,documents:docs.length};
  console.log('Minified first screen (bytes):',JSON.stringify({html:sizes['/'],javascript:report.javascript,css:report.css,documents:report.documents}));
  return output;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const siteUrl=normalizeSiteUrl(process.env.SITE_URL);
  const output=await build({siteUrl});
  console.log(siteUrl?'Production website:':'Local noindex preview:',output);
}
