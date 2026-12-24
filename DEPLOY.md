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
npm run build    # 生产构建：esbuild 打包 + 预渲染 154 个静态页 + 拷贝 public/data
npm run preview  # 预览 dist/ 产物，端口 4173
```

构建产物结构（`dist/`）：

```
dist/
├─ index.html                 # 中文首页（70 张卡片已 SSG，含 JSON-LD）
├─ en/index.html              # 英文首页
├─ category/<id>/index.html   # 6 个中文分类页（英文在 en/category/）
├─ tool/<id>/index.html       # 70 个中文工具详情页（英文在 en/tool/）
├─ assets/app-<hash>.js/css   # 内容哈希客户端包（hydration + GSAP + 设计系统）
├─ icons/*.svg                # 自托管官方品牌 SVG（哈希锁定）
├─ data/links.json            # 工具数据集
├─ robots.txt  _headers  _redirects  icon.png  manifest.json
└─ sitemap.xml                # 154 条 URL（2 语言 × 77 路径），均使用主域名
```

> `dist/` 与 `node_modules/` 已在 `.gitignore` 中忽略，无需提交。

---

## 三、Cloudflare 部署（Workers + Static Assets）

1. 本地验证通过 `npm ci && npm test && npm run build`。
2. 执行 `npm run deploy`（即 `npx wrangler deploy`，读取仓库内 `wrangler.jsonc` 把 `dist/` 上传为静态资源 Worker）。
3. 或在 Cloudflare Dashboard → **Workers & Pages** 创建 Worker 并连接 Git 仓库，构建命令 `npm run build`、部署命令 `npx wrangler deploy`、Node.js 版本 **22**。
4. 先验证 `*.workers.dev` 预览地址的页面、图标与 JSON-LD，再绑定自定义域名。

`wrangler.jsonc` 关键配置：`assets.directory = "dist"`、`assets.not_found_handling = "none"`（未知路径返回真实 404，避免 soft 404；合法枚举为 `single-page-application`、`404-page`、`none`）、`compatibility_flags = ["nodejs_compat"]`。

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

---

## 五、AI-SEO 校验清单

- [ ] `https://niceagent.cloud/robots.txt` 含 `Sitemap:` 及 AI 爬虫放行规则。
- [ ] `https://niceagent.cloud/sitemap.xml` 含 **154** 条 `<loc>`，全部使用主域名（2 语言 × [首页 + 6 分类 + 70 工具]）。
- [ ] 首页 HTML `<head>` 含 `Organization` / `WebSite` / `FAQPage` JSON-LD，且 `SearchAction` 指向的 `?q=` 可被前端正确读取。
- [ ] 工具详情页含 `SoftwareApplication` + `BreadcrumbList` JSON-LD；`Offer` 仅对 `Free` 工具写 `price: "0"`，其余只写定价描述；**不输出虚构的 `AggregateRating`**。
- [ ] `_headers` 已下发安全响应头、HTML 的 `max-age=0, must-revalidate` 与哈希 `/assets/*` 长缓存。
- [ ] 在 Google Search Console / Bing Webmaster 提交 `https://niceagent.cloud/sitemap.xml`。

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
| `curl -s https://niceagent.cloud/sitemap.xml \| grep -c '<loc>'` | 校验 sitemap URL 数（应为 154） |
