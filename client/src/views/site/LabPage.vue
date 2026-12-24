<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import {
  Activity, AlertTriangle, Compass, FlaskConical, Gauge, RotateCcw, Save, Wind, Zap,
} from 'lucide-vue-next';
import ImmersiveBar from '@/components/site/ImmersiveBar.vue';
import FarmMap from '@/components/site/FarmMap.vue';
import Chart from '@/components/Chart.vue';
import { publicApi } from '@/api/index.js';
import { simulateFarm } from '@shared/simulation.js';
import { FAULT_LABELS, formatNumber, lineColor, windDirectionLabel } from '@/utils/visual.js';

const farm = ref(null);
const loading = ref(true);
const error = ref('');

const speed = ref(9);
const dir = ref(270);
const density = ref(1.225);
const alpha = ref(0.14);
const showAdvanced = ref(false);
const overrides = reactive({});
const lineCaps = reactive({ A: 6600, B: 6600, C: 8000 });
const selectedCode = ref('');
const faultTarget = ref('T05');
const faultType = ref('gearbox-overheat');
const title = ref('');
const saving = ref(false);
const saveMessage = ref('');
const saveError = ref('');

const scenarios = [
  { code: 'standard', name: '标准工况', speed: 9, dir: 270, fault: null, cap: null },
  { code: 'low', name: '低风速', speed: 4.5, dir: 225, fault: null, cap: null },
  { code: 'rated', name: '额定满发', speed: 12, dir: 270, fault: null, cap: null },
  { code: 'fault', name: '齿轮箱故障', speed: 9, dir: 270, fault: { target: 'T05', code: 'gearbox-overheat' }, cap: null },
  { code: 'congestion', name: '线路拥塞', speed: 9, dir: 270, fault: null, cap: { C: 6500 } },
  { code: 'typhoon', name: '切出风速', speed: 26, dir: 270, fault: null, cap: null },
];

const sim = computed(() => {
  if (!farm.value) return null;
  return simulateFarm({
    windSpeed: speed.value,
    windDir: dir.value,
    airDensity: density.value,
    alpha: alpha.value,
    sites: farm.value.sites,
    models: farm.value.models,
    turbineOverrides: { ...overrides },
    lineCapacityOverride: { ...lineCaps },
  });
});

const sites = computed(() => farm.value?.sites || []);
const lines = computed(() => sim.value?.lines || []);
const turbines = computed(() => sim.value?.turbines || []);
const selectedTurbine = computed(() => turbines.value.find((t) => t.siteId === selectedCode.value) || null);
const activeScenario = ref('standard');

const lineOption = computed(() => ({
  backgroundColor: 'transparent',
  animationDuration: 400,
  grid: { left: 38, right: 16, top: 30, bottom: 26 },
  tooltip: { trigger: 'axis', valueFormatter: (v) => `${Number(v).toFixed(1)}%` },
  xAxis: {
    type: 'category',
    data: lines.value.map((l) => `${l.id} 线`),
    axisLine: { lineStyle: { color: '#234c4d' } },
    axisLabel: { color: '#8fb3ae', fontSize: 10 },
  },
  yAxis: {
    type: 'value',
    max: 130,
    splitLine: { lineStyle: { color: '#123638' } },
    axisLabel: { color: '#5e8480', fontSize: 10, formatter: '{value}%' },
  },
  series: [{
    type: 'bar',
    barWidth: 30,
    data: lines.value.map((l) => ({
      value: Number((l.loadRate * 100).toFixed(1)),
      itemStyle: { color: lineColor(l.id), borderRadius: [3, 3, 0, 0] },
    })),
    markLine: {
      silent: true,
      symbol: 'none',
      lineStyle: { color: '#ff6259', type: 'dashed', width: 1 },
      label: { color: '#ff8b84', fontSize: 9, formatter: '100%' },
      data: [{ yAxis: 100 }],
    },
  }],
}));

const wakeOption = computed(() => ({
  backgroundColor: 'transparent',
  animationDuration: 400,
  grid: { left: 38, right: 16, top: 30, bottom: 26 },
  tooltip: { trigger: 'axis', valueFormatter: (v) => `${Number(v).toFixed(1)}%` },
  xAxis: {
    type: 'category',
    data: turbines.value.map((t) => t.siteId),
    axisLine: { lineStyle: { color: '#234c4d' } },
    axisLabel: { color: '#8fb3ae', fontSize: 9, interval: 0 },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: '#123638' } },
    axisLabel: { color: '#5e8480', fontSize: 10, formatter: '{value}%' },
  },
  series: [{
    type: 'bar',
    barWidth: 16,
    data: turbines.value.map((t) => Number((t.wakeLoss * 100).toFixed(1))),
    itemStyle: { color: '#2fd3b4', borderRadius: [2, 2, 0, 0] },
    label: { show: false },
  }],
}));

function applyScenario(item) {
  speed.value = item.speed;
  dir.value = item.dir;
  activeScenario.value = item.code;
  Object.keys(overrides).forEach((key) => delete overrides[key]);
  lineCaps.A = 6600;
  lineCaps.B = 6600;
  lineCaps.C = 8000;
  if (item.fault) overrides[item.fault.target] = { enabled: true, faultCode: item.fault.code };
  if (item.cap) Object.assign(lineCaps, item.cap);
  selectedCode.value = item.fault?.target || '';
  saveMessage.value = '';
  saveError.value = '';
}

function injectFault() {
  overrides[faultTarget.value] = { enabled: true, faultCode: faultType.value };
  selectedCode.value = faultTarget.value;
  saveMessage.value = '';
}

function clearFault(code) {
  if (code) delete overrides[code];
  else Object.keys(overrides).forEach((key) => delete overrides[key]);
}

function toggleTurbine(code) {
  const current = overrides[code] || {};
  overrides[code] = { ...current, enabled: current.enabled === false };
  selectedCode.value = code;
}

function reset() {
  applyScenario(scenarios[0]);
  density.value = 1.225;
  alpha.value = 0.14;
  title.value = '';
}

async function save() {
  saving.value = true;
  saveError.value = '';
  saveMessage.value = '';
  try {
    const body = {
      scenarioCode: activeScenario.value,
      title: title.value.trim() || `实验记录 · ${new Date().toLocaleString('zh-CN', { hour12: false }).slice(5, 16)}`,
      windSpeed: speed.value,
      windDir: dir.value,
      airDensity: density.value,
      alpha: alpha.value,
      params: {
        turbines: sites.value.map((site) => ({
          code: site.code,
          enabled: overrides[site.code]?.enabled !== false,
          faultCode: overrides[site.code]?.faultCode || null,
        })),
        lineCapacityOverride: { ...lineCaps },
      },
    };
    const res = await publicApi.createRecord(body);
    saveMessage.value = `记录已保存（#${res.data.id}），全场 ${formatNumber(res.data.farmPower / 1000, 2)} MW。`;
    title.value = '';
  } catch (err) {
    saveError.value = err.message;
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  try {
    const res = await publicApi.sites();
    farm.value = res.data;
    const defaults = res.data?.sites?.[0];
    title.value = `实验记录 · ${new Date().toLocaleDateString('zh-CN')}`;
    if (defaults) faultTarget.value = defaults.code;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="lab-shell">
    <ImmersiveBar active="lab" />

    <div class="lab-layout">
      <aside class="lab-side">
        <div class="lab-side-head">
          <span class="eyebrow"><span class="dot" />SIMULATION LAB</span>
          <h2>仿真控制台</h2>
          <p>参数即时生效。所有结果由统一稳态模型计算。</p>
        </div>

        <div class="lab-side-section">
          <span class="side-title">工况预设</span>
          <div class="scenario-grid">
            <button
              v-for="item in scenarios"
              :key="item.code"
              type="button"
              class="scenario-btn"
              :class="{ 'is-active': activeScenario === item.code }"
              @click="applyScenario(item)"
            >{{ item.name }}</button>
          </div>
        </div>

        <div class="lab-side-section">
          <div class="side-title-row">
            <span class="side-title">风况</span>
            <span class="side-value mono">{{ speed.toFixed(1) }} m/s / {{ dir }}°</span>
          </div>
          <label class="side-range">
            <span><Wind :size="12" />风速</span>
            <input v-model.number="speed" type="range" min="0" max="30" step="0.5" />
          </label>
          <label class="side-range">
            <span><Compass :size="12" />风向</span>
            <input v-model.number="dir" type="range" min="0" max="359" step="1" />
          </label>
          <div class="side-note">{{ windDirectionLabel(dir) }}风 · 轮毂高度风切变 α={{ alpha }}</div>
        </div>

        <div class="lab-side-section">
          <button type="button" class="side-collapse" @click="showAdvanced = !showAdvanced">
            <span class="side-title">高级参数</span><span>{{ showAdvanced ? '−' : '+' }}</span>
          </button>
          <div v-if="showAdvanced" class="advanced-fields">
            <label><span>空气密度 kg/m³</span><input v-model.number="density" type="number" min="0.8" max="1.4" step="0.005" /></label>
            <label><span>风切变 α</span><input v-model.number="alpha" type="number" min="0" max="0.5" step="0.01" /></label>
          </div>
        </div>

        <div class="lab-side-section">
          <span class="side-title">故障注入</span>
          <div class="fault-form">
            <select v-model="faultTarget">
              <option v-for="t in turbines" :key="t.siteId" :value="t.siteId">{{ t.siteId }}</option>
            </select>
            <select v-model="faultType">
              <option v-for="(label, code) in FAULT_LABELS" :key="code" :value="code">{{ label }}</option>
            </select>
          </div>
          <div class="fault-actions">
            <button type="button" class="btn btn--primary btn--sm" @click="injectFault">注入故障</button>
            <button type="button" class="btn btn--ghost btn--sm" @click="clearFault()">清除全部</button>
          </div>
          <div v-if="Object.keys(overrides).length" class="fault-tags">
            <span v-for="(value, code) in overrides" :key="code">
              {{ code }} · {{ value.enabled === false ? '停机' : (FAULT_LABELS[value.faultCode] || '正常') }}
              <button type="button" aria-label="移除" @click="clearFault(code)">×</button>
            </span>
          </div>
        </div>

        <div class="lab-side-section">
          <span class="side-title">集电线路容量</span>
          <div class="line-caps">
            <label v-for="id in ['A', 'B', 'C']" :key="id">
              <span><i :style="{ background: lineColor(id) }" />{{ id }} 线</span>
              <input v-model.number="lineCaps[id]" type="number" min="3000" max="12000" step="500" />
              <em>kW</em>
            </label>
          </div>
        </div>

        <button type="button" class="lab-reset" @click="reset"><RotateCcw :size="13" /> 恢复标准工况</button>
      </aside>

      <main class="lab-main">
        <div v-if="loading" class="loading-block"><span class="loading-ring" /><p>正在初始化实验台……</p></div>
        <div v-else-if="error" class="empty-state"><AlertTriangle :size="24" /><p>{{ error }}</p></div>

        <template v-else-if="sim">
          <div class="lab-kpis">
            <div class="lab-kpi">
              <span class="kpi-label">全场有功</span>
              <strong>{{ formatNumber(sim.farmPower / 1000, 2) }}<small>MW</small></strong>
              <span class="kpi-foot">装机 {{ formatNumber(sim.totalCapacity / 1000, 1) }} MW</span>
            </div>
            <div class="lab-kpi">
              <span class="kpi-label">容量系数</span>
              <strong>{{ sim.capacityFactor.toFixed(1) }}<small>%</small></strong>
              <span class="kpi-foot">满发等效 {{ (sim.capacityFactor / 100 * 24).toFixed(1) }} h/日</span>
            </div>
            <div class="lab-kpi">
              <span class="kpi-label">10 分钟电量</span>
              <strong>{{ formatNumber(sim.energyKwh, 0) }}<small>kWh</small></strong>
              <span class="kpi-foot">按当前功率折算</span>
            </div>
            <div class="lab-kpi">
              <span class="kpi-label">平均轮毂风速</span>
              <strong>{{ sim.avgWind }}<small>m/s</small></strong>
              <span class="kpi-foot">告警 {{ sim.alarms.length }} 条</span>
            </div>
          </div>

          <div class="lab-grid">
            <section class="lab-panel lab-panel--map">
              <div class="panel-head">
                <div><span class="eyebrow">LAYOUT &amp; WAKE</span><h3>机位与尾流</h3></div>
                <span class="panel-tag"><Activity :size="12" />{{ sim.wakes.length }} 条尾流影响</span>
              </div>
              <FarmMap
                :sites="sites"
                :wakes="sim.wakes"
                :selected="selectedCode"
                :wind-dir="dir"
                :wind-speed="speed"
                :substation="farm.substation"
                @select="selectedCode = $event"
              />
              <div v-if="selectedTurbine" class="map-selected">
                <span class="mono">{{ selectedTurbine.siteId }}</span>
                <span>{{ formatNumber(selectedTurbine.power, 0) }} kW</span>
                <span>{{ selectedTurbine.hubWind }} m/s</span>
                <span>尾流 {{ (selectedTurbine.wakeLoss * 100).toFixed(1) }}%</span>
                <button type="button" @click="selectedCode = ''">清除</button>
              </div>
            </section>

            <section class="lab-panel">
              <div class="panel-head">
                <div><span class="eyebrow">LINE LOADING</span><h3>集电线路负载率</h3></div>
                <Zap :size="15" style="color:#f2a63c" />
              </div>
              <div class="chart-box"><Chart :option="lineOption" /></div>
              <div class="panel-foot">
                <span v-for="line in lines" :key="line.id" class="foot-line">
                  <i :style="{ background: lineColor(line.id) }" />{{ line.id }}：{{ formatNumber(line.power / 1000, 2) }} / {{ formatNumber(line.capacity / 1000, 1) }} MW
                </span>
              </div>
            </section>

            <section class="lab-panel">
              <div class="panel-head">
                <div><span class="eyebrow">WAKE LOSS</span><h3>机组尾流损失</h3></div>
                <Gauge :size="15" style="color:#2fd3b4" />
              </div>
              <div class="chart-box"><Chart :option="wakeOption" /></div>
              <div class="panel-foot"><span>尾流模型：Park 衰减 + 平方和叠加，仅统计来流上游机组。</span></div>
            </section>

            <section class="lab-panel lab-panel--save">
              <div class="panel-head">
                <div><span class="eyebrow">EXPERIMENT LOG</span><h3>保存这次实验</h3></div>
                <FlaskConical :size="15" style="color:#9d8cff" />
              </div>
              <label class="save-field">
                <span>记录标题</span>
                <input v-model="title" type="text" maxlength="80" placeholder="给这次实验起个名字" />
              </label>
              <div class="save-summary">
                <span>{{ speed }} m/s</span><span>{{ dir }}°</span>
                <span>{{ Object.keys(overrides).length }} 个故障</span>
                <span>{{ sim.capacityFactor.toFixed(1) }}% CF</span>
              </div>
              <button type="button" class="btn btn--primary save-btn" :disabled="saving" @click="save">
                <Save :size="14" />{{ saving ? '正在保存…' : '保存为仿真记录' }}
              </button>
              <p v-if="saveMessage" class="save-ok">{{ saveMessage }}</p>
              <p v-if="saveError" class="save-err">{{ saveError }}</p>
              <p class="save-fine">记录会进入后台的“仿真记录”，并保留当次参数与完整结果。访客保存权限由站点配置控制。</p>
            </section>
          </div>
        </template>
      </main>
    </div>
  </div>
</template>
