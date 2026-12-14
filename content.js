// Public-facing bilingual résumé synchronized from the 2026 refined profile.
// Intentionally excludes personal sensitive details (phone number, legal full name, confidential chains/repos).
import { HOME, PUBLIC_NAME, SHELL_HOST } from './identity.js';

export const profile = Object.freeze({
  name: PUBLIC_NAME,
  englishName: PUBLIC_NAME,
  publicName: PUBLIC_NAME,
  username: SHELL_HOST,
  title: '高级软件工程师 / AI Agent 与全栈开发',
  location: '南京',
  github: 'https://github.com/WKlili',
  x: 'https://x.com/MoganAcid',
  email: 'nemohuangchen@gmail.com',
});

const about = `${PUBLIC_NAME}
高级软件工程师 · AI Agent 与全栈开发
南京，中国

兼具复杂 Web 工作台与高可靠后端经验，曾参与阿里巴巴商家工作台研发并负责 ChainIDE 插件核心架构；近年在独立研发团队中作为技术核心，研发运维实盘持续盈利的跨市场自动交易系统，并主导 AI 专利审阅工作台端到端落地；覆盖 LLM 应用、Agent Context 维护与离线评测（Eval）及团队 AI 研发实践。`;

const skills = `# 专业能力 / Core Stack

AI 应用开发
  多模型协议 (OpenAI/Claude·多模态) · LLM Workflow
  受控引用 · 防注入与预算 · 离线评测 (Eval)

Agent 工程
  Agent Context 维护 · 按任务风险路由 · 多 Agent 隔离
  Agent Skills · OpenSpec 规范 · 分层 AGENTS.md

前端 / 全栈
  TypeScript · React 19 · Vite · TanStack Query · Vue
  Hono · Zod/OpenAPI · 微前端/插件 · Playwright

后端 / 交付
  Node.js · PostgreSQL/Drizzle · Redis/BullMQ · Better Auth
  Python · Rust(AI辅助) · Docker · Vitest · CI/CD`;

const trading = `# 跨市场实时比价与自动套利交易系统（DEX / CEX）
2023—2026 | TypeScript · Node.js · Python · Rust · Multi-Agent · OpenSpec

• 高并发架构重构
  团队协作研发运维跨市场实时比价与自动套利系统，实盘长期稳定运行并持续盈利；针对早期单账户共享账本臃肿、易全局阻塞问题，主导推倒重构为冷热分离（低频校验与高频行情下单解耦）及多独立子账户分片并行状态机（冲突错开），结合多节点尾延迟动态评分限流与执行优先级抢占提升吞吐。

• 非原子容错与恢复
  针对多步外部交易无法原子回滚、易因超时重复下单难题，实现写前意图落盘与进程崩溃重启自动续接；遇超时/断连等 Unknown 状态绝不盲目重试，先经只读核验与账户余额变动对账再自动恢复；异常标的/分片细粒度隔离不拖垮全局，金额全程整数计算防误差。

• 多 Agent 协作与 Context 维护
  设计按任务风险分层的 Agent 路由与职责隔离（只读巡检/单轨开发/零历史只读评审），通过分层 AGENTS.md 就近注入、当前态文档限容与历史分卷按需加载维护长程 Agent Context 防膨胀漂移，配沙箱拦截与自动检查；依托 680+ 单测、0 告警、70+ 规范归档、48 次发布与备份自动回滚，驱动 AI 重构部分 Node.js 至 Rust 并控 Token 成本。`;

const patent = `# 研棱 · AI 专利交底书审阅工作台
2026 | React 19 · TS · TanStack Query · Hono · Zod/OpenAPI · PG/Drizzle · BullMQ · Docker · Playwright · Python

• 复杂工作台与全栈分层
  面向专利代理师协作，主导可拖拽三栏工作台（易读/原件 PDF 双视图、PDF 选区反查精确原文块与字符范围、多草稿、骨架屏及乐观锁保留本地输入）；后端以强契约、PostgreSQL 组合外键租户隔离、Better Auth (Argon2id 平滑升级) 与原生批注 Word 导出打通全栈。

• 多模型安全与受控溯源
  构建多模型适配层（OpenAI/Claude 与多模态图文），严控输入/Token/超时预算，文档按纯数据隔离防 Prompt 注入；用 Pandoc / LibreOffice / KaTeX 解析表格公式嵌图，实现“分块与上下文摘要接续（控长文 Context）→ 受控编号强校验（拒模糊匹配，区分定位与语义支持）→ 人工复核”，重跑按快照归并。

• 可靠队列、离线 Eval 与交付
  以 PostgreSQL 为状态唯一事实源，配 Outbox 补投递、BullMQ 租约续期/取消传播、UUID 幂等及未知付费调用绝不自动重试；缺标注时搭建冷启动离线评测（Eval）：用 Python 反推公开专利对照集（同族去重防泄露、留出盲测）与按家族隔离合成异常/注入集，以离线基线、多维打分（失败/超时/截断全入分母）及双人匿名复核持续评估；配 Vitest / 真库集成 / Playwright E2E 与 Docker CI/CD。`;

const whiteMatrix = `# 南京纯白矩阵科技有限公司
2020.11 — 2023.03
高级前端开发工程师 · ChainIDE（云端 IDE 与插件运行时）

• 插件运行时架构
  主导浏览器 IDE 插件运行时设计与核心开发，基于 Micro Frontend 实现插件动态加载、模块隔离与跨模块 RPC 通信；兼容 VS Code Interface，支撑多类开发能力按插件形态独立扩展与复用。

• 前端工程化与质量保障
  主导 Webpack 构建优化、CI/CD 自动发布流程与统一工程模板建设，参与 SDK / Solidity 自动化测试，提升日常迭代与发布稳定性。

• 代码规范与团队培养
  负责核心模块 Code Review 与团队工程师培养，推动插件开发规范与工程实践落地。`;

const alibaba = `# 阿里巴巴集团
2019.10 — 2020.10
高级前端开发工程师 · 商家工作台

• 多渠道工作台与强类型契约
  参与在线、热线与离线业务商家工作台研发，落地 GraphQL / Apollo / TypeScript 强类型接口契约，提升多渠道业务并行迭代时的联调与类型维护效率。

• 微前端本地独立联调
  针对微前端业务模块强依赖宿主上下文、本地调试受阻的问题，设计 REST API → Mock GraphQL Schema 本地联调方案，实现业务模块脱离宿主独立开发与调试。`;

const deepexi = `# 北京滴普科技有限公司
2018.09 — 2019.09
前端开发工程师 · AI 模型训练平台

• Canvas 图形标注与工程化
  基于 Vue 与 Fabric.js / Canvas 开发 AI 模型训练平台的数据标注图形交互组件及训练管理、权限模块；推进 GitLab CI 流水线与内部脚手架落地。`;

const weichi = `# 上海蔚驰信息科技有限公司
2016.07 — 2018.07
前端开发工程师 · Web / 数据可视化

• 全栈业务研发
  参与品牌微信 Web 应用与数据可视化项目研发，使用 Node.js / PHP 独立实现部分后端接口与业务服务。`;

const education = `# 教育与其他 / Background

南京邮电大学通达学院
光电信息科学与工程 · 本科
2013 — 2017

• 英文技术文档阅读及书面沟通流畅。`;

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
  '# 自主研发项目\n2023.04 — 至今 | 核心架构与全栈研发 · 独立研发团队',
  trading,
  patent,
  whiteMatrix,
  alibaba,
  deepexi,
  weichi,
  education,
  contact,
].join('\n\n');

// English translations follow the same read-only filesystem and sanitized résumé facts.
const aboutEn = `${PUBLIC_NAME}
Senior Software Engineer · AI Agent & Full-Stack Engineering
Nanjing, China

Combining complex web workbench experience with high-reliability backend engineering. Contributed to Alibaba's Merchant Workbench and led core plugin runtime architecture for ChainIDE. In recent years, served as a core technical lead in an independent engineering team, building and operating a live profitable cross-market automated trading system and leading end-to-end delivery of an AI patent review workbench—spanning LLM applications, Agent Context maintenance, offline evaluation (Eval), and team-level AI engineering practices.`;

const skillsEn = `# Core Stack

Applied AI & Evaluation
  Multi-LLM Protocols (OpenAI / Claude · Multimodal) · LLM Workflow
  Controlled Citation Grounding · Prompt-Injection & Budget Guardrails · Offline Eval

Agent Engineering
  Agent Context Maintenance · Risk-Tiered Task Routing · Multi-Agent Isolation
  Agent Skills · OpenSpec SDD · Layered AGENTS.md

Frontend & Full-Stack
  TypeScript · React 19 · Vite · TanStack Query · Vue
  Hono · Zod / OpenAPI · Micro Frontends & Plugin Runtime · Playwright E2E

Backend & Delivery
  Node.js · PostgreSQL / Drizzle · Redis / BullMQ · Better Auth
  Python · Rust (AI-Assisted Refactoring) · Docker · Vitest · CI/CD`;

const tradingEn = `# Cross-Market Real-Time Pricing & Automated Arbitrage System (DEX / CEX)
2023–2026 | TypeScript · Node.js · Python · Rust · Multi-Agent · OpenSpec

• High-concurrency architecture refactoring
  Built and operated a cross-market real-time pricing and automated arbitrage system in team collaboration, running reliably in production with sustained revenue. Replaced an early bloated, globally blocking single-account shared ledger with cold/hot path separation (decoupling slow target vetting from high-frequency quoting/execution) and multi-subaccount sharded state machines (disjoint parallel execution), combined with multi-node tail-latency dynamic throttling and execution-priority preemption.

• Non-atomic fault tolerance and recovery
  Solved non-atomic multi-step external execution risks via write-ahead intent persistence and automatic restart recovery. Never blindly retries Unknown timeout/disconnect outcomes—reconciles via read-only state verification and actual balance deltas before recovery. Enforces per-target and per-shard fault isolation plus exact integer arithmetic.

• Multi-Agent collaboration and Context maintenance
  Designed risk-tiered task routing and multi-agent role isolation (read-only patrol, single-track implementation, zero-history read-only review). Maintained long-horizon Agent Context against bloat and drift via layered AGENTS.md injection, bounded current-state docs with on-demand phased history archives, sandbox command interception, and automated static checks. Backed by 680+ unit tests, zero lint warnings, 70+ archived OpenSpec changes, 48 production releases, and backup-first auto-rollback to guide AI-assisted migration of selected Node.js services to Rust while controlling token cost.`;

const patentEn = `# Yanleng · AI Patent Disclosure Review Workbench
2026 | React 19 · TS · TanStack Query · Hono · Zod/OpenAPI · PG/Drizzle · BullMQ · Docker · Playwright · Python

• Complex workbench and full-stack architecture
  Built for patent attorney collaboration: led a resizable three-pane workbench (Easy-Read / Original PDF dual views, reverse-mapping PDF text-layer selections to exact structured blocks and character ranges, movable issue drafts, independent skeletons, and optimistic-locking conflict preservation). Powered by typed API contracts, PostgreSQL composite-foreign-key multi-tenant isolation, Better Auth (Argon2id migration), and native-comment Word export.

• Multi-model security and controlled grounding
  Built a unified multi-provider adapter (OpenAI/Claude protocols + multimodal figures) with strict input, token, and timeout budgets, isolating uploaded documents as untrusted data against prompt injection. Parsed tables, formulas, and embedded figures via Pandoc / LibreOffice / KaTeX, implementing boundary chunking with context summaries (long-doc Context control), strict ID-based citation verification (rejecting fuzzy repair and separating location pass from semantic support), human item-by-item review, and snapshot-based rerun merging.

• Reliable async execution, offline Eval, and delivery
  Used PostgreSQL as the single source of truth for job state with Outbox redelivery, BullMQ lease renewal and cancellation propagation, client UUID idempotency, and zero auto-retry on unknown-outcome paid model calls. Solved scarce labeled data via cold-start offline evaluation (Eval): a Python pipeline reverse-engineering public patent triples (family deduplication against leakage + holdout blind split) paired with family-isolated synthetic edge/injection cases, offline rule baselines, multi-dimensional scoring (counting failures/timeouts/truncations in the denominator), and double-blind human review. Verified with Vitest, real-DB integration tests, Playwright E2E, and Docker CI/CD.`;

const whiteMatrixEn = `# Nanjing White Matrix Technology Co., Ltd.
Nov 2020 — Mar 2023
Senior Frontend Engineer · ChainIDE (Cloud IDE & Plugin Runtime)

• Plugin runtime architecture
  Led design and core development of a browser IDE plugin runtime using Micro Frontends for dynamic plugin loading, module isolation, and cross-module RPC communication with VS Code Interface compatibility, enabling independent extension and reuse of developer tooling.

• Frontend engineering and quality
  Led Webpack build optimization, automated CI/CD release pipelines, and unified engineering templates; contributed to SDK / Solidity automated testing to improve iteration and release stability.

• Code standards and mentoring
  Owned core module Code Review and engineer mentoring, advancing plugin development conventions and engineering practices across the team.`;

const alibabaEn = `# Alibaba Group
Oct 2019 — Oct 2020
Senior Frontend Engineer · Merchant Workbench

• Multi-channel workbench and typed contracts
  Contributed to merchant workbench development across online, hotline, and offline channels, adopting GraphQL / Apollo / TypeScript typed API contracts to improve parallel iteration and type maintenance.

• Decoupled micro-frontend local integration
  Solved micro-frontend modules' tight coupling to host runtime context by designing a local REST API → Mock GraphQL Schema integration workflow, enabling independent local development and debugging.`;

const deepexiEn = `# Beijing Deepexi Technology Co., Ltd.
Sep 2018 — Sep 2019
Frontend Engineer · AI Model Training Platform

• Canvas annotation and engineering tooling
  Built graphical data annotation components, training management, and permission modules for an AI model training platform using Vue and Fabric.js / Canvas; advanced GitLab CI pipelines and internal CLI scaffolding.`;

const weichiEn = `# Shanghai Weichi Information Technology Co., Ltd.
Jul 2016 — Jul 2018
Frontend Engineer · Web / Data Visualization

• Full-stack product delivery
  Contributed to branded WeChat web applications and data visualization projects, independently implementing selected backend APIs and services with Node.js and PHP.`;

const educationEn = `# Education and Background

Tongda College, Nanjing University of Posts and Telecommunications
Bachelor's Degree in Optoelectronic Information Science and Engineering
2013 — 2017

• Fluent in reading English technical documentation and written communication.`;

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
  '# Independent Projects\nApr 2023 — Present | Core Architecture & Full-Stack Engineering · Independent Team',
  tradingEn,
  patentEn,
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
