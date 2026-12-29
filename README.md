# Worldara 世界格

> 面向小说创作者、编剧、游戏世界观架构师与 TRPG 主持人的结构化世界构建与正典管理系统。

[English README](./README.en.md) · 当前版本 `v1.1.0`

[下载 Windows x64 安装包](https://github.com/rowanjove/Worldara/releases/download/v1.1.0/Worldara_1.1.0_x64-setup.exe) · [SHA-256](https://github.com/rowanjove/Worldara/releases/download/v1.1.0/Worldara_1.1.0_x64-setup.exe.sha256)

需要 WebView2。安装包未签名，请先核对校验值。

Worldara（世界格）是一套专为长篇叙事和庞大世界观设计的本地化创作工作台。在这里，人物生卒年、地理疆域、势力兴衰、历史时间线、魔法规则与分卷手稿不再混乱地堆在备忘录或零散文档中；它们拥有清晰的数据结构，并在写作过程中实时进行逻辑与因果一致性核对。

---

## 界面预览

以下截图来自系统内置运行的 `The Amber Coast` 示例世界。

| 世界概览 (Overview) | 实体档案 (Entities) |
| --- | --- |
| ![世界概览](docs/screenshots/01-overview.png) | ![实体档案](docs/screenshots/02-entities.png) |

| 关系拓扑图谱 (Graph) | 编年史时间线 (Timeline) |
| --- | --- |
| ![关系图谱](docs/screenshots/03-graph.png) | ![编年史](docs/screenshots/04-timeline.png) |

| 地图与疆域 (Map) | 正典一致性校验 (Canon) |
| --- | --- |
| ![世界地图](docs/screenshots/05-map.png) | ![正典校验](docs/screenshots/06-canon.png) |

| 知识主张与推演 (Knowledge) | 手稿与创作工作台 (Manuscript) |
| --- | --- |
| ![主张与分支](docs/screenshots/07-knowledge.png) | ![作品与场景](docs/screenshots/08-manuscript.png) |

| 构思与提案审阅 (Proposals) | 类型约束与规则构建 (Schema) |
| --- | --- |
| ![构思提案](docs/screenshots/09-proposals.png) | ![类型与规则](docs/screenshots/10-schema.png) |

| 系统与主题设置 (Settings) |
| --- |
| ![偏好设置](docs/screenshots/11-settings.png) |

---

## 核心设计特性

### 1. 结构化实体档案与关系图谱
- **细粒度实体分类**：内置人物、势力、地点、概念、遗物等基础模型，支持完全自定义扩展字段、标签与生命周期（生卒年月、存续状态）。
- **关系拓扑网络**：单双向关联（如血统、阵营、效忠、敌对），直观可视化关系网，防止人物背景前后矛盾。
- **Wiki 双链与悬浮速查**：正文与描述中支持 `[[实体名称]]` 语法，打字即时补全，鼠标悬浮即可呼出实体摘要卡片。

### 2. 严谨的时空编年史与多历法支持
- **时间锚定机制**：每个历史事件均对应精确的 `World Tick`，支持多线叙事、分支时间线（What-If 历史分叉）。
- **架空历法转换**：支持自定义纪元（Epoch）、年长、月相与周期制，解决非公历体系下的时间换算问题。
- **空间图层与网格地图**：集成多网格画布（六边形 Hex / 方格 Square / 三角 Triangle 网格），支持标记点、多边形领地与坐标测距。

### 3. 正典防火墙与逻辑冲突校验（Canon Engine）
- **草稿与正典严格分层**：任何新设定、历史改动或 AI 生成内容，初始均处于草稿/提议状态，只有通过校验并由作者手动确认后方可合入“正典”（Canon）。
- **确定性规则引擎**：内置死后参与事件检测、空间瞬移超速、逻辑死锁及引用孤岛检测，杜绝机械降神或时间线吃书。
- **可视化规则构建器**：无需编写代码或繁琐 DSL，通过拖拽直观组合实体限制与因果逻辑。

### 4. 叙事手稿创作与伏笔全生命周期追踪
- **分卷分层管理**：作品（Work）→ 章节（Chapter）→ 场景（Scene），为每个场景标记出场角色、POV 视点与世界时间。
- **伏笔与暗线雷达**：记录伏笔的埋设点、推进线索与回收/破弃状态，避免万字长文遗漏伏线。
- **角色出场矩阵**：纵览各章节人物活跃度与对手戏分布，掌控剧情节奏。

### 5. 数据自主与精装全书导出（World Bible）
- **纯本地私有运行**：数据完全存储于本地 SQLite 或自建 PostgreSQL，不依赖云端，不强制联网，无隐私泄露风险。
- **出版级世界观设定集导出**：支持一键将整个世界打包导出为结构化 Markdown 全书、JSON 备份包或静态只读展示维基。
- **AI 辅助（完全可选）**：通过 OpenAI 兼容接口引入外部模型作为头脑风暴助手，模型只生成待审提案，绝无权限直接污染正典。

---

## 运行环境与安装

### 方式一：桌面客户端（推荐）

Worldara 基于 Tauri v2 与 Node SEA（Single Executable Application）技术构建了极简桌面端。
后台 Fastify 服务随主应用静默拉起，关闭时自动释放，完全本地单文件运行。

#### 编译桌面端：
```powershell
# 1. 安装项目依赖
pnpm install

# 2. 一键打包并构建桌面二进制程序
pnpm desktop:build
```
构建产物将输出至 `src-tauri/target/release/`。

---

### 方式二：Web 纯开发模式

适用于本地浏览器开发或私有局域网部署。

#### 前置要求：
- Node.js 20+
- pnpm 11+
- Windows PowerShell / Linux Bash / macOS Zsh

```powershell
# 安装依赖
pnpm install

# 启动开发服务器（默认使用轻量本地 SQLite，无需安装任何数据库）
pnpm dev
```
- 前端页面：`http://localhost:3000`
- 后端 API：`http://127.0.0.1:4000`（健康检查：`http://127.0.0.1:4000/health`）

#### 切换为 PostgreSQL 数据存储（可选）：
```powershell
# 启动本地 Docker 数据库容器
docker compose -f infra/compose/docker-compose.yml up -d

# 设置环境变量并运行数据迁移
$env:DATABASE_URL = 'postgres://worldcodex:worldcodex@localhost:54329/worldcodex'
$env:MIGRATE_ON_START = '1'
pnpm db:migrate

# 启动服务
pnpm dev
```

---

## 项目代码库结构

```text
├── apps/
│   ├── web/          # Next.js 15 现代化前端工作台（React 19 / Konva Canvas 画布 / CSS Modules）
│   ├── api/          # Fastify 5 核心高并发 HTTP API 服务
│   ├── worker/       # 异步任务调度与外箱事件流 (Outbox Worker)
│   └── mcp/          # Model Context Protocol (MCP) 标准 stdio 协议服务
├── packages/
│   ├── domain/       # 领域核心模型、实体/关系类型规范与 Schema 迁移
│   ├── application/  # 应用服务层（正典管理、时间线计算、因果校验调度）
│   ├── validator/    # 确定性规则校验引擎与 DSL 解释器
│   ├── database-sqlite/ # 专为桌面端设计的本地 SQLite 持久化适配器
│   ├── database/     # PostgreSQL 适配器与 Kysely 迁移脚本
│   ├── calendar/     # 架空世界多纪元历法换算引擎
│   ├── snapshot/     # 世界全量历史快照生成器
│   └── portable/     # JSON / ZIP / Markdown / GeoJSON 导入导出中继
├── src-tauri/        # Tauri v2 跨平台桌面客户端外壳与进程生命周期管理
├── scripts/          # 自动化构建打包与 SEA 注入脚本
└── docs/screenshots/ # 真实产品运行界面截图
```

---

## 质量验证与自动化测试

本项目拥有完整的类型安全保障与核心逻辑回归测试集：

```powershell
# 执行全包类型检查与 Lint
pnpm check

# 运行自动化测试套件（覆盖领域模型、因果冲突计算、网格几何算法与接口契约）
pnpm test

# 全工作空间生产构建
pnpm build
```

---

## 相关项目

- **[栖墨 INKREST](https://github.com/rowanjove/INKREST)**：Worldara 侧重结构化世界观正典、架空历法与网格地图（实验态）；如果你需要端到端的多 Agent 长篇正文写作流水线、质量门禁与 DOCX/EPUB/PDF 出版导出，请查看主干产品 INKREST。

## 许可证

本项目基于 [Apache License 2.0](./LICENSE) 开源。
Worldara 名称、图标及相关品牌标识保留版权所有。
