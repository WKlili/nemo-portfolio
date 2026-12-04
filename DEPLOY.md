# GitHub Pages 发布与日常更新

项目使用 GitHub Actions 自动构建静态网站，不需要服务器、数据库，也不需要手动上传生成的 HTML。`.github/workflows/pages.yml` 会在 `main` 每次提交后自动运行（也可在 Actions 页面手动触发）。

## 首次发布

1. 将本项目源码提交到你有权限管理的 GitHub 仓库，默认分支为 `main`；GitHub Free 需要公开仓库才能使用 Pages，付费方案还可支持私有仓库。上线网站本身是公开内容，请确认简历、文章、联系方式及其他待提交文件均可公开，切勿把密钥或私密笔记提交到仓库。
2. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 打开 **Actions → Build and deploy GitHub Pages → Run workflow**，选择 `main`。工作流安装锁定版本的构建依赖、生成本地预览、运行测试，再生成生产站点并发布 `dist/`。页面地址在部署完成后显示于 Pages 设置或 `github-pages` 部署环境中。
4. 工作流通过 `actions/configure-pages` 获取真实网站地址（包括仓库子路径或自定义域名），自动传给 `SITE_URL`。无需在仓库里写死域名。默认项目站点地址为 `https://<用户名>.github.io/<仓库名>/`；用户站点 `<用户名>.github.io` 则使用根路径。若配置新域名，需在 Pages 设置中完成域名和 HTTPS 验证，再运行构建。

参考：[GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)、[发布源设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 新增或修改文章

仓库根目录的 `posts/` 用于技术文章，`misc/` 用于随笔和实验笔记；两者初始为空，不伪造文章。将 Markdown 文件放入相应目录，推荐使用稳定且不含空格的文件名（例如 `posts/my-note.md`），提交到 `main` 即可触发重新部署。嵌套目录也可使用。删除文件同样会触发重建。

每篇文章可以直接从 Markdown 一级标题开始，也可以使用可选的 YAML frontmatter，例如：

```markdown
---
title: 文章标题
date: "2026-12-01"
lang: zh
description: 简短描述
---

# 文章标题

在这里写正文。
```

英文文章可声明 `lang: en`。应避免随意改动已发布的文件路径，以维持稳定文章 URL。实际站点由这些 Markdown 的内容自动生成，不必手动修改页面列表或生成的网页。

## 本地预览与测试

```bash
npm ci
npm start
# 访问 http://127.0.0.1:8765/
# 在另一个终端运行：
npm test
```

预览使用 `.preview/`，保留 `noindex`；生产构建使用实际公开 HTTPS 地址并生成 `dist/`：

```bash
SITE_URL="https://<用户名>.github.io/<仓库名>/" npm run build
```

上面的生产地址只是格式示意；实际发布时使用 Pages 返回的地址，例如自定义域名或对应 GitHub Pages 地址。CI 会自动设置它。`node_modules/`、`.preview/` 和 `dist/` 均不提交；GitHub Actions 每次从源码干净构建生产文件。

## 关于压缩与 SEO

构建阶段会最小化 HTML、CSS 和客户端脚本，只部署必要的静态资源。GitHub Pages 的传输层 gzip/Brotli 和响应头由托管服务决定，仓库不能自定义 `Content-Encoding` 或依赖上传 `.gz` / `.br` 副本自动实现内容协商；请在首次上线后通过实际响应头验证传输压缩情况。构建得到的 gzip/Brotli 大小是资源压缩潜力指标，并不保证线上响应采用相同压缩方式。

生产站点会使用实际 `SITE_URL` 生成 canonical、sitemap 等 SEO 信息。项目站点下的 `sitemap.xml` 可直接提交给搜索引擎，但 robots.txt 按域名根路径生效；若网站部署在仓库子路径，需核查域名根级的 robots.txt。索引和收录并不等同于排名保障。
