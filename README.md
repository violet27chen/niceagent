# NiceAgent · 全球 AI Agent 产品导航站

> 收录并分类展示当下仍在活跃运营的 AI Agent / AI 工具产品。纯静态、零后端、面向 AI 搜索引擎（ChatGPT / Perplexity / Claude / Gemini）优化。

[![Deploy](https://img.shields.io/badge/deploy-Cloudflare%20Pages-blue)](https://pages.cloudflare.com/)
[![License](https://img.shields.io/badge/license-未指定-lightgrey)]()

- 🌐 主站：<https://niceagent.cloud>
- 🔀 辅助域（301 跳主域）：<https://agent.qiyuan.icu>

---

## ✨ 特性

- **59 款真实产品 / 6 大分类**：编程助手、内容创作、图像生成、视频制作、办公效率、设计工具（每类 ≥ 8 款）。
- **服务端渲染（SSG）**：59 张卡片与详情页在构建期烘焙进 HTML，首屏即内容，利于抓取与分享。
- **GSAP 动效**：卡片入场、悬停弹性、分类切换均有动画，且尊重 `prefers-reduced-motion`。
- **AI-SEO 友好**：每页注入 JSON-LD（`WebSite` / `FAQPage` / `CollectionPage` / `SoftwareApplication` + `AggregateRating` + `Offer`），独立 `sitemap.xml`、`robots.txt`、`_headers`、`_redirects`。
- **双域名 301 策略**：主域 `niceagent.cloud` 归集全部 SEO 权重，辅助域 `agent.qiyuan.icu` 保留路径跳转。
- **零密钥**：当前为纯静态站点，未来 API 密钥只放 Cloudflare 环境变量，绝不进前端。

---

## 🛠 技术栈

| 用途 | 选型 |
|------|------|
| 框架 | React 18 |
| 构建 / SSG | esbuild（自研预渲染脚本，无 webpack/vite） |
| 动画 | GSAP + `@gsap/react`（`useGSAP`） |
| 图标 | `@lobehub/icons`（品牌 logo，缺失走 emoji 回退）+ 内联 SVG UI 图标 |
| 设计 | taste-skill 反 slop 规范（紫色仅作强调色） |

---

## 🚀 快速开始

```bash
npm install          # 安装依赖
npm run dev          # 本地开发：构建一次 + 监听 src/data 自动重建，端口 5173
npm run build        # 生产构建，输出到 dist/（1 首页 + 6 分类 + 59 详情 + sitemap）
npm run preview      # 预览 dist/ 产物，端口 4173（接近 Pages 行为）
```

---

## 📁 项目结构

```
niceagent/
├─ data/links.json            # 工具数据集（唯一数据源，前端默认读取）
├─ src/
│  ├─ App.jsx                 # 主应用：分类侧栏 / 搜索 / GSAP 动画 / 详情页
│  ├─ main.jsx                # 客户端入口（hydration）
│  ├─ components/             # ToolCard / CategoryNav / SearchBox / BrandIcon
│  ├─ iconRegistry.js         # @lobehub/icons 精选品牌（tree-shaking）
│  ├─ uiIcons.jsx             # 内联 SVG UI 图标
│  ├─ dataSource.js           # USE_API 开关（false=JSON / true=未来 API）
│  ├─ seo.js                  # JSON-LD 生成
│  └─ styles.css              # 设计系统
├─ scripts/
│  ├─ build.mjs               # esbuild 打包 + 预渲染
│  ├─ prerender.jsx           # SSG 渲染逻辑
│  ├─ serve.mjs / dev.mjs / preview.mjs
├─ public/                    # robots.txt / _headers / _redirects / icon.svg / icon.png / manifest.json
├─ functions/api/             # 未来 Pages Functions 示例（无密钥）
├─ DEPLOY.md                  # 部署与双域名配置详解
└─ package.json
```

---

## ➕ 如何新增一个工具

编辑 `data/links.json` 的 `tools` 数组，添加一个对象：

```json
{
  "id": "my-tool",
  "name": "My Tool",
  "description": "80–150 字中文简介，说明它能做什么、适合谁用。",
  "url": "https://example.com",
  "category": "coding",
  "icon": "OpenAI",          // @lobehub/icons 中的品牌名；缺失则填 emoji
  "emoji": "🤖",             // icon 缺失时的回退
  "tags": ["代码", "补全"],
  "pricing": "Freemium",     // Free | Freemium | Paid | Trial
  "rating": 4.6,
  "reviews": 1280
}
```

保存后运行 `npm run build`，全站页面与 `sitemap.xml` 会重新生成。

---

## 🌐 部署

详见 **[DEPLOY.md](./DEPLOY.md)**：在 Cloudflare Pages 连接本仓库，构建命令 `npm run build`、输出目录 `dist`，并绑定 `niceagent.cloud` 与 `agent.qiyuan.icu` 两个自定义域名（辅助域 301 跳转由 `public/_redirects` 自动处理）。

---

## 📄 License

未指定许可证，当前仅供学习与交流使用。
