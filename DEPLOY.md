# NiceAgent 部署指南

全球 AI Agent 产品导航站（纯静态 SSG，无后端）。本文档覆盖本地开发、Cloudflare Pages 部署、双域名策略与 AI-SEO 校验。

---

## 一、环境要求

- Node.js ≥ 18（构建脚本使用 ESM + 顶层 `await`，Cloudflare Pages 构建环境选 Node 18 即可）
- npm（或 pnpm / yarn）
- 一个 GitHub 仓库（用于 Cloudflare Pages 连接）
- Cloudflare 账号 + 两个域名：
  - 主域名 `niceagent.cloud`（所有 SEO 信号归集于此）
  - 辅助域名 `agent.qiyuan.icu`（301 重定向到主域名，路径保留）

---

## 二、本地开发

```bash
npm install          # 安装依赖（react / gsap / @lobehub/icons / esbuild）
npm run dev          # 开发：先 build 一次，再起静态服务器并监听 src/data 变化自动重建，端口 5173
npm run build        # 生产构建：esbuild 打包 + 预渲染 66 个静态页 + 拷贝 public/data，输出到 dist/
npm run preview      # 预览 dist/ 产物，端口 4173（支持 SPA 回退与正确 MIME）
```

构建产物结构（`dist/`）：

```
dist/
├─ index.html                 # 首页（59 张卡片已服务端渲染，含 JSON-LD）
├─ category/<id>/index.html   # 6 个分类页
├─ tool/<id>/index.html       # 59 个工具详情页（SoftwareApplication JSON-LD）
├─ assets/app.js              # 客户端 hydration + GSAP 动画
├─ assets/app.css             # 设计系统样式
├─ data/links.json            # 工具数据集（前端默认数据源）
├─ robots.txt  _headers  _redirects  favicon.svg
└─ sitemap.xml                # 66 条 URL，全部使用主域名
```

> `dist/` 与 `tmp/`、`node_modules/` 已在 `.gitignore` 中忽略，无需提交。

---

## 三、Cloudflare Pages 部署（主流程）

1. 在 GitHub 创建仓库（如 `niceagent`），把本仓库代码推上去：
   ```bash
   git init            # 若尚未初始化（本仓库已 init 并有首次提交）
   git add .
   git commit -m "init: NiceAgent static site"
   git remote add origin git@github.com:<you>/niceagent.git
   git push -u origin main
   ```
2. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
3. 选择上述 GitHub 仓库。
4. 构建设置：
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
   - **Node.js version**：`18`（或更高）
   - **Root directory**：留空（仓库根即项目根）
5. 点击 **Save and Deploy**。首次构建约 1–2 分钟。
6. 构建完成后，Cloudflare 会分配一个 `*.pages.dev` 预览地址，先验证页面与 JSON-LD 是否正常。

> 本项目**无密钥/环境变量**需求（纯静态）。未来启用 `/functions/api/*` 公开 API 时，密钥只放 Cloudflare 环境变量，**绝不**写入前端代码或提交仓库。

---

## 四、双域名与 301 重定向策略

目标：所有 SEO 权重、索引、AI 搜索引擎信号集中在主域名 `niceagent.cloud`；辅助域名 `agent.qiyuan.icu` 仅做 301 跳转。

`public/_redirects`（已随 `dist/` 部署到 Pages，自动生效）：

```
https://agent.qiyuan.icu/* https://niceagent.cloud/:splat 301
/* /index.html 200
```

- 第 1 行：辅助域名任意路径 301 跳主域名并**保留路径**（`/category/image` → `https://niceagent.cloud/category/image`）。
- 第 2 行：SPA / 静态回退，保证深链（如 `/tool/cursor`）可访问。

**Cloudflare 自定义域名配置**：
1. **Custom Domains** 中添加 `niceagent.cloud`，按提示在 DNS 处添加 CNAME 记录并完成证书签发。
2. 同样添加 `agent.qiyuan.icu`（或在其 DNS 处直接 CNAME 到 Pages 域名）。301 由 `_redirects` 统一处理，无需额外页面规则。
3. 两个域名均开启 **Always Use HTTPS** 与 **Automatic HTTPS Rewrites**。

> 确认：用 `curl -I https://agent.qiyuan.icu/category/image` 应返回 `301` 且 `Location: https://niceagent.cloud/category/image`。

---

## 五、AI-SEO 校验清单

部署后逐项确认（均已在构建产物中就绪）：

- [ ] `https://niceagent.cloud/robots.txt` 含 `Sitemap:` 及 GPTBot / CCBot / anthropic-ai / PerplexityBot / Google-Extended 的 `Crawl-delay: 1`。
- [ ] `https://niceagent.cloud/sitemap.xml` 含 66 条 `<loc>`，全部使用主域名（首页 + 6 分类 + 59 工具）。
- [ ] 首页 HTML `<head>` 内含 `application/ld+json` 的 `WebSite` 与 `FAQPage` 两类 JSON-LD。
- [ ] 工具详情页含 `SoftwareApplication` + `AggregateRating` + `Offer`，且 `url` 指向主域名。
- [ ] `_headers` 已下发 `X-Robots-Tag: index,follow`、安全响应头与静态资源缓存策略（Pages 自动读取 `_headers`）。
- [ ] 提交 sitemap：在 Google Search Console / Bing Webmaster 中提交 `https://niceagent.cloud/sitemap.xml`；如需对接 AI 搜索引擎（Perplexity / ChatGPT / Claude 等），确保其爬虫可被 robots.txt 放行且可抓取 JSON-LD。

> 注意：JSON-LD 标注 `index` 而非 `noindex`，确保 robots.txt 本身始终可被抓取；若未来需要限定索引范围，调整 `_headers` 与页面级 meta 即可。

---

## 六、数据源切换（未来接 API）

`src/dataSource.js` 暴露 `USE_API` 开关：

- `USE_API = false`（默认）：前端直接读取构建时注入的 `window.__NICEAGENT__.data` 与 `/data/links.json`，无需后端。
- `USE_API = true`：前端改为请求 `/api/tools`、`/api/categories`、`/api/tools/:id`（对应 `functions/api/*`）。

切换时**无需改动任何组件**，只需改 `USE_API` 并部署 Pages Functions。`functions/` 目录已放置读取 `data/links.json` 的示例 Function，且不含任何密钥。

---

## 七、常用命令速查

| 命令 | 作用 |
|------|------|
| `npm run dev` | 本地开发（自动重建 + 热静态服务，5173） |
| `npm run build` | 生产构建到 `dist/` |
| `npm run preview` | 本地预览 `dist/`（4173，最接近 Pages 行为） |
| `curl -I https://agent.qiyuan.icu/<path>` | 验证 301 重定向 |
| `curl -s https://niceagent.cloud/sitemap.xml \| grep -c '<loc>'` | 校验 sitemap URL 数（应为 66） |
