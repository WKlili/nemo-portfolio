// Shared, browser-safe metadata. Keep it in sync with the source résumé.
import { profile } from './content.js';

export const siteCopy = Object.freeze({
  zh: Object.freeze({
    lang: 'zh-CN',
    ogLocale: 'zh_CN',
    title: profile.publicName + ' | 高级软件工程师 · AI 应用全栈',
    description: profile.publicName + '，南京高级软件工程师。曾参与 ChainIDE 开发者工具核心架构与阿里巴巴商家工作台研发，专注微前端、插件系统、AI 应用与全栈工程。',
    personName: profile.publicName,
    jobTitle: '高级软件工程师 · 高级前端 · AI 应用全栈',
    locality: '南京',
    country: '中国',
    almaMater: '南京邮电大学通达学院',
  }),
  en: Object.freeze({
    lang: 'en',
    ogLocale: 'en_US',
    title: profile.publicName + ' | Senior Software Engineer · Full-stack AI Applications',
    description: profile.publicName + ', senior software engineer in Nanjing, China. Experience in ChainIDE, Alibaba Merchant Workbench, micro frontends, plugin systems and full-stack AI.',
    personName: profile.publicName,
    jobTitle: 'Senior Software Engineer · Senior Frontend · Full-stack AI Applications',
    locality: 'Nanjing',
    country: 'China',
    almaMater: 'Tongda College, Nanjing University of Posts and Telecommunications',
  }),
});

const skills = Object.freeze([
  'TypeScript', 'React', 'Vue', 'Plugin Runtime', 'Micro Frontend',
  'GraphQL', 'Apollo', 'RPC', 'Node.js', 'Rust', 'PostgreSQL', 'REST API',
  'On-chain RPC', 'CI/CD', 'LLM Workflow', 'Structured Outputs',
  'Document Anchoring', 'Human-in-the-loop', 'Codex', 'AI-native SDLC',
]);

// siteUrl is the normalized deployment base with a trailing slash; preview has
// no public URL and deliberately emits no fabricated absolute links.
export function pageUrl(language = 'zh', siteUrl = '') {
  return siteUrl ? new URL(language === 'en' ? 'en/' : './', siteUrl).href : '';
}

export function makeStructuredData(language = 'zh', siteUrl = '') {
  const copy = siteCopy[language];
  if (!copy) throw new Error('Unsupported language: ' + language);
  const url = pageUrl(language, siteUrl);
  const person = {
    '@type': 'Person',
    ...(siteUrl ? { '@id': pageUrl('zh', siteUrl) + '#person', url: pageUrl('zh', siteUrl) } : {}),
    name: copy.personName,
    alternateName: [profile.publicName, profile.username],
    jobTitle: copy.jobTitle,
    description: copy.description,
    sameAs: [profile.github, profile.x],
    knowsAbout: [...skills],
    homeLocation: { '@type': 'Place', name: copy.locality + ', ' + copy.country },
    alumniOf: { '@type': 'EducationalOrganization', name: copy.almaMater },
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    ...(url ? { '@id': url + '#profile', url } : {}),
    name: copy.title,
    description: copy.description,
    inLanguage: copy.lang,
    mainEntity: person,
  };
}
