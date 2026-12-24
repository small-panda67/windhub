# WindHub 仿真模型说明

## 1. 目标与边界

仿真器回答三个问题：

1. 给定参考风速、风向与机组状态，每台机组发多少功率？
2. 上游机组对下游机组的尾流影响有多大？
3. 集电线路是否过载，是否应产生告警？

它是**稳态、分钟级、工程近似**模型，不是 CFD，也不是电气暂态模型。适用边界：

- 风速 0–60 m/s，风向 0–360°；
- 9 台水平轴、三叶片、上风向机组；
- 忽略地形起伏、湍流强度、温度分层、叶片动态与电网潮流；
- 尾流采用 Jensen 简化模型，适合教学演示与方案对比，不用于微观选址最终设计。

## 2. 输入与输出

### 2.1 输入

| 字段 | 含义 | 单位 |
| --- | --- | --- |
| `windSpeed` | 10 m 高度参考风速 | m/s |
| `windDir` | 来向（270° = 西风） | ° |
| `sites[]` | 机位：`code,x,z,lineId,modelId,hubHeight,enabled` | m |
| `models[]` | 机型：额定功率、风轮直径、轮毂高度、切入/额定/切出风速、功率曲线 | — |
| `turbineOverrides` | 单机覆盖：`enabled,faultCode,yawError` | — |
| `lineCapacityOverride` | 线路容量覆盖，如 `{C:6500}` | kW |
| `airDensity` | 空气密度 | kg/m³ |
| `alpha` | 风切变指数 | — |

### 2.2 输出

```js
{
  windSpeed, windDir, airDensity, alpha,
  avgWind, farmPower, capacityFactor, totalCapacity, energyKwh,
  turbines: [{ siteId, hubWind, wakeLoss, effectiveWind, rpm, power, state }],
  lines:    [{ id, power, capacity, loadRate, level }],
  wakes:    [{ to, from, loss }],
  alarms:   [{ level, type, target, message }]
}
```

`energyKwh = farmPower / 6`：把稳态功率按 10 分钟折算为电量，用于“等效满发小时”类指标的快速估算。

## 3. 模型推导

### 3.1 风切变

$$
v_{hub} = v_{10}\left(\frac{h_{hub}}{10}\right)^{\alpha}
$$

默认 $\alpha=0.14$（陆上中性大气常用值）。示例：$v_{10}=9$ m/s、$h=80$ m，则 $v_{hub}=12.04$ m/s；$h=110$ m 时约 12.93 m/s。

### 3.2 功率曲线

机型功率曲线为 `[[v, P], ...]` 分段点，按风速线性插值：

$$
P(v)=P_i+\frac{v-v_i}{v_{i+1}-v_i}(P_{i+1}-P_i)
$$

并做三重约束：

- $v < v_{cutin}$：$P=0$；
- $v \ge v_{cutout}$：停机；
- $P \le P_{rated}$。

### 3.3 尾流（Jensen）

对下游机组 $j$，遍历所有上游机组 $i$：

1. 来流单位向量 $\vec{u}=(-\sin\theta,\cos\theta)$，其中 $\theta$ 为来向角；
2. 沿流向距离 $x=(\vec{r}_j-\vec{r}_i)\cdot\vec{u}$，仅 $x>0$ 为上游；
3. 横向距离 $c=|(\vec{r}_j-\vec{r}_i)\times\vec{u}|$；
4. 尾流半径 $R_w=R+kx$，$k=0.075$；
5. 若 $c \ge R_w$，无尾流；
6. 速度亏损：

$$
\delta_i=\frac{1-\sqrt{1-C_t}}{\left(1+\frac{kx}{D}\right)^2}
$$

7. 多上游按均方根叠加并封顶：

$$
\delta=\min\left(0.6,\sqrt{\sum_i \delta_i^2}\right)
$$

8. 有效风速 $v_{eff}=v_{hub}(1-\delta)$。

推力系数 $C_t$ 按上游轮毂风速分档：

| 风速区间 | $C_t$ |
| --- | --- |
| < 3 m/s | 0 |
| 3–9 m/s | 0.8 |
| 9–11 m/s | 0.65 |
| 11–13 m/s | 0.3 |
| ≥ 13 m/s | 0.2 |

### 3.4 机组状态

| 状态 | 条件 | 功率 | 转速 |
| --- | --- | --- | --- |
| `offline` | `enabled=false` | 0 | 0 |
| `fault` | 注入故障码 | 0 | 0 |
| `idle` | $v_{hub}<v_{cutin}$ | 0 | 按比例 |
| `stopped` | $v_{hub}\ge v_{cutout}$ | 0 | 0 |
| `running` | 正常发电 | 曲线插值 | 按有效风速/额定风速比例 |
| `rated` | $P/P_{rated}\ge 99.5\%$ | 额定 | 额定 |

### 3.5 集电线路

$$
\text{loadRate}=\frac{\sum_{k\in line}P_k}{C_{line}}
$$

- `overload`：≥ 100%
- `heavy`：≥ 95%
- `normal`：< 95%

线路容量可被 `lineCapacityOverride` 覆盖，用于“降容/扩容”实验。

### 3.6 告警规则

| 类型 | 级别 | 触发 |
| --- | --- | --- |
| `line-overload` | critical | 线路负载率 ≥ 100% |
| `wake` | warning | 全场最大尾流损失 ≥ 30% |
| `turbine-fault` | warning | 任一机组注入故障 |
| `wind-high` | info | 参考风速 ≥ 18 m/s |
| `full-power` | info | 全场功率 ≥ 额定 99% |

## 4. 参数标定

标定数据来自 `database/seed.sql` 的 3 条记录，反推 $k$、$C_t$ 与功率曲线：

### 4.1 9 m/s / 270° / T05 齿轮箱故障

- 三列机组沿 x 方向排布，270° 西风沿 +x 吹；
- 同列间距 420 m，风轮直径 100 m；
- 观测：T02 尾流 9.45%，T03 叠加 T01/T02 后 11.27%；
- 由 $\delta=q/(1+kx/D)^2$、$q=1-\sqrt{1-C_t}$ 反推：
  - $x=420$ m 时 $\delta=0.0945$；
  - 取 $C_t=0.65$，$q=0.408$，解得 $k\approx0.075$；
  - $x=840$ m 时单尾流 $\delta\approx0.0615$，与 T03 的 RSS 结果 0.1127 一致。

### 4.2 7 m/s / 180° / 尾流对齐

- 南风沿 −z 吹，三行机组前后对齐；
- 下游机组尾流损失显著，全场 10 529.95 kW，CF 53.72%；
- 用于验证“低风速 + 正对尾流”工况。

### 4.3 11 m/s / 270° / C 线降容

- 全场 19 600 kW 满发；
- C 线容量降至 6 500 kW，负载率 116.9%，触发 critical 告警；
- 用于验证线路过载与降容逻辑。

### 4.4 单元测试锚点

`tests/simulation.test.js` 把上述关键值固化为断言：

- `hubWindSpeed(9,80)=12.04`
- `thrustCoefficient(9)=0.65`
- `windVector(270)=(1,0)`
- T02 尾流 `0.0945`，T03 `0.1127`
- 全场 `17456.99 kW`，T09 `3456.99 kW`
- `energyKwh = farmPower / 6`

## 5. 误差与局限

| 来源 | 影响 | 处理 |
| --- | --- | --- |
| Jensen 模型忽略湍流扩散 | 远场尾流偏乐观 | 封顶 60%，并在文档中声明 |
| 线性功率曲线 | 额定段附近误差 | 用机型实测分段点，增加插值密度 |
| 单点风速代表全场 | 地形/粗糙度差异 | 机位可单独配置轮毂高度，后续可扩展分区风资源 |
| 未考虑电气损耗 | 上网功率偏高 | 集电线路仅做容量校核，不建模线损 |
| 10 分钟稳态 | 无法反映阵风/启停 | 定位为“稳态快照”，动态过程留给后续工作 |

## 6. 复现方式

```bash
npm test
node scripts/verify-sim.mjs
```

或在浏览器打开 `/lab`，选择“标准工况”“低风速”“额定满发”“齿轮箱故障”“线路降容”“切出风速”预设，观察全场功率、尾流柱状图与线路负载率。

## 7. 后续可扩展方向

1. 用 CCWE / Frandsen 模型替换 Jensen，加入湍流强度；
2. 从 ERA5 或测风塔导入时序，做 8760 小时发电量模拟；
3. 加入集电线路潮流与线损；
4. 用 Web Worker 把大规模机组仿真移出主线程；
5. 将仿真参数与结果版本化，支持论文复算。
