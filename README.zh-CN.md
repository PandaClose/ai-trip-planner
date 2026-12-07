# AI 行程规划助手（AI Trip Planner）

[English](./README.md) | **简体中文**

基于 **Next.js (App Router) + React 19 + Vercel AI SDK v7 + Zod v4** 构建的多步 Agent 智能旅行规划应用。通过自然语言多轮对话收集出行需求，自动调用真实天气与地图 POI 工具，按需生成结构化的每日行程时间轴。

- **在线体验**：[https://www.my-trip.work](https://www.my-trip.work)（为保护服务端 API 额度，线上已开启访问码门禁）
- **核心能力**：多轮需求追问 · 和风实时天气 · 高德真实 POI 坐标检索 · 按需结构化时间轴 · 移动端/桌面端自适应 · 服务端鉴权防刷

![Tool Calling 效果展示](docs/images/tool-calling-showcase.png)

---

## 核心特性

1. **Multi-Step Tool Calling 闭环**
   - 接入 **和风天气（`getWeather`）**：获取未来 7 天真实天气与温度区间，结合天气合理穿插室内外景点并给出穿衣建议。
   - 接入 **高德开放平台 POI 搜索（`searchPOI`）**：检索真实景点、餐厅、商圈与酒店的名称、地址、评分与 GCJ-02 经纬度，拒绝大模型编造假地点。
   - 自研 **结构化行程工具（`createItinerary`）**：以 Zod Schema 作为唯一数据源，借用 Function Calling 实现“自由多轮聊天（Text）”与“结构化行程数据（JSON）”在同一条流式响应中按需共存。

2. **生成式 UI 与多轮实时联动**
   - 采用 Next.js Server/Client 分层，工作台容器统一管理 `useChat` 并通过 `useMemo` 从 `UIMessage.parts` 倒序派生最新行程。
   - 右侧按天切换时间轴卡片：景点 / 餐饮 / 交通 / 住宿 / 购物 / 其他 6 类专属图标、当日天气导览与每日/全程预算自动汇总。
   - 二次微调行程时保留旧版行程可见（顶部轻量更新提示，不白屏闪烁），并处理天数缩减时的 Tab 越界兜底。
   - 完整移动端适配：桌面端左右双栏同屏，移动端顶部「行程对话 / 我的行程」分段切换、未读角标提醒、聊天气泡一键直达时间轴、iOS 防缩放输入框与安全区适配。

3. **AI 不确定性治理（纵深防御）**
   - **三层防线防崩溃**：Zod `.nullish()` 宽进严出 + Node 服务端归一化清洗 → 数据提取层运行时结构校验 → UI 查表兜底 / 防 `¥NaN` / 带 `resetKey` 自动恢复的局部 `ErrorBoundary`。
   - **防死循环与软失败**：全部工具 `execute` 均包 `try/catch`，异常脱敏后返回 `{ ok: false, errorCode, reason, retryable: false, suggestion }` 给模型，引导模型如实告知用户；`streamText` 配置 `stopWhen: isStepCount(8)` 配合 `prepareStep` 在最后一步禁用工具强制自然语言收口，避免静默截断。

4. **服务端安全隔离与防刷**
   - 所有第三方 API Key（DeepSeek / 和风天气 / 高德）均严格隔离于服务端环境变量（零 `NEXT_PUBLIC_` 泄露），上游报错统一白名单脱敏。
   - 内置可选的服务端访问码门禁（`ACCESS_CODE`）：采用 `crypto.timingSafeEqual` 防时序攻击比对 + `HMAC-SHA256` 签名令牌写入 `HttpOnly; SameSite=Lax; Secure` Cookie，在 `/api/chat` 入口强拦截未授权请求。

---

## 技术栈

| 领域 | 技术选型 |
| :--- | :--- |
| 框架与语言 | Next.js 16 (App Router) · React 19 · TypeScript (`strict`) |
| 样式与组件 | Tailwind CSS v4 · shadcn/ui · Lucide Icons |
| AI 编排与校验 | Vercel AI SDK v7 (`ai`, `@ai-sdk/react`, `@ai-sdk/deepseek`) · Zod v4 |
| 外部数据服务 | DeepSeek API · 和风天气 API · 高德开放平台 Web 服务 |
| 部署与 CI/CD | Vercel · GitHub 自动部署 · 自定义域名 HTTPS |

---

## 数据流与架构

```text
[Browser / React Client]                   [Next.js Node BFF (/api/chat)]              [External APIs]
TripPlannerWorkspace (useChat)
  │
  ├─► 左侧 ChatPanel（用户输入 / 示例按钮）
  │         │  POST /api/chat (携带 HttpOnly Cookie)
  │         ▼
  │                                        1. 访问码鉴权强拦截 (401 拒绝未授权)
  │                                        2. streamText 多步循环 (最多 8 步)
  │                                           ├─► getWeather  ─────────────────────────► 和风天气 API
  │                                           ├─► searchPOI   ─────────────────────────► 高德 POI v5
  │                                           └─► createItinerary (Zod 校验 + 归一化) ◄── DeepSeek
  │                                        3. 末步 prepareStep 置空工具强制收口
  │                                        4. UIMessageStream 流式推送
  │         ◄──────────────────────────────────┘
  │
  ├─► useMemo(extractLatestItinerary) 倒序派生最新行程
  └─► 右侧 ItineraryPanel（ErrorBoundary 隔离 + 按天切换时间轴卡片）
```

---

## 项目目录

```text
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── status/route.ts       # 查询访问码开启与解锁状态
│   │   │   └── verify/route.ts       # 访问码校验并下发 HttpOnly 签名 Cookie
│   │   └── chat/route.ts             # 对话流接口（鉴权 + 多步 Tool Calling + 优雅收口）
│   ├── layout.tsx                    # 根布局与移动端 viewport 配置
│   └── page.tsx                      # Server Component 页面外壳
├── components/
│   ├── chat/                         # 对话面板、空状态引导、消息流、工具状态卡片、访问码解锁栏
│   ├── itinerary/                    # 右侧行程面板、按天时间轴卡片、空状态引导
│   ├── layout/                       # 顶栏 Header
│   ├── ui/                           # shadcn/ui 基础组件与局部 ErrorBoundary
│   └── workspace/                    # TripPlannerWorkspace（左右双栏 + 移动端 Tab 容器）
└── lib/
    ├── ai/                           # 模型工厂、Prompt、Tools、错误脱敏、行程状态派生、示例配置
    ├── auth/                         # ACCESS_CODE HMAC 签名与验签模块
    ├── itinerary/                    # 行程项类型与图标/配色元信息映射
    ├── schemas/                      # Itinerary Zod Schema 与 TS 类型定义
    └── services/                     # 和风天气与高德 POI 服务端请求封装
```

---

## 本地运行指南

### 1. 环境要求
- Node.js `>= 22`
- npm / pnpm

### 2. 安装依赖
```bash
npm install
```

### 3. 配置服务端环境变量
复制 `.env.example` 为 `.env.local`，填入对应密钥（**不要提交 `.env.local`**）：

```bash
cp .env.example .env.local
```

| 环境变量 | 是否必填 | 说明 |
| :--- | :--- | :--- |
| `DEEPSEEK_API_KEY` | 必填 | DeepSeek API Key（服务端调用） |
| `AMAP_WEB_SERVICE_KEY` | 必填 | 高德开放平台 Web 服务 Key（POI 搜索） |
| `QWEATHER_API_KEY` | 必填 | 和风天气 API Key |
| `QWEATHER_API_HOST` | 必填 | 和风天气专属 API Host |
| `ACCESS_CODE` | 选填 | 访问码（不配则本地免输；线上支持逗号分隔多码，如 `code1,code2`） |

### 4. 启动开发服务
```bash
npm run dev
```
打开浏览器访问 [http://localhost:3000](http://localhost:3000)。

---

## 后续迭代计划（Roadmap）

- [ ] 接入高德前端 JS API：将每日行程的 GCJ-02 真实坐标渲染为地图标点与路线连线，实现卡片与地图双向联动
- [ ] 支持行程导出（Markdown / 图片）与本地持久化历史记录
- [ ] 接入基于 IP 的分布式限流（Upstash Redis）进一步增强公开部署防刷能力
