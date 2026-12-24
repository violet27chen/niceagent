# NiceAgent · 全球 AI Agent 产品导航站

> 收录并分类展示当下仍在活跃运营的 AI Agent / AI 工具产品。纯静态、零后端、面向 AI 搜索引擎（ChatGPT / Perplexity / Claude / Gemini）优化。

[![Deploy](https://img.shields.io/badge/deploy-Cloudflare%20Workers%20Static%20Assets-blue)](https://developers.cloudflare.com/workers/static-assets/)
[![License](https://img.shields.io/badge/license-未指定-lightgrey)]()

- 主站：<https://niceagent.cloud>
- 辅助域（301 跳主域）：<https://agent.qiyuan.icu>

---

## 特性

- **70 款真实产品 / 6 大分类**：编程助手、内容创作、图像生成、视频制作、办公效率、设计工具。
- **服务端渲染（SSG）**：70 张卡片与详情页在构建期烘焙进 HTML，首屏即内容，利于抓取与分享；中英双语共 154 页 + `sitemap.xml`。
- **GSAP 动效**：卡片入场、悬停微动与分类切换均有动画，尊重 `prefers-reduced-motion`。
- **搜索引擎 / AI-SEO 友好**：每页注入 `Organization` / `WebSite` / `FAQPage` / `CollectionPage` / `BreadcrumbList` / `SoftwareApplication` JSON-LD（含真实定价描述，不含虚构评分），`sitemap.xml` 含 `lastmod` 与 hreflang，另配 `robots.txt`、`404.html`、`llms.txt`、`_headers`、`_redirects`，并支持在 `data/links.json` 的 `site.verification` 配置 Google / Bing / 百度站点验证标签（详见 `DEPLOY.md` § 五）。
- **双域名 301 策略**：主域 `niceagent.cloud` 归集全部 SEO 权重，辅助域 `agent.qiyuan.icu` 保留路径跳转。
- **零密钥、零外部图标 CDN**：全部品牌 SVG 取自官方图标包 `@lobehub/icons-static-svg` 1.107.0（Ideogram 为仓库内官方标志），自托管于 `public/icons/`，并由 `icons-lock.json` 记录 SHA-256 哈希；`npm test` 会校验每个图标与官方原件完全一致，禁止自绘或替换。

---

## 技术栈

| 用途 | 选型 |
|------|------|
| 框架 | React 18 |
| 构建 / SSG | esbuild（自研预渲染脚本，无 webpack/vite） |
| 动画 | GSAP + `@gsap/react`（`useGSAP`） |
| 图标 | 自托管品牌 SVG（`public/icons/`）+ 内联 SVG UI 图标 |
| 设计 | 中性克制设计系统，蓝紫 `#5a5fd0` 仅作强调色 |

---

## 快速开始

Node.js 22（见 `.node-version`）。

```bash
npm ci           # 按 lockfile 安装依赖
npm test         # 校验数据集、图标与配置一致性
npm run dev      # 本地开发：构建一次 + 监听 src/data 自动重建，端口 5173
npm run build    # 生产构建，输出到 dist/（154 个 HTML + sitemap）
npm run preview  # 预览 dist/ 产物，端口 4173（接近 Cloudflare 行为）
```

---

## 项目结构

```
niceagent/
├─ data/links.json            # 工具数据集（唯一数据源，中英双语文案）
├─ src/
│  ├─ App.jsx                 # 主应用：分类 / 搜索(?q=) / GSAP / 详情页 / 语言切换
│  ├─ main.jsx                # 客户端入口（hydration）
│  ├─ components/             # ToolCard / CategoryNav / SearchBox / BrandIcon
│  ├─ i18n.js                 # 中英字典与本地化工具函数
│  ├─ seo.js                  # JSON-LD 与 sitemap 生成
│  └─ styles.css              # 设计系统
├─ scripts/
│  ├─ build.mjs               # esbuild 打包 + 预渲染
│  ├─ prerender.jsx           # SSG 渲染逻辑
│  ├─ check.mjs               # 数据与配置一致性校验（npm test）
│  └─ serve.mjs / dev.mjs / preview.mjs
├─ public/
│  ├─ icons/                  # 自托管官方品牌 SVG
│  └─ robots.txt / _headers / _redirects / icon.png / manifest.json / 404.html
├─ icons-lock.json            # 官方图标 SHA-256 锁文件（npm test 校验）
├─ functions/api/             # 可选 API 示例（当前静态部署不参与，见 DEPLOY.md § 六）
├─ .github/workflows/ci.yml   # CI：npm ci → npm test → npm run build
├─ .agents/skills/            # 编码助手技能定义（单一来源）
├─ DEPLOY.md                  # 部署与双域名配置详解
└─ package.json
```

---

## 新增一个工具

1. 在 `data/links.json` 的 `tools` 数组添加对象：

```json
{
  "id": "my-tool",
  "name": "My Tool",
  "description": {
    "zh": "80–150 字中文简介，说明它能做什么、适合谁用。",
    "en": "80–150 word English description."
  },
  "url": "https://example.com",
  "category": "coding",
  "icon": "OpenAI",
  "tags": { "zh": ["代码", "补全"], "en": ["Code", "Completion"] },
  "pricing": "Freemium"
}
```

2. 若 `icon` 是新品牌，从 `@lobehub/icons-static-svg` 1.107.0 取用官方 SVG 存为 `public/icons/<小写名>.svg`，并把其 SHA-256 写入 `icons-lock.json`；不得手绘或生成替代图标，`npm test` 会拦截未登记或被修改的文件。
3. 运行 `npm test && npm run build`，全站页面与 `sitemap.xml` 自动重新生成。

> `pricing` 可选 `Free | Freemium | Paid | Trial`。不收录未经核实的评分或评价数，以免违反搜索引擎结构化数据政策。

---

## 部署

详见 **[DEPLOY.md](./DEPLOY.md)**：Cloudflare Workers + Static Assets，构建命令 `npm run build`、部署命令 `npx wrangler deploy`，并绑定 `niceagent.cloud` 与 `agent.qiyuan.icu` 两个自定义域名（辅助域 301 跳转在 Cloudflare 控制台配置 Redirect Rule）。

---

## License

未指定许可证，当前仅供学习与交流使用。
