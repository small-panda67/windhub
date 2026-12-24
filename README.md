# 风枢 WindHub · 风力电场数字孪生与科普交互平台

> 2027 届本科毕业设计作品 · 可视化网站 + 交互式三维 + 后台内容管理
>
> 一座 19.6 MW 陆上风电场的数字孪生：从叶尖到并网，从一阵风到一度电，都可以旋转、拆解、调参和复算。

![首页](docs/screenshots/home.png)

## 1. 项目简介

WindHub 以一个 9 台机组、3 条集电线路、装机 19.6 MW 的示例风电场为对象，把“风—机—场—网—碳”拆成可以在浏览器里直接操作的五个层次：

- **三维风场**：沿用旧版 5.0 MW 机组全流程展项，7 个环节、26 个部件，可拆解、透视、看能量流与功率曲线；
- **机组解剖**：与三维风场同款的旧版 5.0 MW / 120 m 机组，10 个部件可点选、聚焦、查看材料与运维要点；
- **仿真实验**：调风速、风向、故障与线路容量，实时复算全场功率、尾流损失与告警；
- **科普展览**：12 件展项 + 10 篇知识长文，覆盖风资源、机组、发电、场网、运维与双碳；
- **用户与会员**：手机号/邮箱验证码注册登录、账号密码登录、登录自动填充、个人中心与 VIP 充值；
- **独立管理后台**：展项、文章、分类、部件、机型、机位、仿真记录、告警、媒体、站点设置与用户管理。

前台不再展示任何后台入口；管理员从独立地址 `/admin` 登录，普通用户从 `/login` 登录，两套 token 与权限体系互不影响。

项目不是静态展示页：展项、文章、机型、机位与仿真记录来自 MySQL，后台修改后前台立即生效；三维风场沿用旧版 5 MW 展项的内置模型与讲解数据，机组解剖与仿真实验共用一套无框架依赖的物理内核。

## 2. 功能地图

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 首页 | `/` | 三维风机主视觉、实时场站指标、五段式叙事、精选展项与文章 |
| 三维风场 | `/scene` | 旧版 5.0 MW 机组全流程：7 环节、26 部件、拆解/透视、能量流、功率曲线与风速联调 |
| 机组解剖 | `/anatomy` | 需登录 + VIP；旧版 5.0 MW 机组、10 部件、高亮剖视与聚焦 |
| 仿真实验 | `/lab` | 需登录 + VIP；工况预设、风速/风向、故障注入、线路容量、结果图表 |
| 科普展览 | `/exhibition` | 公共页面；分类筛选、关键词搜索、展项卡片 |
| 展项详情 | `/exhibition/:slug` | 公共页面；长文、数据卡、关联展项、阅读进度 |
| 知识库 | `/knowledge` | 需登录 + VIP；文章列表、分类、搜索、排序 |
| 文章详情 | `/knowledge/:slug` | 需登录 + VIP；长文阅读、目录、相关阅读 |
| 关于 | `/about` | 项目说明、技术路线、数据来源与致谢 |
| 登录 | `/login` | 账号密码 / 手机号或邮箱验证码；自动填充上次账号 |
| 注册 | `/register` | 手机号或邮箱验证码注册，注册后回登录页并带入账号 |
| 个人中心 | `/account` | 昵称、密码、会员状态与最近订单 |
| 会员中心 | `/vip` | 月/季/年三档、权益说明、模拟支付开通与续费 |
| 管理后台 | `/admin` | **独立入口**：管理员登录、仪表盘、15 个管理页 |

后台页面：仪表盘、用户管理、展项管理/编辑、知识管理/编辑、分类管理、部件管理、仿真记录、告警中心、媒体素材、机型参数、机位配置、系统设置。

## 3. 技术栈

| 层 | 选型 |
| --- | --- |
| 前端 | Vue 3.5（Composition API）、Vue Router 4、Vite 6、Element Plus 2.9、ECharts 5.6 |
| 三维 | Three.js 0.171（WebGLRenderer、CSS2DRenderer、OrbitControls、EffectComposer） |
| 后端 | Node.js 24、Express 4、mysql2/promise、JWT、bcryptjs、multer、helmet、morgan |
| 数据库 | MySQL 5.7+ / 8.x，utf8mb4，15 张业务表（含用户、验证码、VIP 订单） |
| 测试 | Vitest（仿真内核 9 用例）、Node 自检脚本、Chrome CDP 全路由巡检 |
| 部署 | 单进程 Express 托管 `client/dist`，静态资源 + `/api` 同源 |

前端不直接依赖后端 ORM：服务端把数据库行统一转换为 camelCase DTO，前端只面对稳定的 JSON 契约。

## 4. 快速开始

### 4.1 环境要求

- Node.js **24 LTS 或更高**（见 8.1 的 Windows 路径兼容说明）
- MySQL 5.7.19 及以上（项目在 5.7.19 上验证；8.x 同样可用）
- 现代浏览器（Chrome / Edge，需 WebGL 2）

### 4.2 初始化数据库

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS windhub DEFAULT CHARACTER SET utf8mb4;"
mysql -u root -p windhub < database/schema.sql
mysql -u root -p windhub < database/seed.sql
```

或使用脚本（读取根目录 `.env`）：

```bash
npm run db:init
```

### 4.3 配置环境变量

复制 `.env.example` 为 `.env`，按本机修改：

```ini
PORT=3210
NODE_ENV=development

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=你的密码
MYSQL_DATABASE=windhub

JWT_SECRET=请替换为随机长字符串
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://127.0.0.1:5173

UPLOAD_DIR=uploads
MAX_UPLOAD_MB=2
PUBLIC_RECORD_ENABLED=true
```

### 4.4 安装与开发

```bash
npm install
npm run dev        # 同时启动 Vite(5173) 与 API(3210)
```

- 前台展示：<http://127.0.0.1:5173>
- 管理员独立入口：<http://127.0.0.1:5173/admin>（前台页面不提供入口）
- API 健康检查：<http://127.0.0.1:3210/api/health>

### 4.5 生产构建与启动

```bash
npm run build      # 构建 client/dist
npm start          # NODE_ENV=production node server/index.js
```

打开 <http://127.0.0.1:3210>（前台展示）；管理员入口为 <http://127.0.0.1:3210/admin>。Express 会托管 `client/dist`，并对非 `/api` 路径回退到 `index.html`，支持前端 history 路由。

Windows 可直接双击 `start.bat`：自动检查依赖、构建产物并启动服务。

### 4.6 演示账号

| 入口 | 账号 | 密码 | 角色 |
| --- | --- | --- | --- |
| `/admin` | `admin` | `Wind@2027` | 超级管理员 |
| `/login` | `13800000002` | `Test@12345` | 普通用户（已开通月度 VIP） |

> 验证码登录为演示模式：接口会返回 `devCode`，登录页自动填入；不会真正发送短信或邮件。首次部署后请立即修改管理员密码，密码以 bcrypt 哈希存储。

普通用户注册即获得普通账号；机组解剖、仿真实验、知识库需要 VIP，未开通时会被引导到 `/vip`。VIP 支付为**预留的模拟通道**，确认支付后立即生效，不产生真实扣款。

## 5. 目录结构

```text
bf/
├─ client/                 # Vue 3 前端
│  ├─ src/
│  │  ├─ api/              # fetch 封装、公开/后台接口
│  │  ├─ components/
│  │  │  ├─ site/          # 导航、页脚、卡片、风场平面图
│  │  │  ├─ three/         # 首页风机、机组解剖
│  │  │  └─ WindFlowViewer.vue  # 旧版 5 MW 全流程三维封装
│  │  ├─ data/             # 旧版 7 环节 / 26 部件讲解数据
│  │  ├─ three/legacyWindFlow/  # 旧版 Three.js 场景、模型与能量流
│  │  ├─ router/           # 路由与前台用户 / 后台管理员双层守卫
│  │  ├─ stores/           # auth（管理员）与 user（普通用户）store
│  │  ├─ styles/           # base / site / immersive / admin / auth / legacy-flow
│  │  ├─ utils/            # 配色、格式化、封面映射、账号记忆
│  │  └─ views/            # site(15) + admin(16)
│  └─ vite.config.js
├─ server/                 # Express API
│  ├─ routes/              # public / auth / admin / user
│  ├─ middleware/          # 管理员 JWT、用户 JWT、可选鉴权
│  ├─ dto.js               # 数据库行 -> 前端 JSON
│  ├─ db.js                # 连接池
│  └─ app.js / index.js
├─ shared/simulation.js    # 前后端共用稳态仿真内核
├─ database/               # schema.sql + seed.sql
├─ tests/                  # Vitest
├─ scripts/                # 初始化、自检、CDP 巡检
├─ docs/                   # 架构、仿真、测试、论文提纲、截图
├─ uploads/                # 后台上传文件
├─ legacy/                 # 旧版原型（仅存档，不参与构建）
└─ start.bat
```

## 6. 仿真模型

仿真内核位于 `shared/simulation.js`，是纯函数，浏览器与 Node 共用，保证前台实验、后台记录与论文算例一致。

1. **风切变**：`v_hub = v_10 × (h_hub / 10)^α`，默认 `α = 0.14`。
2. **功率曲线**：对机型的分段功率曲线做线性插值，支持 3–25 m/s 区间与切出。
3. **Jensen 尾流**：沿来流方向判断上下游，`q = 1 − √(1 − C_t)`，`δ = q / (1 + k·x/D)²`；多上游尾流按 RSS 叠加并封顶 60%，默认 `k = 0.075`。
4. **推力系数**：按上游轮毂风速分档 `0.8 / 0.65 / 0.3 / 0.2`。
5. **场站汇总**：逐台有效风速 → 功率 → 线路负载率 → 全场功率、容量系数、等效满发小时。
6. **故障与降容**：支持单机停机/降出力、偏航误差、线路容量覆盖，并生成 `critical / warning / info` 告警。

标定结果（对应 `database/seed.sql` 的 3 条记录）：

| 工况 | 全场功率 | 容量系数 |
| --- | --- | --- |
| 9 m/s / 270° / T05 齿轮箱故障 | 17 456.99 kW | 89.07% |
| 7 m/s / 180° / 尾流对齐 | 10 529.95 kW | 53.72% |
| 11 m/s / 270° / C 线降容 6.5 MW | 19 600.00 kW | 100% |

## 7. API 一览

统一响应：

```json
{ "ok": true, "data": {}, "meta": {} }
```

| 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- |
| GET | `/api/health` | 否 | 健康检查 |
| GET | `/api/site/summary` | 否 | 首页汇总、默认仿真参数 |
| GET | `/api/site/settings` | 否 | 公开站点设置 |
| GET | `/api/site/parts` | 否 | 机组部件 |
| GET | `/api/site/models` | 否 | 机型 |
| GET | `/api/sites` | 否 | 机位 + 线路 + 机型 |
| GET | `/api/exhibits` | 否 | 展项列表（分类/搜索/分页） |
| GET | `/api/exhibits/:slug` | 否 | 展项详情 |
| GET | `/api/categories` | 否 | 分类 |
| GET | `/api/knowledge` | 否 | 文章列表 |
| GET | `/api/knowledge/:slug` | 否 | 文章详情 |
| POST | `/api/records` | 可选 | 保存仿真记录（受开关限制） |
| POST | `/api/user/send-code` | 否 | 发送手机号/邮箱验证码（演示返回 `devCode`） |
| POST | `/api/user/register` | 否 | 验证码注册 |
| POST | `/api/user/login/password` | 否 | 账号密码登录 |
| POST | `/api/user/login/code` | 否 | 验证码登录（未注册自动创建） |
| GET | `/api/user/me` | 用户 | 当前用户 |
| PATCH | `/api/user/profile` | 用户 | 修改昵称/头像 |
| POST | `/api/user/password` | 用户 | 修改或设置密码 |
| GET | `/api/user/vip/plans` | 用户 | VIP 套餐、权益与当前状态 |
| GET/POST | `/api/user/vip/orders` | 用户 | 订单列表 / 创建订单 |
| POST | `/api/user/vip/orders/:orderNo/pay` | 用户 | 模拟支付并开通/续费 |
| POST | `/api/auth/login` | 否 | 管理员登录，返回管理员 JWT |
| GET | `/api/auth/me` | 管理员 | 当前管理员 |
| POST | `/api/auth/logout` | 管理员 | 退出 |
| GET | `/api/admin/dashboard` | 是 | 仪表盘统计与趋势（含注册用户/会员数） |
| GET/PATCH | `/api/admin/users` | 是 | 用户列表、详情、昵称/状态/VIP 管理 |
| CRUD | `/api/admin/exhibits` | 是 | 展项管理 |
| CRUD | `/api/admin/articles` | 是 | 知识管理 |
| CRUD | `/api/admin/categories` | 是 | 分类管理 |
| CRUD | `/api/admin/parts` | 是 | 部件管理 |
| CRUD | `/api/admin/models` | 是 | 机型管理 |
| GET/PUT | `/api/admin/sites` | 是 | 机位配置 |
| GET/DELETE | `/api/admin/records` | 是 | 仿真记录 |
| GET/PATCH | `/api/admin/alarms` | 是 | 告警处理 |
| GET/POST/DELETE | `/api/admin/media` | 是 | 媒体素材 |
| GET/PUT | `/api/admin/settings` | 是 | 站点设置 |
| POST | `/api/admin/upload` | 是 | 图片上传（≤2 MB） |

鉴权头：`Authorization: Bearer <token>`。

## 8. 测试与验收

```bash
npm test                 # 仿真内核 9 个单元测试
npm run build            # 生产构建
node scripts/check.mjs   # 数据库 + 构建 + 接口 + 鉴权 + 标定自检
```

`scripts/check.mjs` 覆盖 7 组检查：构建产物、种子数据、健康检查、首页汇总、内容接口、后台登录、仿真标定。全部通过会输出 `全部 7 项通过。`

页面巡检（需本机 Chrome）：

```bash
node scripts/cdp-check.mjs            # 前台 14 页 + 后台 14 页截图与 console 检查
ONLY=scene,anatomy node scripts/cdp-check.mjs
```

截图输出到 `docs/screenshots/`，报告为 `report.json`。

### 8.1 Windows 路径兼容说明（重要）

在部分 Windows 环境中，Node 22 于含中文、空格或较长路径的项目目录下会发生启动崩溃（`0xC0000005`）。本项目已验证：

- 使用 **Node 24** 可正常运行；
- 或将项目放到短英文路径（如 `C:\windhub`）再用 Node 22；
- `start.bat` 会优先使用 `D:\SW_Package\node24\node-v24.24.0-win-x64`（若存在），否则使用系统 `node`。

### 8.2 MySQL 5.7 兼容

`scripts/init-db.mjs` 会在建库时探测排序规则：MySQL 5.7 不支持 `utf8mb4_0900_ai_ci` 时自动回退到 `utf8mb4_unicode_ci`。手工导入 `schema.sql` 时如报排序规则错误，把文件头部的 `utf8mb4_0900_ai_ci` 替换为 `utf8mb4_unicode_ci`。

## 9. 设计说明

- **色彩**：深墨绿黑底 + 薄荷青主色（`#5eead4`），警示橙、信息蓝、线路紫作为语义色；后台沿用同一套 token。
- **字体**：中文使用系统黑体栈，英文/数字使用等宽字体，强调“仪表 / 工程图纸”气质。
- **首页**：全屏三维风机 + 五段叙事（风、机、场、网、碳），滚动进入内容。
- **三维风场**：整页沿用旧版浅色舞台与 5.0 MW 机组模型，顶部由新站导航衔接；旧的 7 环节栏、右侧运行 HUD 与底部拆解工具条保留，CSS 以 `.legacy-flow-page` 作用域隔离，不污染深色站点。
- **机组解剖 / 仿真实验**：深色沉浸式布局；解剖页三栏（部件索引 / 3D 样机 / 参数详情），3D 画布绝对定位填满中栏；实验页左控右图，移动端转为上下布局。
- **账户体系**：普通用户与管理员使用两套独立的 JWT 和 localStorage key（`windhub_user_*` / `windhub_admin_*`）；前台固定展示登录/注册/个人中心，后台固定从 `/admin` 进入，互不暴露入口。
- **会员门禁**：解剖、实验、知识库在路由层做“登录 + VIP”双重校验；未登录回登录页，未开通去会员中心，登录后回到原页面。
- **后台**：与前台一致的深色控制台，左侧分组导航，表格 + 抽屉表单；用户管理支持搜索、启停、赠时与清空会员。

## 10. 数据与素材说明

- 机组、机位、功率曲线、部件参数均为教学示例数据，不对应真实商业机型；
- 展项与文章为原创科普内容，引用数据尽量给出量级与来源背景，不构成工程依据；
- 三维模型由 Three.js 基础几何体程序化生成，未使用外部模型文件；
- 截图中的图表由 ECharts 实时渲染。

## 11. 毕业设计文档

- [`docs/architecture.md`](docs/architecture.md)：系统架构、模块划分、数据流、部署拓扑
- [`docs/simulation.md`](docs/simulation.md)：仿真模型推导、参数标定、误差与边界
- [`docs/testing.md`](docs/testing.md)：测试策略、用例、巡检结果与验收清单
- [`docs/thesis-outline.md`](docs/thesis-outline.md)：论文提纲与图表对应关系
- [`docs/screenshots/`](docs/screenshots/)：全站页面截图

## 12. 常见问题

**Q：接口返回 426 Upgrade Required？**
说明端口被其他 WebSocket 服务占用（本机曾出现 SnowLuma 占用 3001）。项目已改用 `3210`，请确认 `.env` 的 `PORT=3210`、`client/vite.config.js` 的 proxy 指向 `3210`，然后重启 `npm run dev`；不要直接访问被占用的 3001。

**Q：页面能打开但接口 404/HTML？**
确认访问的是 `http://127.0.0.1:3210`（生产）或 Vite 代理的 5173；所有接口都以 `/api` 开头，前端 `api/http.js` 会自动补前缀。

**Q：三维页提示 WebGL 不可用？**
先检查浏览器是否禁用硬件加速；无 GPU 的远程桌面可开启软件渲染。项目会在 WebGL 创建失败时给出降级提示，但机组数据面板仍可用。

**Q：后台登录 401？**
管理员 JWT 默认 8 小时过期；清除 localStorage 中的 `windhub_admin_token` 后重新登录。普通用户 token 为 30 天，key 是 `windhub_user_token`。确认 `.env` 的 `JWT_SECRET` 未在运行中被修改。

**Q：上传图片失败？**
默认限制 2 MB、仅图片类型，文件写入 `uploads/`；检查目录写权限与 `MAX_UPLOAD_MB`。

## 13. GitHub Pages 静态展示

仓库已包含 `.github/workflows/deploy-pages.yml`。把代码推送到 `main` 或 `master` 后，Actions 会自动安装依赖、构建 `client/dist` 并发布到 GitHub Pages。首次发布前，在仓库的 **Settings → Pages → Source** 中选择 **GitHub Actions**。

项目仓库为 `https://github.com/<用户名>/<仓库名>` 时，页面地址为 `https://<用户名>.github.io/<仓库名>/`。工作流会自动计算仓库子路径，站内路由刷新也会通过 `404.html` 恢复。

GitHub Pages 构建启用了静态演示数据，因此首页、展览馆、知识库、三维风场、机组解剖和仿真实验可以直接浏览。Express、MySQL、登录、后台管理和数据写入接口需要按第 4 节在本地或服务器运行，GitHub Pages 本身不执行后端程序。

### 13.1 将 GitHub Pages 连接到线上数据库 API

GitHub Pages 不能运行 Node.js 或直接连接 MySQL。需要把项目根目录中的 Express 服务部署到一台支持 Node.js 的服务器或云平台，并把 MySQL 配置为该服务的环境变量。部署服务时至少设置 `PORT`、`MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_USER`、`MYSQL_PASSWORD`、`MYSQL_DATABASE`、`JWT_SECRET` 和 `CORS_ORIGIN=https://windhub.bond`，启动命令使用 `npm start`。仓库提供的 `Dockerfile` 可直接用于容器部署。

后端上线并确认 `https://你的后端域名/api/health` 返回 `ok: true` 后，在 GitHub 仓库的 **Settings → Secrets and variables → Actions → Variables** 中添加：

```text
VITE_STATIC_DEMO=false
VITE_API_BASE_URL=https://你的后端域名
```

之后重新运行 Pages 工作流，登录、发送验证码、注册、后台管理以及数据库内容才会从线上 API 读取。不要把 MySQL 密码或 JWT 密钥写进前端代码、GitHub Pages 文件或 `VITE_*` 变量。

---

© 2027 届本科毕业设计 · 风枢 WindHub。代码仅用于教学与答辩演示。

