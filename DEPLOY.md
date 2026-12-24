# NiceAgent 部署指南

全球 AI Agent 产品导航站（纯静态 SSG，无后端）。本文档覆盖本地开发、Cloudflare Workers + Static Assets 部署、双域名策略与 AI-SEO 校验。

> **部署形态**：仓库根 `wrangler.jsonc` 将 `dist/` 部署为 Cloudflare **Workers Static Assets**（静态资源 Worker），`npm run deploy` 或 `npx wrangler deploy` 均可发布。全站无密钥、无环境变量需求。

---

## 一、环境要求

- Node.js **22**（见 `.node-version`，与 CI 一致）
- npm
- GitHub 仓库 `violet27chen/niceagent`（`main` 分支）
- Cloudflare 账号 + 两个托管在 Cloudflare DNS 的域名：
  - 主域名 `niceagent.cloud`（所有 SEO 信号归集于此）
  - 辅助域名 `agent.qiyuan.icu`（301 重定向到主域名，路径保留）

---

## 二、本地开发

```bash
npm ci           # 按 package-lock.json 安装依赖
npm test         # 数据/图标/配置一致性校验
npm run dev      # 构建一次 + 监听 src/data 自动重建，端口 5173
npm run build    # 生产构建：esbuild 打包 + 预渲染 178 个静态页 + 拷贝 public/data
npm run preview  # 预览 dist/ 产物，端口 4173
```

构建产物结构（`dist/`）：

```
dist/
├─ index.html                 # 中文首页（81 张卡片，含 JSON-LD；赞助位由 site.sponsors 控制）
├─ en/index.html              # 英文首页
├─ category/<id>/index.html   # 7 个中文分类页（英文在 en/category/）
├─ tool/<id>/index.html       # 81 个中文工具详情页（英文在 en/tool/）
├─ assets/app-<hash>.js/css   # 内容哈希客户端包（hydration + GSAP + 设计系统）
├─ icons/*.svg                # 自托管官方品牌 SVG（哈希锁定）
├─ data/links.json            # 工具数据集
├─ robots.txt  _headers  _redirects  icon.png  manifest.json  404.html
├─ llms.txt                   # AI 搜索引擎 / LLM 纯文本目录索引（81 款工具）
└─ sitemap.xml                # 178 条 URL（2 语言 × 89 路径），含 lastmod 与 hreflang
```

> `dist/` 与 `node_modules/` 已在 `.gitignore` 中忽略，无需提交。

---

## 三、Cloudflare 部署（Workers + Static Assets）

1. 本地验证通过 `npm ci && npm test && npm run build`。
2. 执行 `npm run deploy`（即 `npx wrangler deploy`，读取仓库内 `wrangler.jsonc` 把 `dist/` 上传为静态资源 Worker）。
3. 或在 Cloudflare Dashboard → **Workers & Pages** 创建 Worker 并连接 Git 仓库，构建命令 `npm run build`、部署命令 `npx wrangler deploy`、Node.js 版本 **22**。
4. 先验证 `*.workers.dev` 预览地址的页面、图标与 JSON-LD，再绑定自定义域名。

`wrangler.jsonc` 关键配置：`assets.directory = "dist"`、`assets.not_found_handling = "404-page"`（未知路径返回真实 404 状态码并展示 `public/404.html`，避免 soft 404；合法枚举为 `single-page-application`、`404-page`、`none`）、`compatibility_flags = ["nodejs_compat"]`。

---

## 四、双域名与 301 重定向策略

目标：所有 SEO 权重、索引、AI 搜索引擎信号集中在主域名 `niceagent.cloud`；辅助域名 `agent.qiyuan.icu` 仅做 301 跳转并保留路径。

> **重要约束**：Cloudflare Workers Static Assets 的 `_redirects` 解析器只支持同域（相对）URL，不支持跨域绝对 URL。因此跨域 301 在 Cloudflare 控制台的 Redirect Rule 中配置；`public/_redirects` 仅保留说明注释。

### 在 Cloudflare 控制台配置跨域 301（一次性）

1. 进入 **agent.qiyuan.icu** 所在 zone 的 Dashboard → **Rules** → **Redirect Rules**。
2. 新建 **Single Redirect Rule**：
   - **Rule name**：`agent.qiyuan.icu -> niceagent.cloud`
   - **When**：`(http.host eq "agent.qiyuan.icu")`
   - **Then**：Dynamic redirect
     - **Destination URL**：`concat("https://niceagent.cloud", http.request.uri.path)`
     - **Status code**：`301`
     - **Preserve query string**：开启
3. 保存并部署规则。

效果：`https://agent.qiyuan.icu/category/image` → `301` → `https://niceagent.cloud/category/image`。

**自定义域名绑定**：在 Worker 的 **Settings → Domains & Routes** 添加 `niceagent.cloud` 与 `agent.qiyuan.icu`，按提示完成 DNS 与证书签发；两个域名均开启 **Always Use HTTPS**。

> 验证：`curl -I https://agent.qiyuan.icu/category/image` 应返回 `301` 且 `Location: https://niceagent.cloud/category/image`。
> **实测提醒**：截至 2026-12-24，该地址仍返回 `307 Location: /category/image/`（静态资源自动补斜杠，规则未生效或优先级不足）。请确认 Redirect Rule 已保存并启用、且 catch-all 规则优先级高于 Assets 的默认重定向；否则搜索引擎会把两个域名当作重复站点。

---

## 五、搜索引擎收录（必做清单）

站内已就绪，并由 `npm test` / `npm run build` 自动校验：

- 178 个 SSG 页面（中英双语），`<title>` / `<meta description>` 全部唯一，主域名 canonical + `zh-Hans` / `en` / `x-default` hreflang。
- `sitemap.xml`：178 条 URL，含 `<lastmod>` 与完整 hreflang 交替链接。
- `Organization` / `WebSite(SearchAction)` / `FAQPage` / `CollectionPage` / `SoftwareApplication` / `BreadcrumbList` JSON-LD，无虚构 `AggregateRating`；详情页含同分类工具内链。
- `robots.txt` 放行全部搜索引擎与 AI 搜索爬虫并声明 Sitemap；真实 404 页面（`noindex`）；`llms.txt` 纯文本目录索引。
- `_headers` 下发 HTML `max-age=0, must-revalidate` 与哈希 `/assets/*` 长缓存。

### 1. Cloudflare 面板：解除托管 robots.txt 拦截（最关键）

Cloudflare 的 **AI Crawl Control / Managed robots.txt** 会在 `public/robots.txt` 之前注入托管规则；截至 2026-12-24 实测线上返回 `Baiduspider: Disallow: /`、`GPTBot: Disallow: /`、`ClaudeBot: Disallow: /`、`CCBot: Disallow: /`、`Google-Extended: Disallow: /` 等，会导致百度与 AI 搜索无法抓取。**仓库内的 `Allow: /` 无法覆盖这些规则**，必须在控制台处理：

1. 打开 Cloudflare Dashboard → 选中 `niceagent.cloud` zone → **AI Crawl Control → Security**（2026-09 后新版界面为 **AI 流量管理 / Bot Preference Sync**，提供「搜索 / AI 训练 / AI 智能体」三个独立开关；旧版为 **Managed robots.txt**）。
2. 将 **搜索（Search）类爬虫设为允许**；若希望被 AI 搜索引用，也关闭「禁止 AI 训练」对多功能爬虫的连带封禁（该开关会自动建立 WAF 规则，仅改静态 `robots.txt` 不够）。或在 Security 表格中把 `Baiduspider`、`GPTBot`、`ClaudeBot`、`CCBot`、`anthropic-ai`、`Google-Extended`、`PerplexityBot`、`GoogleOther` 逐项设为 **Allow**。
3. 验证一（robots.txt）：`curl -s https://niceagent.cloud/robots.txt | grep -A1 -E '^(User-agent: (Baiduspider|GPTBot|ClaudeBot)|Content-Signal)'` 不应再出现 `Disallow: /`。
4. 验证二（WAF 未拦截）：`curl -sI -A "Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)" https://niceagent.cloud/` 应为 `200`（而非 `403`）。

### 2. 站点所有权验证（一次性，拿到 token 后填配置）

预渲染器支持三种 meta 验证标签。在 `data/links.json` 的 `site` 下添加 `verification` 对象后重新部署即可，无需改代码：

```json
"verification": {
  "google": "GSC 给的 google-site-verification token",
  "bing": "Bing 给的 msvalidate.01 token",
  "baidu": "百度给的 baidu-site-verification token"
}
```

- **Google Search Console**：https://search.google.com/search-console → 添加资源 `https://niceagent.cloud/` → HTML 标签验证。
- **Bing Webmaster Tools**：https://www.bing.com/webmasters → 可从 GSC 一键导入，或 HTML 标签验证。
- **百度搜索资源平台**：https://ziyuan.baidu.com → 添加网站 → 文件验证 / meta 标签验证。

也可把平台提供的验证文件（`google*.html`、`BingSiteAuth.xml`、`baidu_verify_*.html`）直接放进 `public/`，构建会自动复制到 `dist/` 根目录。

### 3. 提交 sitemap（验证所有权后立即执行）

| 平台 | 入口 | 提交值 |
|------|------|--------|
| Google | Search Console → Sitemaps | `https://niceagent.cloud/sitemap.xml` |
| Bing | Webmaster Tools → Sitemaps | `https://niceagent.cloud/sitemap.xml` |
| 百度 | 搜索资源平台 → 普通收录 → sitemap | `https://niceagent.cloud/sitemap.xml` |
| Yandex（可选） | Webmaster → Site maps | `https://niceagent.cloud/sitemap.xml` |

### 4. 发布后自检命令

```bash
curl -sI https://niceagent.cloud/ | grep -iE 'HTTP/|cache-control|x-robots-tag'
curl -s https://niceagent.cloud/robots.txt | tail -3
curl -s https://niceagent.cloud/sitemap.xml | grep -c '<loc>'       # 178
curl -s https://niceagent.cloud/sitemap.xml | grep -c '<lastmod>'   # 178
curl -s https://niceagent.cloud/llms.txt | grep -c 'niceagent.cloud/tool/'
curl -sI https://niceagent.cloud/nonexistent-test-xyz | grep -i HTTP/  # 404
curl -sI https://agent.qiyuan.icu/category/image | grep -iE 'HTTP/|location:'  # 期望 301
```

---

## 六、可选 API 示例

`functions/api/*` 是按 Pages Functions 格式编写的只读示例（读取 `/data/links.json`，支持中英文搜索与分页），**当前 Workers Static Assets 部署不自动执行 `functions/`**。

若未来需要 `/api/*`：在 `wrangler.jsonc` 配置 `main` Worker 入口处理 API 路由并回退到 `assets`，或部署为 Pages Functions。前端目前直接使用构建期注入的 `window.__NICEAGENT__.data`，无需 API 即可完整运行。API 示例不含任何密钥。

---

## 七、常用命令速查

| 命令 | 作用 |
|------|------|
| `npm run dev` | 本地开发（自动重建 + 热静态服务，5173） |
| `npm test` | 数据、图标、配置一致性校验 |
| `npm run build` | 生产构建到 `dist/` |
| `npm run preview` | 本地预览 `dist/`（4173） |
| `npm run deploy` | 手动部署（`wrangler deploy`） |
| `curl -I https://agent.qiyuan.icu/<path>` | 验证 301 重定向 |
| `curl -s https://niceagent.cloud/sitemap.xml \| grep -c '<loc>'` | 校验 sitemap URL 数（应为 178） |
