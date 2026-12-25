<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  AlertTriangle, Boxes, Compass, Eye, Gauge, Layers, Maximize2, RotateCcw, Wind, X, Zap,
} from 'lucide-vue-next';
import ImmersiveBar from '@/components/site/ImmersiveBar.vue';
import TurbineScene from '@/components/three/TurbineScene.vue';
import { publicApi } from '@/api/index.js';
import { simulateFarm } from '@shared/simulation.js';
import {
  FAULT_LABELS, formatNumber, lineColor, windDirectionLabel,
} from '@/utils/visual.js';

const farm = ref(null);
const route = useRoute();
const router = useRouter();
const loading = ref(true);
const error = ref('');
const speed = ref(9);
const dir = ref(270);
const selectedCode = ref('');
const showWake = ref(true);
const showLabels = ref(true);
const night = ref(false);
const panelOpen = ref(true);

const STATE_LABELS = {
  rated: '满发', running: '运行', idle: '待机', stopped: '停机', fault: '故障', offline: '离线',
};

const sim = computed(() => {
  if (!farm.value) return null;
  return simulateFarm({
    windSpeed: speed.value,
    windDir: dir.value,
    sites: farm.value.sites,
    models: farm.value.models,
  });
});

const selected = computed(() => sim.value?.turbines.find((t) => t.siteId === selectedCode.value) || null);
const selectedSite = computed(() => farm.value?.sites.find((s) => s.code === selectedCode.value) || null);
const totalCapacity = computed(() => farm.value?.totalCapacityKw || 19600);
const alarms = computed(() => sim.value?.alarms || []);
const lines = computed(() => sim.value?.lines || []);

const windArrowStyle = computed(() => ({ transform: `rotate(${dir.value + 180}deg)` }));

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const res = await publicApi.sites();
    farm.value = res.data;
    const requestedCode = String(route.query.turbine || '').trim().toUpperCase();
    selectedCode.value = farm.value.sites.some((site) => site.code === requestedCode) ? requestedCode : '';
    if (farm.value?.defaultWindSpeed) speed.value = farm.value.defaultWindSpeed;
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

function selectTurbine(code) {
  selectedCode.value = code;
  router.push({ name: 'scene-detail', query: { turbine: code } });
}

function reset() {
  speed.value = 9;
  dir.value = 270;
  night.value = false;
  showWake.value = true;
  showLabels.value = true;
  selectedCode.value = '';
  if (route.query.turbine) router.replace({ name: 'scene' });
}

function clearSelection() {
  selectedCode.value = '';
  if (route.query.turbine) router.replace({ name: 'scene' });
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { /* 浏览器拒绝时忽略 */ }
}

onMounted(load);
watch([() => route.query.turbine, () => farm.value?.sites], ([code]) => {
  const requestedCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
  selectedCode.value = requestedCode && farm.value?.sites.some((site) => site.code === requestedCode)
    ? requestedCode
    : '';
  if (selectedCode.value) panelOpen.value = true;
}, { immediate: true });
</script>

<template>
  <div class="scene-shell">
    <ImmersiveBar active="scene" />

    <div class="scene-stage">
      <TurbineScene
        v-if="farm"
        :sites="farm.sites"
        :models="farm.models"
        :wakes="sim?.wakes || []"
        :wind-speed="speed"
        :wind-dir="dir"
        :selected-code="selectedCode"
        :show-wake="showWake"
        :show-labels="showLabels"
        :night="night"
        :running="!loading"
        @select="selectTurbine"
      />

      <div v-if="loading" class="scene-loading">
        <span class="loading-ring" />
        <p>正在加载风场几何……</p>
      </div>
      <div v-else-if="error" class="scene-loading">
        <AlertTriangle :size="22" />
        <p>{{ error }}</p>
        <button type="button" class="btn btn--ghost" @click="load">重试</button>
      </div>

      <div v-if="farm" class="scene-hud">
        <div class="hud-site">
          <span class="mono">WIND FARM / WH-01</span>
          <strong>东海岸 · 示例风电场</strong>
          <small>30.67°N / 121.08°E · {{ farm.sites.filter((s) => s.enabled).length }} 台机组</small>
        </div>
        <div class="hud-weather">
          <div class="hud-wind">
            <span class="hud-label">参考风速</span>
            <strong>{{ speed }}<small>m/s</small></strong>
          </div>
          <div class="hud-dir">
            <span class="hud-compass" :style="windArrowStyle"><i /></span>
            <span class="hud-dir-text">{{ dir }}° <small>{{ windDirectionLabel(dir) }}风</small></span>
          </div>
        </div>
        <div class="hud-output">
          <div><span>全场功率</span><strong>{{ formatNumber((sim?.farmPower || 0) / 1000, 2) }} <small>MW</small></strong></div>
          <div><span>容量系数</span><strong>{{ (sim?.capacityFactor || 0).toFixed(1) }}<small>%</small></strong></div>
          <div><span>等效小时</span><strong>{{ formatNumber((sim?.farmPower || 0) / 1000, 1) }}<small>h/h</small></strong></div>
        </div>
      </div>

      <div v-if="farm" class="scene-legend">
        <span><i style="background:#f2a63c" />A 线</span>
        <span><i style="background:#5aa9ff" />B 线</span>
        <span><i style="background:#9d8cff" />C 线</span>
        <span><i class="legend-dash" />尾流</span>
      </div>

      <aside v-if="farm" class="scene-panel" :class="{ 'is-collapsed': !panelOpen }">
        <div class="sp-head">
          <div>
            <span class="eyebrow">FARM OVERVIEW</span>
            <h2>{{ selected ? selected.siteId : '风场总览' }}</h2>
          </div>
          <button type="button" class="icon-btn" aria-label="收起面板" @click="panelOpen = false">
            <X :size="16" />
          </button>
        </div>

        <div v-if="selected" class="sp-body">
          <button type="button" class="sp-back" @click="clearSelection">← 返回总览</button>
          <div class="selected-head">
            <span class="selected-code">{{ selected.siteId }}</span>
            <span class="state-pill" :class="`state-${selected.state}`">{{ STATE_LABELS[selected.state] }}</span>
          </div>
          <p class="selected-model">{{ selectedSite?.model?.name || farm.models[0]?.name }} · {{ selectedSite?.lineId }} 线</p>

          <div class="sp-kpis">
            <div><span>有功功率</span><strong>{{ formatNumber(selected.power, 0) }}<small> kW</small></strong></div>
            <div><span>轮毂风速</span><strong>{{ selected.hubWind }}<small> m/s</small></strong></div>
            <div><span>尾流损失</span><strong>{{ (selected.wakeLoss * 100).toFixed(1) }}<small> %</small></strong></div>
            <div><span>转速</span><strong>{{ selected.rpm }}<small> rpm</small></strong></div>
          </div>

          <div v-if="selected.faultCode" class="sp-alert">
            <AlertTriangle :size="15" />
            <div><strong>{{ FAULT_LABELS[selected.faultCode] || selected.faultCode }}</strong><span>该机组已进入故障停机。</span></div>
          </div>

          <div class="sp-section">
            <span class="sp-section-title">实时状态</span>
            <div class="sp-rows">
              <div><span>有效风速</span><b>{{ selected.effectiveWind }} m/s</b></div>
              <div><span>偏航误差</span><b>{{ selected.yawError }}°</b></div>
              <div><span>机型</span><b>{{ selectedSite?.model?.ratedPower }} kW</b></div>
              <div><span>叶轮直径</span><b>{{ selectedSite?.model?.rotorDiameter }} m</b></div>
            </div>
          </div>
        </div>

        <div v-else class="sp-body">
          <div class="sp-section">
            <span class="sp-section-title">风况</span>
            <div class="sp-rows">
              <div><span>平均轮毂风速</span><b>{{ sim?.avgWind }} m/s</b></div>
              <div><span>空气密度</span><b>{{ sim?.airDensity }} kg/m³</b></div>
              <div><span>总装机</span><b>{{ formatNumber(totalCapacity / 1000, 1) }} MW</b></div>
              <div><span>理论满发</span><b>{{ speed >= 11 ? '是' : '否' }}</b></div>
            </div>
          </div>

          <div class="sp-section">
            <span class="sp-section-title">集电线路负载</span>
            <div v-for="line in lines" :key="line.id" class="line-row">
              <div class="line-row-top">
                <span><i class="line-dot" :style="{ background: lineColor(line.id) }" />{{ line.id }} 线</span>
                <b :class="{ 'is-over': line.loadRate >= 1 }">{{ (line.loadRate * 100).toFixed(1) }}%</b>
              </div>
              <div class="line-bar"><span :style="{ width: `${Math.min(100, line.loadRate * 100)}%`, background: lineColor(line.id) }" /></div>
              <div class="line-row-foot"><span>{{ formatNumber(line.power / 1000, 2) }} MW</span><span>容量 {{ formatNumber(line.capacity / 1000, 1) }} MW</span></div>
            </div>
          </div>

          <div class="sp-section">
            <span class="sp-section-title">活动告警 <em>{{ alarms.length }}</em></span>
            <div v-if="alarms.length" class="alarm-list">
              <div v-for="alarm in alarms.slice(0, 3)" :key="alarm.id || alarm.code" class="alarm-item" :class="`level-${alarm.level}`">
                <AlertTriangle :size="13" />
                <div><strong>{{ alarm.title }}</strong><span>{{ alarm.message }}</span></div>
              </div>
            </div>
            <p v-else class="sp-empty">当前工况无告警。</p>
          </div>

          <div class="sp-section">
            <span class="sp-section-title">机组清单</span>
            <div class="turbine-list">
              <button v-for="t in sim?.turbines" :key="t.siteId" type="button" @click="selectTurbine(t.siteId)">
                <span class="tl-code">{{ t.siteId }}</span>
                <span class="tl-wind">{{ t.hubWind }} m/s</span>
                <span class="tl-power">{{ formatNumber(t.power, 0) }} kW</span>
                <span class="tl-dot" :class="`is-${t.state}`" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <button v-if="farm && !panelOpen" type="button" class="panel-reopen" @click="panelOpen = true">
        <Layers :size="15" /> 数据面板
      </button>

      <div v-if="farm" class="scene-controls">
        <div class="control-main">
          <div class="control-group">
            <div class="control-label"><span><Wind :size="13" />风速</span><b>{{ speed.toFixed(1) }} m/s</b></div>
            <input v-model.number="speed" type="range" min="0" max="25" step="0.5" />
            <div class="control-presets">
              <button v-for="v in [3, 8, 12, 18]" :key="v" type="button" :class="{ 'is-on': speed === v }" @click="speed = v">{{ v }}</button>
            </div>
          </div>
          <div class="control-group">
            <div class="control-label"><span><Compass :size="13" />风向</span><b>{{ dir }}° {{ windDirectionLabel(dir) }}</b></div>
            <input v-model.number="dir" type="range" min="0" max="359" step="1" />
            <div class="control-presets">
              <button v-for="v in [0, 90, 180, 270]" :key="v" type="button" :class="{ 'is-on': dir === v }" @click="dir = v">{{ v }}</button>
            </div>
          </div>
        </div>
        <div class="control-toggles">
          <button type="button" :class="{ 'is-on': showWake }" @click="showWake = !showWake"><Eye :size="13" />尾流</button>
          <button type="button" :class="{ 'is-on': showLabels }" @click="showLabels = !showLabels"><Boxes :size="13" />标签</button>
          <button type="button" :class="{ 'is-on': night }" @click="night = !night"><Zap :size="13" />夜间</button>
          <button type="button" @click="reset"><RotateCcw :size="13" />重置</button>
          <button type="button" @click="toggleFullscreen"><Maximize2 :size="13" /></button>
        </div>
      </div>

      <div class="scene-hint mono">
        <span>拖拽旋转 · 滚轮缩放 · 点击机组进入单机演示</span>
        <span><Gauge :size="12" />稳态模型 · 非实时 SCADA</span>
      </div>
    </div>
  </div>
</template>
