# WindHub 测试与验收报告

## 1. 测试策略

采用“内核单元测试 + 接口自检 + 全路由浏览器巡检 + 人工视觉检查”四层：

| 层级 | 工具 | 目标 | 频率 |
| --- | --- | --- | --- |
| 单元 | Vitest | 仿真公式、边界、故障与告警 | 每次改动内核 |
| 集成 | `scripts/check.mjs` | 数据库、构建产物、公开接口、鉴权、标定 | 每次交付 |
| 端到端 | `scripts/cdp-check.mjs`（Chrome DevTools Protocol） | 28 个路由可打开、无 console error、无 4xx/5xx、截图 | 每次 UI 改动 |
| 视觉 | 人工查看截图 | 布局、遮挡、文字溢出、三维取景 | 每次页面改动 |

## 2. 单元测试

```bash
npm test
```

当前 `tests/simulation.test.js` 共 9 个用例：

| # | 用例 | 断言要点 |
| --- | --- | --- |
| 1 | 风切变 | `hubWindSpeed(9,80)=12.04` |
| 2 | 推力系数 | 9 m/s 对应 0.65 |
| 3 | 来流向量 | 270° → (1,0)，180° → (0,-1) |
| 4 | 功率曲线插值 | 分段点之间线性、额定封顶 |
| 5 | 单尾流 | T02 对 T01 的损失 0.0945 |
| 6 | 多尾流 RSS | T03 = 0.1127 |
| 7 | 有效风速 | 逐台递减 |
| 8 | 场站汇总 | `farmPower = Σ turbine.power`，`energyKwh = farmPower/6` |
| 9 | 故障与降容 | T05 故障停机、C 线降容触发 critical 告警 |

最近一次结果：`Test Files 1 passed (1) / Tests 9 passed (9)`。

## 3. 集成自检

```bash
npm run build
node scripts/check.mjs
```

`check.mjs` 的 7 组检查：

1. `client/dist/index.html` 与 `assets` 存在；
2. MySQL 连接成功，`exhibit / knowledge_article / turbine_site / turbine_model` 数量符合种子；
3. `GET /api/health` 返回 200；
4. `GET /api/site/summary` 返回 9 台机组、19.6 MW；
5. 展项、知识、机位接口数量正确；
6. `admin / Wind@2027` 登录成功，携带 JWT 访问仪表盘成功；
7. 用真实数据库数据复现种子记录 1：全场 17 456.99 kW、T02 尾流 9.45%、T05 停机、T09 3 456.99 kW。

最近一次结果：`全部 7 项通过。`

## 4. 全路由巡检

```bash
node scripts/cdp-check.mjs
```

脚本启动 headless Chrome（SwiftShader 软件 WebGL），逐页：

- 监听 `Runtime.consoleAPICalled` 与 `Runtime.exceptionThrown`；
- 检查 `Network.responseReceived` 中 4xx/5xx；
- 等待 `networkIdle` 后截取 1440×1000 PNG；
- 输出 `docs/screenshots/report.json`。

覆盖路由：

| 站点（14） | 后台（14） |
| --- | --- |
| `/` | `/admin/login` |
| `/scene` | `/admin`（仪表盘） |
| `/exhibition` | `/admin/users` |
| `/exhibition/:slug` | `/admin/exhibits` |
| `/about` | `/admin/exhibits/new` |
| `/login` | `/admin/articles` |
| `/register` | `/admin/articles/new` |
| `/anatomy`（用户 + VIP） | `/admin/categories` |
| `/lab`（用户 + VIP） | `/admin/parts` |
| `/knowledge`（用户 + VIP） | `/admin/records` |
| `/knowledge/:slug`（用户 + VIP） | `/admin/alarms` |
| `/account`（用户） | `/admin/media` |
| `/vip`（用户） | `/admin/models` |
| `/not-found`（404 兜底） | `/admin/sites` |
| — | `/admin/settings` |

巡检脚本会先以普通 VIP 用户登录，再以管理员登录，分别验证前台会员页与后台隔离。最近一次巡检：28 个路由全部打开成功，无 console error，无异常请求。截图位于 `docs/screenshots/`。

### 4.1 三维页专项

- `/scene`：旧版 5.0 MW 全流程三维展项已接入；7 环节、26 部件、拆解/透视/能量流、右侧运行 HUD 与功率曲线均渲染；页面浅色舞台与深色新站导航可正常衔接。
- `/anatomy`：10 个部件、30 draw calls、5 464 triangles；相机完整容纳塔筒、机舱与叶轮；点击部件可聚焦。
- 首页 3D 风机在 1440×1000 下位于右侧，不遮挡主标题。

### 4.2 用户与会员链路

| 场景 | 步骤 | 期望 |
| --- | --- | --- |
| 手机号注册 | 获取验证码（演示回填）→ 设置密码/昵称 → 注册 | 创建账号，跳登录页并自动带入手机号 |
| 邮箱注册 | 切换邮箱 → 验证码 → 注册 | 邮箱归一化为小写，重复注册被拒绝 |
| 密码登录 | 输入账号密码 | 返回用户 JWT，记录 `last_login_method=password` |
| 验证码登录 | 输入手机号/邮箱 + 验证码 | 已注册直接登录；未注册自动创建普通账号 |
| 登录自动填充 | 登录/注册成功后退出 → 再进登录页 | 账号、登录渠道自动回填 |
| 非会员门禁 | 普通账号访问 `/anatomy`、`/lab`、`/knowledge` | 跳转 `/vip?need=1`，展示“该板块仅会员” |
| 未登录门禁 | 清除用户 token 后访问上述页面 | 跳转 `/login?redirect=...`，登录后回到原页 |
| VIP 开通 | 会员中心选套餐 → 模拟支付 | 订单 `paid`，`vip_level/vip_expire_at` 生效 |
| 后台用户管理 | 搜索用户 → 改昵称/状态/VIP 天数 | 前台刷新后生效；禁用后无法登录 |
| 后台隔离 | 普通用户 token 调 `/api/admin/*` | 401，不能进入后台 |

演示账号：`13800000002 / Test@12345`（已开通 30 天 VIP）；管理员：`admin / Wind@2027`。

### 4.3 已知限制

- headless 环境使用软件 WebGL，帧率低于真实 GPU，截图仅用于布局验证；
- 移动端仅做基础响应式（≤900 px 隐藏部分面板），未做独立 App 适配；
- 上传与富文本编辑仅覆盖图片与纯文本/HTML，未接对象存储。

## 5. 验收清单（对应策划 P0）

| 编号 | 验收项 | 结果 | 证据 |
| --- | --- | --- | --- |
| P0-1 | 站点可在本机一键启动 | ✅ | `start.bat` / `npm start`，3210 健康检查 |
| P0-2 | 首页三维风机与五段叙事 | ✅ | `docs/screenshots/home.png` |
| P0-3 | 三维风场沿用旧版 5 MW 全流程（7 环节 / 26 部件） | ✅ | `scene.png` / `scene-stage.png` |
| P0-4 | 机组解剖复用三维风场同款 5.0 MW 机组，10 部件点选/聚焦 | ✅ | `anatomy.png` |
| P0-5 | 仿真实验 6 组预设、实时复算、保存记录 | ✅ | `lab.png`、`/api/records` |
| P0-6 | 科普展览分类/搜索/详情 | ✅ | `exhibition.png`、`exhibit-detail.png` |
| P0-7 | 知识库列表/详情 | ✅ | `knowledge.png`、`article-detail.png` |
| P0-8 | 独立管理员入口与 15 个管理页 | ✅ | `/admin`、`admin-*.png` |
| P0-9 | 仿真结果与种子记录一致 | ✅ | 9 单测 + 7 自检 |
| P0-10 | 数据库可重建、种子完整 | ✅ | `npm run db:init` |
| P0-11 | 生产构建可部署 | ✅ | `client/dist` + Express 静态托管 |
| P0-12 | 文档与截图齐全 | ✅ | `docs/` |

## 6. 复现步骤

```bash
# 1. 安装
npm install

# 2. 初始化数据库（确保 MySQL 已启动）
npm run db:init

# 3. 单元测试
npm test

# 4. 构建
npm run build

# 5. 启动
npm start

# 6. 自检
node scripts/check.mjs

# 7. 页面巡检（需 Chrome）
node scripts/cdp-check.mjs
```

## 7. 缺陷记录（已修复）

| 现象 | 根因 | 修复 |
| --- | --- | --- |
| 所有接口请求返回 HTML，提示 HTTP 200 | `http.js` 用相对路径请求未加 `/api` 前缀，被 SPA 回退接管 | 自动补 `/api` |
| `/scene` 误报 WebGL 不可用 | CSS2D 标签 `item.label.element` 为空，异常被 catch 归因 | 改用 `item.label.classList` |
| `/anatomy` 空白 | 三栏 grid 行高为 0，canvas 高度 0 | `grid-template-rows:minmax(0,1fr)` + canvas 绝对定位 |
| 三维页右侧面板遮住机组 | 3D host 与面板重叠 | host 右侧预留 380 px，响应式调整 |
| 底部提示与控件重叠 | 绝对定位同一 bottom | 分层 112/138 px |
| 后台图表/表格溢出 | 容器高度与 `min-width` | 调整 grid 与 `overflow:auto` |
| 旧版三维页浅色样式污染全站 | 旧 CSS 含 `:root`、`.flow-page` 等全局选择器 | PostCSS 作用域到 `.legacy-flow-page`，旧变量单独打包 |


