# NiceAgent 部署指南

全球 AI Agent 产品导航站（纯静态 SSG，无后端）。本文档覆盖本地开发、Cloudflare 部署、双域名策略与 AI-SEO 校验。

> **部署形态说明**：本项目通过 `wrangler deploy`（Cloudflare **Workers + Static Assets**）部署——这是 Cloudflare 当前托管静态站点的标准方式。`wrangler.jsonc` 已在仓库根目录，`build` 产出 `dist/` 后由 `wrangler deploy` 上传为静态资源 Worker。下文统称“Cloudflare 部署”。

---

## 一、环境要求

- Node.js ≥ 18（构建脚本使用 ESM + 顶层 `await`）
- npm
- 一个 GitHub 仓库（已推送到 `https://github.com/violet27chen/niceagent`，分支 `main`）
- Cloudflare 账号 + 两个域名（均需在 Cloudflare 的 DNS 中托管）：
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
├─ robots.txt  _headers  _redirects  icon.svg  icon.png  manifest.json
└─ sitemap.xml                # 66 条 URL，全部使用主域名
```

> `dist/` 与 `tmp/`、`node_modules/` 已在 `.gitignore` 中忽略，无需提交。

---

## 三、Cloudflare 部署（Workers + Static Assets）

本项目以 **Cloudflare Worker + 静态资源（Static Assets）** 部署——这是 Cloudflare 当前托管静态站点的标准方式（即原 “Pages” 形态）。仓库根已包含 `wrangler.jsonc`，部署由 `wrangler deploy` 完成。

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**（或“导入仓库”）。
2. 选择 GitHub 仓库 `violet27chen/niceagent`，分支 `main`。
3. 构建设置：
   - **Build command**：`npm run build`（产出 `dist/`）
   - **Deploy command**：`npx wrangler deploy`（读取仓库内 `wrangler.jsonc`，把 `dist/` 部署为静态资源 Worker）
   - **Node.js version**：`18`
   - **Root directory**：留空（仓库根即项目根）
4. 保存并部署。Cloudflare 会分配一个 `*.workers.dev` 预览地址，先验证页面与 JSON-LD 是否正常。

> 本项目**无密钥/环境变量**需求（纯静态）。`wrangler.jsonc` 仅声明静态资源目录 `dist` 与 SPA 回退（`assets.not_found_handling = "single-page-application"`），不含任何密钥。本地也可用 `npm run deploy`（即 `wrangler deploy`）手动部署。

---

## 四、双域名与 301 重定向策略

目标：所有 SEO 权重、索引、AI 搜索引擎信号集中在主域名 `niceagent.cloud`；辅助域名 `agent.qiyuan.icu` 仅做 301 跳转并保留路径。

> **重要约束**：Cloudflare Workers Static Assets 的 `_redirects` 解析器**只支持同域（相对）URL**，不支持跨域绝对 URL；且 `/* /index.html 200` 会被判定为重定向死循环。因此本项目的两条规则改用如下方式实现：
> - **跨域 301**（agent.qiyuan.icu → niceagent.cloud）：用 Cloudflare 控制台的 **Redirect Rule**（见下），不在 `_redirects` 里写绝对 URL。
> - **SPA / 未知路径回退**：用 `wrangler.jsonc` 的 `assets.not_found_handling = "single-page-application"`（已配置），不再写 `/* /index.html 200`。
> - `public/_redirects` 当前仅含说明注释，可保持为空或补充分流规则。

### 在 Cloudflare 控制台配置跨域 301（一次性）

1. 进入 **agent.qiyuan.icu** 所在 zone 的 Dashboard → **Rules** → **Redirect Rules**（或 **Bulk Redirects**）。
2. 新建 **Single Redirect Rule**：
   - **Rule name**：`agent.qiyuan.icu -> niceagent.cloud`
   - **When**（表达式）：`(http.host eq "agent.qiyuan.icu")`
   - **Then**：Dynamic redirect（动态重定向）
     - **Destination URL**：`concat("https://niceagent.cloud", http.request.uri.path)`
     - **Status code**：`301`（永久）
     - **Preserve query string**：开启
3. 保存并部署规则。

效果：`https://agent.qiyuan.icu/category/image` → `301` → `https://niceagent.cloud/category/image`（路径与查询参数均保留）。

**自定义域名绑定**：
1. 在 Worker 的 **Settings → Domains & Routes**（或 **Custom Domains**）中添加 `niceagent.cloud`，按提示在 DNS 处添加记录并完成证书签发。
2. 同样把 `agent.qiyuan.icu` 也加到该 Worker 的路由 / Domain，使其流量进入本 Worker，再由上面的 Redirect Rule 301 跳走。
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

切换时**无需改动任何组件**，只需改 `USE_API` 并重新部署。当前以 Workers Static Assets 部署，`functions/` 目录（Pages Functions 格式）暂不参与部署；未来启用 API 时，建议改为 Worker 路由（在 `wrangler.jsonc` 中配 `main` 入口处理 `/api/*`，或保留静态资源 + 一个轻量 Worker 脚本）来处理请求，`functions/` 目录已放置读取 `data/links.json` 的示例逻辑可复用，且不含任何密钥。

---

## 七、常用命令速查

| 命令 | 作用 |
|------|------|
| `npm run dev` | 本地开发（自动重建 + 热静态服务，5173） |
| `npm run build` | 生产构建到 `dist/` |
| `npm run preview` | 本地预览 `dist/`（4173，最接近部署行为） |
| `npm run deploy` | 本地手动部署（`wrangler deploy`，读取 `wrangler.jsonc`） |
| `curl -I https://agent.qiyuan.icu/<path>` | 验证 301 重定向（需在控制台配 Redirect Rule） |
| `curl -s https://niceagent.cloud/sitemap.xml \| grep -c '<loc>'` | 校验 sitemap URL 数（应为 66） |
