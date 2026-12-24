# WindHub 系统架构说明

## 1. 总体结构

WindHub 采用“前后端分离开发、同源部署”的单体架构：Vue 3 单页应用负责展示与交互，Express 提供 JSON API，MySQL 持久化内容与仿真记录；三维与仿真在浏览器端完成，服务端只负责数据与鉴权。

```text
┌──────────────────────────────────────────────────────────────┐
│                       浏览器（Chrome / Edge）                 │
│                                                              │
│  Vue 3 + Vue Router + Element Plus                           │
│  ├─ 站点端 site/：首页 / 三维 / 解剖 / 实验 / 展览 / 知识 / 关于 │
│  ├─ 后台 admin/：仪表盘 / 内容 / 机型 / 机位 / 告警 / 设置       │
│  ├─ Three.js：TurbineHero / WindFlowViewer / TurbineAnatomy  │
│  └─ ECharts：趋势、负载、尾流、功率曲线                         │
│                                                              │
│  shared/simulation.js（纯函数，与 Node 共用）                  │
└───────────────┬──────────────────────────────────────────────┘
                │ HTTPS / JSON + JWT
┌───────────────▼──────────────────────────────────────────────┐
│                    Express 4（Node 24）                       │
│  helmet / cors / morgan / express.json / static(client/dist)  │
│                                                              │
│  routes/public.js   —— 公开内容、汇总、机位、记录               │
│  routes/auth.js     —— 登录、当前用户、退出                     │
│  routes/admin.js    —— 后台 CRUD、上传、告警、设置              │
│  middleware/auth.js —— JWT 校验                                 │
│  middleware/optional-auth.js —— 公开记录接口的可选身份          │
│  dto.js             —— 行 → camelCase JSON                     │
└───────────────┬──────────────────────────────────────────────┘
                │ mysql2/promise 连接池
┌───────────────▼──────────────────────────────────────────────┐
│                         MySQL 5.7+                            │
│  admin / category / exhibit / knowledge_article                │
│  turbine_model / turbine_site / turbine_part                   │
│  simulation_record / alarm / media_asset / site_setting        │
└──────────────────────────────────────────────────────────────┘
```

## 2. 前端分层

| 层 | 目录 | 职责 |
| --- | --- | --- |
| 入口 | `client/src/main.js` | 创建应用、注册 Router、挂载 Element Plus |
| 路由 | `client/src/router/index.js` | 站点/后台路由、标题、`meta.immersive`、登录守卫 |
| 页面 | `client/src/views/site`、`views/admin` | 页面级组合与数据加载 |
| 组件 | `components/site`、`components/three` | 可复用 UI、三维场景、图表 |
| 接口 | `api/http.js`、`api/index.js` | fetch 封装、错误归一化、token 注入 |
| 状态 | `stores/auth.js` | token 与管理员信息（localStorage 持久化） |
| 样式 | `styles/base.css` 等 | 设计 token、站点、沉浸式、后台四套样式 |
| 工具 | `utils/visual.js` | 分类配色、封面、格式化 |

### 2.1 路由与布局

- 站点页使用 `SiteNav + <RouterView> + SiteFooter`；
- `meta.immersive` 为真的页面（三维、解剖、实验）隐藏页脚，使用全屏工作区；
- 后台使用 `AdminLayout` 嵌套路由，`meta.requiresAuth` 触发守卫；
- 404 兜底路由。

### 2.2 数据获取

`api/http.js` 统一处理：

1. 自动补 `/api` 前缀（避免 Vite 代理与生产同源差异）；
2. 注入 `Authorization: Bearer`；
3. 解析 `{ ok, data, meta }`，失败抛出带 `status` 的 `ApiError`；
4. 401 时清除本地 token 并跳转登录。

## 3. 后端分层

| 文件 | 职责 |
| --- | --- |
| `server/index.js` | 读取配置、启动 HTTP、优雅退出 |
| `server/app.js` | 中间件、路由挂载、静态资源、SPA 回退、错误处理 |
| `server/config.js` | 环境变量与默认值 |
| `server/db.js` | 连接池、`query/one/insert/update` 辅助 |
| `server/dto.js` | 数据库行到前端 DTO（含 JSON 字段解析） |
| `server/routes/public.js` | 公开读接口、记录写入 |
| `server/routes/auth.js` | 管理员登录、me、logout |
| `server/routes/user.js` | 普通用户验证码/密码登录、资料、VIP、订单 |
| `server/routes/admin.js` | 后台资源 CRUD、上传、统计、用户管理 |
| `server/upload.js` | multer 磁盘存储、类型/大小限制 |

### 3.1 鉴权

- 登录成功签发 JWT，载荷包含管理员 id、用户名、角色；
- `auth` 中间件校验签名与过期时间，挂载 `req.admin`；
- 后台路由统一 `router.use(auth)`；
- 公开记录接口使用 `optionalAuth`：未登录也可保存匿名记录（受 `PUBLIC_RECORD_ENABLED` 控制）。

普通用户体系独立于管理员：

- `/api/user/*` 使用 `middleware/user-auth.js`，JWT `scope='user'`，30 天有效，挂载 `req.user`；
- 管理员 JWT `scope='admin'`，`middleware/auth.js` 会拒绝用户 token 进入 `/api/admin/*`；
- 前端 `userTokenStore` 与 `adminTokenStore` 使用不同的 localStorage key，401 只清理对应身份；
- 验证码以 bcrypt 哈希落库，5 分钟有效，60 秒发送频控；演示环境在响应中返回 `devCode`，不会真正发短信/邮件；
- VIP 门禁同时存在于前端路由（`meta.requiresUser / requiresVip`）与服务端受保护接口，订单支付为预留的模拟通道。

### 3.2 统一响应与错误

```js
// 成功
res.json({ ok: true, data, meta? })
// 失败
res.status(code).json({ ok: false, error: { code, message } })
```

`app.js` 末尾的错误处理中间件会把未知异常收敛为 500，开发环境附带堆栈。

## 4. 数据流

### 4.1 内容读取

```text
页面 onMounted
  → api.getExhibits(params)
  → GET /api/exhibits?...
  → public.js 查询 MySQL（分类、分页、搜索）
  → dto.js 规范化
  → { ok, data, meta }
  → 页面渲染卡片/详情
```

### 4.2 仿真实验

```text
LabPage 表单
  → 本地调用 shared/simulation.js:simulateFarm(input)
  → 立即得到 turbines / lines / wakes / alarms / farmPower
  → ECharts 与 FarmMap 渲染
  → 用户点击“保存记录”
  → POST /api/records（可选 JWT）
  → 服务端再次调用同一 simulateFarm 复核
  → 写入 simulation_record + alarm
```

服务端复核保证记录不可被前端伪造；前后端同源算法也保证结果一致。

### 4.3 三维场景

`/scene` 保留旧版“风力发电全流程”三维展项，不重新建模：

```text
LegacyScenePage
  → 读取内置 legacy-wind-flow.json（7 stages / 26 parts / 5 MW 参数）
  → WindFlowViewer 封装旧版 WindFlowViewer 类
  → 旧版 Three.js 场景：风机、山体、升压站、能量流、粒子
  → 环节切换 / 部件点选 / 拆解 / 透视 / 标签 / 风速联调
  → 旧版 CSS 经 PostCSS 作用域化为 .legacy-flow-page，避免污染新站
```

旧版页面是浅色舞台，顶部由新站深色导航承接；机组解剖与仿真实验仍使用新版深色界面，但解剖页直接复用旧版同一台 5.0 MW / 120 m 机组几何（`TurbineAnatomy.vue` 调用 `legacyWindFlow/turbine.js`），只保留 10 个教学部件的选中映射。三维对象只负责“可视化”，机组解剖与仿真实验的数值仍来自统一仿真内核。

## 5. 数据库设计

15 张表，核心关系：

```text
category 1 ── n exhibit
category 1 ── n knowledge_article
turbine_model 1 ── n turbine_site
turbine_model 1 ── n turbine_part
simulation_record 1 ── n alarm
admin 1 ── n simulation_record
user_account 1 ── n user_vip_order
user_account 1 ── n user_verification_code（按 target 关联）
```

关键字段：

- `exhibit.cover_key / palette / category_id / status / sort_order`
- `knowledge_article.content`（Markdown/HTML 长文）
- `turbine_model.power_curve`（JSON 数组）
- `turbine_site.x_m / z_m / line_code / model_id / enabled`
- `simulation_record.params / result`（JSON，保存输入与完整结果）
- `alarm.level / type / target / status / record_id`
- `site_setting.key / value`（站点文案与默认仿真参数）
- `user_account.phone / email / password_hash / vip_level / vip_expire_at / status / last_login_method`
- `user_verification_code.target / channel / purpose / code_hash / expires_at / attempts`
- `user_vip_order.order_no / plan_code / amount / months / status / paid_at`

## 6. 部署拓扑

### 6.1 开发

```text
浏览器 :5173  →  Vite dev server  →  proxy /api  →  Express :3210  →  MySQL :3306
```

### 6.2 生产

```text
浏览器 :3210  →  Express（静态 dist + API）  →  MySQL :3306
```

单进程部署，适合答辩演示与单机服务器；如需横向扩展，可把 `client/dist` 交给 Nginx，API 独立部署，并保持 `/api` 同源或配置 CORS。

## 7. 关键设计决策

| 决策 | 原因 |
| --- | --- |
| 仿真内核放 `shared/` | 前后端同源，避免“前端演示值”和“后端记录值”不一致 |
| 前端不引入 Pinia | 仅需一个 auth 状态，轻量 store 足够，减少依赖 |
| ECharts 按需引入 | 控制首屏体积，只注册折线/柱状/饼图所需模块 |
| Three.js 程序化建模 | 无外部 glTF 资源，部署简单，尺寸可随机型参数变化 |
| Express 托管 dist | 单命令启动，答辩现场少一个进程 |
| JSON 保存仿真输入/结果 | 便于复算、审计与论文取数，不必为每次实验建宽表 |

## 8. 安全与边界

- 密码 bcrypt 哈希，登录失败不区分“用户不存在/密码错误”；
- JWT 密钥来自环境变量，代码中不写死生产密钥；
- helmet 设置基础安全头，CORS 白名单来自配置；
- 上传限制类型与大小，文件名随机化；
- SQL 全部参数化，禁止字符串拼接；
- 公开记录接口可通过 `PUBLIC_RECORD_ENABLED=false` 关闭；
- 本项目为教学演示，未实现 CSRF、双因素、审计日志等生产级能力。

