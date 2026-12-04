// Content extracted from the supplied 2026 senior software engineer resume (PDF, 2026-12-03).
// Intentionally exclude the personal telephone number from this public-facing profile.
import { HOME, PUBLIC_NAME, SHELL_HOST } from './identity.js';

export const profile = Object.freeze({
  name: PUBLIC_NAME,
  englishName: PUBLIC_NAME,
  publicName: PUBLIC_NAME,
  username: SHELL_HOST,
  title: '高级软件工程师 / 高级前端 · AI 应用全栈',
  location: '南京',
  github: 'https://github.com/WKlili',
  x: 'https://x.com/MoganAcid',
  email: 'nemohuangchen@gmail.com',
});

const about = `${PUBLIC_NAME}
高级软件工程师 · 高级前端 · AI 应用全栈
南京，中国

从开发者工具、微前端和插件系统，到大型业务系统与 AI 应用全栈研发。
曾参与 ChainIDE 核心架构研发，并负责阿里巴巴商家工作台的业务开发。近年与前同事组建三人研发团队，探索自动化交易与 AI 应用落地，将 AI-native 开发模式融入团队协作，持续实践工程质量、系统可靠性与快速迭代。`;

const skills = `# 专业能力 / Core Stack

前端 / 架构
  TypeScript · React · Vue
  Plugin Runtime · Micro Frontend
  GraphQL / Apollo · RPC

后端 / 系统
  Node.js · Rust · PostgreSQL
  REST API · On-chain RPC · CI/CD

AI / 工程
  LLM Workflow · Structured Outputs
  Document Anchoring · Human-in-the-loop
  Codex · AI-native SDLC`;

const patent = `# 研棱 · AI 专利交底书审阅工作台
2026 | React · TypeScript · Node.js · LLM Workflow

• AI 业务工作流
  整合模型理解、问题清单、原文证据关联与人工复核，以 Human-in-the-loop 方式让 AI 结果进入真实审阅业务，而不是停留在聊天界面。

• 文档智能工程
  参与 DOC / DOCX 结构化解析、复杂内容展示与 Document Anchoring；围绕 Structured Outputs、原文定位和审阅问题的一致性建立可复核的交互机制。

• 协作与交付
  建设团队 / 项目级权限校验、认证体系迁移及带原生批注的 Word 导出，兼顾业务完整性与真实文档交付。

• AI-native SDLC
  在小团队中将 Codex、Linear、Code Review、自动化测试与预览验收衔接起来，并探索开发、测试任务并行时的质量边界。`;

const trading = `# 多链 DEX / CEX 自动化交易系统
2023—2026 | TypeScript · Node.js · Rust · Web3

• Execution Pipeline
  与两名前同事共同研发并长期维护自动化交易服务，覆盖多链 On-chain RPC、交易所 API 集成与执行链路。

• 系统架构演进
  根据业务需求将处理流程从串行推进到并行执行及多策略切换，持续调整 Strategy Orchestration、运行可靠性和服务维护方式。

• 跨语言研发
  以 AI-assisted Refactoring 辅助协议研究与代码重构，将部分 Node.js 服务渐进迁移至 Rust；系统在真实业务中持续运行并产生收入。`;

const whiteMatrix = `# 南京纯白矩阵科技有限公司
2020.11 — 2023.03
高级前端开发工程师 · ChainIDE

• 插件架构
  负责浏览器 IDE 的插件运行时设计与核心开发，基于 Micro Frontend 支持插件动态加载、模块隔离及跨模块 RPC 通信，并兼容 VS Code Interface。

• Developer Experience
  主导 Webpack 构建优化、CI/CD 自动发布及工程模板建设，并参与 SDK / Solidity 测试、Code Review 与工程师培养。`;

const alibaba = `# 阿里巴巴集团
2019.10 — 2020.10
高级前端开发工程师 · 商家工作台

• 商家业务与接口架构
  参与在线、热线与离线业务的商家工作台研发；基于 GraphQL / Apollo / TypeScript 改善接口联调与类型维护。

• 微前端开发体验
  设计 REST API → Mock GraphQL Schema 的本地联调方案，降低业务模块对宿主上下文的依赖，支持独立开发调试。`;

const deepexi = `# 北京滴普科技有限公司
2018.09 — 2019.09
前端开发工程师 · AI 模型训练平台

• 数据交互与工程化
  基于 Vue、Fabric.js / Canvas 参与模型训练管理、权限与数据标注组件，推进 GitLab CI 与内部脚手架建设。`;

const weichi = `# 上海蔚驰信息科技有限公司
2016.07 — 2018.07
前端开发工程师 · Web / 数据可视化

• 业务研发
  参与品牌微信 Web 应用、数据可视化项目，使用 Node.js / PHP 实现部分后端接口与服务。`;

const education = `# 教育与其他 / Background

南京邮电大学通达学院
光电信息科学与工程 · 本科
2013 — 2017

• 英文技术文档阅读及书面沟通良好。
• 曾独立探索内容运营，小红书账号粉丝 1,000+。`;

const contact = `# 联系方式 / Contact

Name     : ${profile.publicName}
Location : 南京
GitHub   : ${profile.github}
X        : ${profile.x}
Email    : ${profile.email}`;

const fullAbout = [
  about,
  skills,
  '## 工作经历 / Professional Experience',
  '# 自主项目\n2023.04 — 至今 | 全栈与系统研发',
  patent,
  trading,
  whiteMatrix,
  alibaba,
  deepexi,
  weichi,
  education,
  contact,
].join('\n\n');

// English translations follow the same read-only filesystem and résumé facts.
const aboutEn = `${PUBLIC_NAME}
Senior Software Engineer · Senior Frontend · Full-stack AI Applications
Nanjing, China

My work spans developer tools, micro frontends and plugin systems, as well as large-scale business systems and full-stack AI applications.
I contributed to the core architecture of ChainIDE and developed business features for Alibaba's merchant workbench. In recent years, I formed a three-person engineering team with former colleagues to explore automated trading and applied AI, integrating AI-native development into team collaboration while pursuing engineering quality, system reliability and rapid iteration.`;

const skillsEn = `# Core Stack

Frontend / Architecture
  TypeScript · React · Vue
  Plugin Runtime · Micro Frontend
  GraphQL / Apollo · RPC

Backend / Systems
  Node.js · Rust · PostgreSQL
  REST API · On-chain RPC · CI/CD

AI / Engineering
  LLM Workflow · Structured Outputs
  Document Anchoring · Human-in-the-loop
  Codex · AI-native SDLC`;

const patentEn = `# Yanleng · AI Patent Disclosure Review Workbench
2026 | React · TypeScript · Node.js · LLM Workflow

• AI-powered business workflow
  Integrated model understanding, issue lists, links to source evidence and human review, bringing human-in-the-loop AI outputs into the actual review process rather than keeping them in a chat interface.

• Document intelligence engineering
  Contributed to structured DOC / DOCX parsing, complex document rendering and Document Anchoring. Developed reviewable interactions around Structured Outputs, source locations and the consistency of review findings.

• Collaboration and delivery
  Developed team- and project-level permission checks, supported authentication system migration and implemented Word export with native comments, addressing business requirements and real document delivery.

• AI-native SDLC
  Connected Codex, Linear, Code Review, automated testing and preview-based acceptance within a small team. Explored the quality boundaries of running development and testing tasks in parallel.`;

const tradingEn = `# Multi-chain DEX / CEX Automated Trading System
2023–2026 | TypeScript · Node.js · Rust · Web3

• Execution Pipeline
  Co-developed and maintained automated trading services with two former colleagues, covering multi-chain On-chain RPC, exchange API integration and execution pipelines.

• System architecture evolution
  Evolved the processing flow from sequential to parallel execution and multi-strategy switching as business requirements changed, continuously refining Strategy Orchestration, operational reliability and service maintenance.

• Cross-language development
  Used AI-assisted Refactoring to support protocol research and code refactoring, gradually migrating selected Node.js services to Rust. The system has remained operational in real business use and generated revenue.`;

const whiteMatrixEn = `# Nanjing White Matrix Technology Co., Ltd.
Nov 2020 — Mar 2023
Senior Frontend Engineer · ChainIDE

• Plugin architecture
  Responsible for designing and developing the core plugin runtime of a browser-based IDE. Used Micro Frontend architecture to support dynamic plugin loading, module isolation and cross-module RPC communication, with VS Code Interface compatibility.

• Developer Experience
  Led Webpack build optimization, automated CI/CD releases and engineering template development. Also contributed to SDK / Solidity testing, Code Review and engineer mentoring.`;

const alibabaEn = `# Alibaba Group
Oct 2019 — Oct 2020
Senior Frontend Engineer · Merchant Workbench

• Merchant business and API architecture
  Contributed to merchant workbench development for online, hotline and offline business operations. Used GraphQL / Apollo / TypeScript to improve API integration and type maintenance.

• Micro frontend developer experience
  Designed a local REST API → Mock GraphQL Schema integration solution, reducing business modules' reliance on their host application context and supporting independent development and debugging.`;

const deepexiEn = `# Beijing Deepexi Technology Co., Ltd.
Sep 2018 — Sep 2019
Frontend Engineer · AI Model Training Platform

• Data interaction and engineering
  Used Vue and Fabric.js / Canvas to contribute to model training management, permissions and data annotation components. Advanced GitLab CI and internal project scaffolding.`;

const weichiEn = `# Shanghai Weichi Information Technology Co., Ltd.
Jul 2016 — Jul 2018
Frontend Engineer · Web / Data Visualization

• Product development
  Contributed to branded WeChat web applications and data visualization projects, using Node.js / PHP to implement selected backend APIs and services.`;

const educationEn = `# Education and Background

Tongda College, Nanjing University of Posts and Telecommunications
Bachelor's Degree in Optoelectronic Information Science and Engineering
2013 — 2017

• Good proficiency in reading technical documentation in English and communicating in writing.
• Independently explored content operations, building a Xiaohongshu (RED) account with 1,000+ followers.`;

const contactEn = `# Contact

Name     : ${profile.publicName}
Location : Nanjing, China
GitHub   : ${profile.github}
X        : ${profile.x}
Email    : ${profile.email}`;

const fullAboutEn = [
  aboutEn,
  skillsEn,
  '## Professional Experience',
  '# Independent Projects\nApr 2023 — Present | Full-stack and Systems Engineering',
  patentEn,
  tradingEn,
  whiteMatrixEn,
  alibabaEn,
  deepexiEn,
  weichiEn,
  educationEn,
  contactEn,
].join('\n\n');

// The home directory deliberately stays minimal: one full profile and two
// empty, described directories reserved for future writing and experiments.
const dir = (description, order) => description ? { type: 'dir', description, order } : { type: 'dir' };
const file = (content, order) => ({ type: 'file', content, order });

function makeTree(aboutContent, postsDescription, miscDescription) {
  return {
    '/': dir(),
    '/home': dir(),
    [HOME]: dir(),
    [HOME + '/about.txt']: file(aboutContent, 0),
    [HOME + '/posts']: dir(postsDescription, 1),
    [HOME + '/misc']: dir(miscDescription, 2),
  };
}

export const tree = makeTree(
  fullAbout,
  '这里将记录技术思考与实践，暂时还没有文章。',
  '这里收集随手记录、兴趣与实验，暂时还没有内容。',
);

export const englishTree = makeTree(
  fullAboutEn,
  'Technical thoughts and practice will live here. No posts yet.',
  'A place for notes, interests and experiments. Nothing here yet.',
);
