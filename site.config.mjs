// Shared, browser-safe metadata. Keep it in sync with the source résumé.
import { profile } from './content.js';

export const siteCopy = Object.freeze({
  zh: Object.freeze({
    lang: 'zh-CN',
    ogLocale: 'zh_CN',
    title: profile.publicName + ' | 高级软件工程师 · AI Agent 与全栈开发',
    description: profile.publicName + '，南京高级软件工程师。曾参与阿里巴巴商家工作台与 ChainIDE 插件核心架构研发，专注 AI Agent 工程、Context 维护与离线评测、复杂 Web 工作台及高可靠全栈系统。',
    personName: profile.publicName,
    jobTitle: '高级软件工程师 · AI Agent 与全栈开发',
    locality: '南京',
    country: '中国',
    almaMater: '南京邮电大学通达学院',
  }),
  en: Object.freeze({
    lang: 'en',
    ogLocale: 'en_US',
    title: profile.publicName + ' | Senior Software Engineer · AI Agent · Full-Stack',
    description: profile.publicName + ', senior software engineer in Nanjing, China. Experience in Alibaba Merchant Workbench, ChainIDE plugin runtime, AI Agent engineering, Context & Eval, and high-reliability full-stack systems.',
    personName: profile.publicName,
    jobTitle: 'Senior Software Engineer · AI Agent & Full-Stack Engineering',
    locality: 'Nanjing',
    country: 'China',
    almaMater: 'Tongda College, Nanjing University of Posts and Telecommunications',
  }),
});

const skills = Object.freeze([
  'TypeScript', 'React', 'Vue', 'Node.js', 'Hono', 'PostgreSQL', 'Drizzle',
  'Redis', 'BullMQ', 'Zod', 'OpenAPI', 'Python', 'Rust', 'Docker',
  'Vitest', 'Playwright', 'CI/CD', 'Micro Frontend', 'Plugin Runtime',
  'GraphQL', 'Apollo', 'LLM Workflow', 'Agent Context Maintenance',
  'Offline Evaluation (Eval)', 'Multi-Agent Systems', 'OpenSpec',
  'Document Anchoring', 'Human-in-the-loop',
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
